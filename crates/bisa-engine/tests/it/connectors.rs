//! A `connector` step end to end: a definition the workspace holds, an
//! account whose secret lives in the memory keystore, and a loopback stub
//! standing in for the platform. Nothing leaves the machine, and no test
//! reads a secret from anywhere but the map it put it in.

use crate::common;

use bisa_core::{
    AccountId, AuthScheme, ConnectorId, Finish, Flow, Gate, HttpMethod, InputDef, InputKind,
    InputName, Operation, OperationBody, OperationId, OutputSpec, ParamKind, Part, PartSource,
    ProblemKind, RunOutcome, SecretField, SettingScope, StepKind, StepState, ValueRef,
};
use bisa_engine::connectors::{self, ConnectorRoster};
use bisa_engine::{Engine, EngineConfig, EnginePayload};
use bisa_harness::mock::MockAdapter;
use bisa_store::{NewConnector, NewConnectorAccount};
use common::*;
use serde_json::json;
use std::collections::{BTreeMap, VecDeque};
use std::sync::{Arc, Mutex};

use common::stub::*;

#[tokio::test(flavor = "multi_thread")]
async fn a_connector_step_completes_with_the_selected_output() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        "/post",
        200,
        json!({"ok": true, "ts": "1.2"}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done));
    assert_eq!(
        done.steps[&sid("say")].output,
        Some(json!("1.2")),
        "the selected field is the output"
    );
    let calls = stub.calls();
    assert_eq!(calls.len(), 1);
    assert_eq!(calls[0].method, "POST");
    assert_eq!(calls[0].path, "/post");
    assert_eq!(
        calls[0].body["text"],
        json!("hello the launch"),
        "the param rendered against the run"
    );
    assert_eq!(
        calls[0].authorization.as_deref(),
        Some(&format!("Bearer {TOKEN}")[..])
    );
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_500_fails_the_step_with_a_redacted_reason() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        "/post",
        500,
        json!({"message": format!("boom, and by the way your token is {TOKEN}")}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    assert_eq!(failed.steps[&sid("say")].state, StepState::Failed);
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(why.contains("500"), "{why}");
    assert!(!why.contains(TOKEN), "the reason carries no secret: {why}");
    for note in notes(&engine, goal.id) {
        assert!(
            !note.contains(TOKEN),
            "the journal carries no secret: {note}"
        );
    }
    engine.shutdown().await;
}

/// A webhook's shape: the key is the address. The step calls the address
/// the key completes, and neither a good answer that names it nor a refusal
/// that does leaves the key — whole, or the hook alone — in the step or in
/// the journal.
#[tokio::test(flavor = "multi_thread")]
async fn a_key_in_the_address_calls_the_hook_and_is_said_nowhere() {
    const HOOK: &str = "/hooks/catch/u-1234567/h-abcdefg/";
    let hooked = |engine: &Engine, stub: &Stub| {
        let ws = engine.workspace();
        let mut def = chat(
            stub,
            AuthScheme::ApiKey {
                place: bisa_core::KeyPlace::Path {},
                prefix: None,
                extra_keys: vec![],
            },
        );
        def.base_url = format!("{}/hooks/catch", stub.base_url);
        def.operations[0].path = "/".into();
        ws.create_connector(def).unwrap();
        let account = ws
            .create_connector_account(NewConnectorAccount {
                connector: ConnectorId::new("chat").unwrap(),
                label: "the zap".into(),
                params: BTreeMap::new(),
                default: true,
            })
            .unwrap();
        ws.set_connector_secrets(
            &ConnectorId::new("chat").unwrap(),
            account.id,
            &BTreeMap::from([(SecretField::ApiKey, "u-1234567/h-abcdefg".to_string())]),
        )
        .unwrap();
    };
    let said_nowhere = |engine: &Engine, goal: bisa_core::GoalId, step: &bisa_core::StepRecord| {
        let mut texts = notes(engine, goal);
        texts.push(format!("{:?} / {:?}", step.output, step.error));
        for text in texts {
            assert!(
                !text.contains("h-abcdefg") && !text.contains("u-1234567"),
                "the key is said: {text}"
            );
        }
    };

    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        HOOK,
        200,
        json!({"ts": format!("caught at {HOOK}"), "status": "success"}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    hooked(&engine, &stub);
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done));
    let calls = stub.calls();
    assert_eq!(calls.len(), 1);
    assert_eq!(calls[0].path, HOOK, "the key completes the address");
    assert!(calls[0].authorization.is_none());
    assert_eq!(calls[0].body["text"], json!("hello the launch"));
    said_nowhere(&engine, goal.id, &done.steps[&sid("say")]);
    engine.shutdown().await;

    // The hook is off: the platform's refusal names the address it was
    // called on.
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        HOOK,
        404,
        json!({"message": format!("no hook at {HOOK}; h-abcdefg is off")}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    hooked(&engine, &stub);
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let step = &failed.steps[&sid("say")];
    assert_eq!(
        step.error.as_deref(),
        Some("not found: no hook at /hooks/catch/«redacted»/; «redacted» is off"),
        "the refusal is the platform's own, less the key"
    );
    said_nowhere(&engine, goal.id, step);
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_missing_account_is_refused_before_a_run() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    // A bearer connector with no account at all.
    engine
        .workspace()
        .create_connector(chat(&stub, AuthScheme::Bearer))
        .unwrap();
    let err = engine
        .create_workflow(new_workflow("posts", vec![post_step("say", None, None)]))
        .unwrap_err();
    let bisa_engine::EngineError::Store(bisa_store::StoreError::WorkflowInvalid(problems)) = err
    else {
        panic!("expected the problems, got {err}");
    };
    assert!(
        problems
            .iter()
            .any(|p| p.kind == ProblemKind::UnknownAccount),
        "{problems:?}"
    );
    assert!(stub.calls().is_empty(), "nothing was called");
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn an_account_read_from_an_input_runs_the_call() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "9"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let account = install_chat(&engine, &stub, Some(TOKEN)).unwrap();
    let mut draft = new_workflow(
        "posts as",
        vec![post_step(
            "say",
            Some(ValueRef::Input {
                input: InputName::new("who").unwrap(),
            }),
            None,
        )],
    );
    draft.inputs = vec![InputDef {
        name: InputName::new("who").unwrap(),
        label: "Who".into(),
        kind: InputKind::Account {
            connector: Some(ConnectorId::new("chat").unwrap()),
        },
        default: None,
        required: true,
    }];
    let (goal, _) = goal_on(&engine, "the launch", draft);
    // The wrong account is refused at start, with the validator's words.
    let stranger = AccountId::from_ulid(ulid::Ulid::from_parts(5, 5));
    let err = engine
        .start_run(
            goal.id,
            BTreeMap::from([("who".to_string(), json!(stranger.to_string()))]),
        )
        .unwrap_err();
    assert!(err.is_refusal(), "{err}");
    assert!(err.to_string().contains("not an account of"), "{err}");
    engine
        .start_run(
            goal.id,
            BTreeMap::from([("who".to_string(), json!(account.to_string()))]),
        )
        .unwrap();
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done));
    assert_eq!(
        stub.calls()[0].authorization.as_deref(),
        Some(&format!("Bearer {TOKEN}")[..])
    );
    engine.shutdown().await;
}

/// A step that leaves a defaulted parameter unset sends the default — the
/// definition's own value, typed, in the body where the template names it.
#[tokio::test(flavor = "multi_thread")]
async fn a_step_leaving_a_defaulted_parameter_unset_sends_the_default() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat_shaped(&engine, &stub, Some(TOKEN), |post| {
        post.params[1].default = Some(json!({"from": "default"}));
    });
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{done:?}");
    assert_eq!(
        stub.calls()[0].body["extra"],
        json!({"from": "default"}),
        "the default rode the call, typed"
    );
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_json_param_lands_as_a_typed_body_leaf() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow(
            "posts",
            // Braces are doubled in a template; the rendered param is JSON.
            vec![post_step("say", None, Some(r#"{{"n": [1, 2]}}"#))],
        ),
    );
    finished_run(&engine, goal.id).await;
    assert_eq!(
        stub.calls()[0].body["extra"],
        json!({"n": [1, 2]}),
        "a json param is a value, not text"
    );
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn oauth_start_complete_persists_tokens_and_a_bad_state_is_refused() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        "/token",
        200,
        json!({"access_token": "acc-1", "refresh_token": "ref-1", "expires_in": 3600, "token_type": "bearer", "scope": "chat"}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let mut def = chat(
        &stub,
        AuthScheme::OAuth2 {
            client_id_param: "client_id".into(),
            code_challenge: Default::default(),
            scope_join: Default::default(),
            authorization_url: format!("{}/auth", stub.base_url),
            token_url: format!("{}/token", stub.base_url),
            scopes: vec!["chat".into()],
            pkce: true,
            extra: BTreeMap::new(),
        },
    );
    def.check = None;
    ws.create_connector(def).unwrap();
    let cid = ConnectorId::new("chat").unwrap();
    let account = ws
        .create_connector_account(NewConnectorAccount {
            connector: cid.clone(),
            label: "me".into(),
            params: BTreeMap::new(),
            default: true,
        })
        .unwrap();
    // No client id yet: nothing to start with.
    let err = connectors::oauth_start(engine.inner(), &cid, account.id, 4478).unwrap_err();
    assert!(err.to_string().contains("client id"), "{err}");
    ws.set_connector_secrets(
        &cid,
        account.id,
        &BTreeMap::from([(SecretField::ClientId, "my-app".to_string())]),
    )
    .unwrap();
    let start = connectors::oauth_start(engine.inner(), &cid, account.id, 4478).unwrap();
    assert!(
        start.url.starts_with(&format!("{}/auth?", stub.base_url)),
        "{}",
        start.url
    );
    assert!(start.url.contains("client_id=my-app"), "{}", start.url);
    assert!(
        start.url.contains("code_challenge_method=S256"),
        "{}",
        start.url
    );
    assert_eq!(
        start.redirect_uri,
        "http://127.0.0.1:4478/connectors/oauth/callback"
    );
    assert_eq!(connectors::oauth_pending(engine.inner()), 1);
    let state = url_query(&start.url, "state").expect("a state");
    let err = connectors::oauth_complete(engine.inner(), "not-a-state", "code")
        .await
        .unwrap_err();
    assert!(err.to_string().contains("unknown or expired"), "{err}");
    let (c, a) = connectors::oauth_complete(engine.inner(), &state, "the-code")
        .await
        .unwrap();
    assert_eq!((c, a), (cid.clone(), account.id));
    assert_eq!(connectors::oauth_pending(engine.inner()), 0);
    assert_eq!(
        ws.connector_secret(&cid, account.id, SecretField::AccessToken)
            .unwrap()
            .as_deref(),
        Some("acc-1")
    );
    assert_eq!(
        ws.connector_secret(&cid, account.id, SecretField::RefreshToken)
            .unwrap()
            .as_deref(),
        Some("ref-1")
    );
    let stored = ws.get_connector_account(&cid, account.id).unwrap();
    assert!(stored.auth.expires_at.is_some_and(|t| t > 0));
    assert_eq!(stored.auth.scope.as_deref(), Some("chat"));
    let exchange = &stub.calls()[0];
    assert_eq!(exchange.path, "/token");
    // A second completion of the same state is refused: the flow is spent.
    assert!(connectors::oauth_complete(engine.inner(), &state, "again")
        .await
        .is_err());
    engine.shutdown().await;
}

fn url_query(url: &str, name: &str) -> Option<String> {
    let (_, query) = url.split_once('?')?;
    query.split('&').find_map(|pair| {
        let (k, v) = pair.split_once('=')?;
        (k == name).then(|| v.to_string())
    })
}

#[tokio::test(flavor = "multi_thread")]
async fn the_roster_names_every_connector_operation_and_account_label() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    assert!(ConnectorRoster::of(engine.workspace()).unwrap().is_empty());
    install_chat(&engine, &stub, Some(TOKEN));
    let roster = ConnectorRoster::of(engine.workspace()).unwrap();
    assert!(roster.holds(
        &ConnectorId::new("chat").unwrap(),
        &OperationId::new("post").unwrap()
    ));
    let text = roster.render();
    assert!(text.contains("- chat \"Chat\" — A chat platform on the stub. [auth: bearer; accounts: work (default)]"), "{text}");
    assert!(text.contains("· post \"Post\" — Posts a message. [POST; params: text (text, required), extra (json); selects ts; writes]"), "{text}");
    assert!(text.contains("· whoami \"Who am I\""), "{text}");
    assert!(!text.contains(TOKEN));
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn list_connectors_answers_the_roster() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, None);
    let reply = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "list_connectors", "agent": "workflow-agent"}),
    )
    .await;
    assert_eq!(reply["ok"], true, "{reply}");
    assert!(
        reply["text"]
            .as_str()
            .unwrap()
            .starts_with("CONNECTORS — installed here"),
        "{reply}"
    );
    assert_eq!(reply["connectors"][0]["id"], json!("chat"));
    assert_eq!(
        reply["connectors"][0]["operations"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    // The General Agent and the Workflow Agent read the roster: the General Agent reads it for
    // `call_connector`, the Workflow Agent for a `connector` step.
    let general = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "list_connectors", "agent": "general-agent"}),
    )
    .await;
    assert_eq!(general["ok"], true, "{general}");
    assert_eq!(general["connectors"][0]["id"], json!("chat"));
    // A worker's session names its item, not an agent — the engine resolves
    // who works it — and a cycle a person drives by hand names nobody: the
    // roster is every session's to read.
    for asked_by in [
        json!({"op": "list_connectors", "work_item": "01ARZ3NDEKTSV4RRFFQ69G5FAV"}),
        json!({"op": "list_connectors"}),
    ] {
        let reply = intake_roundtrip(engine.socket_path(), asked_by.clone()).await;
        assert_eq!(reply["ok"], true, "{asked_by}: {reply}");
        assert_eq!(reply["connectors"][0]["id"], json!("chat"), "{asked_by}");
    }
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_host_denied_by_policy_is_refused_and_journaled() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    engine
        .workspace()
        .set_setting(
            SettingScope::Workspace,
            None,
            "security.net.deny_hosts",
            json!([stub.host.clone()]),
        )
        .unwrap();
    engine.inner().security.invalidate();
    let mut rx = engine.events();
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(why.contains("deny_hosts"), "{why}");
    assert!(stub.calls().is_empty(), "the request never left");
    wait_for(
        &mut rx,
        "the guard decision",
        |e| matches!(&e.payload, EnginePayload::GuardDecided { tool, .. } if tool == "connector"),
    )
    .await;
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_timed_out_call_fails_the_step() {
    let dir = tempfile::tempdir().unwrap();
    // A listener that accepts and never answers.
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        let mut held = Vec::new();
        loop {
            if let Ok((socket, _)) = listener.accept().await {
                held.push(socket);
            }
        }
    });
    let engine = Engine::start(
        workspace(&dir),
        catalog_with(vec![MockAdapter::default()]),
        EngineConfig {
            connector_timeout_secs: 1,
            ..design_off_config()
        },
    )
    .unwrap();
    let stub = Stub {
        base_url: format!("http://{addr}"),
        host: addr.to_string(),
        shared: Shared {
            answers: Arc::new(Mutex::new(VecDeque::new())),
            calls: Arc::new(Mutex::new(Vec::new())),
        },
    };
    install_chat(&engine, &stub, None);
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(why.contains("timed out"), "{why}");
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn check_account_runs_the_check_operation() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("GET", "/whoami", 200, json!({"user": "me"})),
        canned("GET", "/whoami", 401, json!({"error": "invalid_auth"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let account = install_chat(&engine, &stub, Some(TOKEN)).unwrap();
    let cid = ConnectorId::new("chat").unwrap();
    let ok = connectors::check_account(
        engine.inner(),
        &cid,
        account,
        connectors::check_budget(None),
    )
    .await
    .unwrap();
    assert_eq!(ok.state, connectors::AccountCheckState::Connected);
    assert_eq!(ok.status, Some(200));
    let refused = connectors::check_account(
        engine.inner(),
        &cid,
        account,
        connectors::check_budget(None),
    )
    .await
    .unwrap();
    assert_eq!(refused.state, connectors::AccountCheckState::Refused);
    assert_eq!(refused.status, Some(401));
    assert!(!refused.reason.unwrap_or_default().contains(TOKEN));
    // The doors announce, and a forgotten account takes its secrets with it.
    let mut rx = engine.events();
    connectors::delete_account(engine.inner(), &cid, account).unwrap();
    wait_for(&mut rx, "the accounts change", |e| {
        matches!(&e.payload, EnginePayload::ConnectorsChanged { what } if what.as_str() == "accounts")
    })
    .await;
    assert!(engine
        .workspace()
        .connector_secret(&cid, account, SecretField::Token)
        .unwrap()
        .is_none());
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_catalog_connector_is_not_edited_through_the_door() {
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    engine
        .workspace()
        .install(bisa_store::CatalogKind::Connector, "slack")
        .unwrap();
    let def = engine
        .workspace()
        .get_connector(&ConnectorId::new("slack").unwrap())
        .unwrap();
    let err = connectors::update_connector(engine.inner(), def).unwrap_err();
    assert!(err.to_string().contains("catalog"), "{err}");
    let _ = Flow::to(sid("x"));
    engine.shutdown().await;
}

/// A rendered parameter is never restored: a placeholder still in it — a
/// secret redacted before a restart, or one an agent wrote into the statement
/// — would reach the host as literal text. The step is refused before the
/// request exists, by the same rule a command gets.
#[tokio::test(flavor = "multi_thread")]
async fn a_parameter_still_carrying_a_placeholder_never_reaches_the_host() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let mut rx = engine.events();
    let (goal, _) = run_on(
        &engine,
        "post «secret:github_token:0000deadbeef» to the channel",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(
        why.contains("placeholder") && why.contains("not sent"),
        "{why}"
    );
    assert!(stub.calls().is_empty(), "the request never left");
    let decided = wait_for(
        &mut rx,
        "the guard decision",
        |e| matches!(&e.payload, EnginePayload::GuardDecided { tool, .. } if tool == "connector"),
    )
    .await;
    assert!(
        matches!(&decided.payload, EnginePayload::GuardDecided { rule: Some(rule), .. } if rule == "unresolved_placeholder"),
        "{:?}",
        decided.payload
    );
    engine.shutdown().await;
}

/// A platform with one upload: metadata as a text part, the video as a file
/// part — the shape every media API takes.
pub(crate) fn media(stub: &Stub) -> NewConnector {
    NewConnector {
        id: ConnectorId::new("media").unwrap(),
        name: "Media".into(),
        description: "A media platform on the stub.".into(),
        tags: Default::default(),
        base_url: stub.base_url.clone(),
        hosts: vec![stub.host.clone()],
        insecure_tls: false,
        auth: AuthScheme::None,
        params: vec![],
        operations: vec![Operation {
            id: OperationId::new("upload").unwrap(),
            name: "Upload".into(),
            description: "Uploads a video with its metadata.".into(),
            method: HttpMethod::Post,
            path: "/upload".into(),
            query: BTreeMap::new(),
            headers: BTreeMap::new(),
            body: Some(OperationBody::Multipart {
                parts: vec![
                    Part {
                        name: "metadata".into(),
                        source: PartSource::Text {
                            text: "{params.meta}".into(),
                        },
                        filename: None,
                        content_type: Some("application/json".into()),
                    },
                    Part {
                        name: "media".into(),
                        source: PartSource::File {
                            file: InputName::new("video").unwrap(),
                        },
                        filename: None,
                        content_type: Some("video/mp4".into()),
                    },
                ],
            }),
            params: vec![
                param("meta", ParamKind::Json, true),
                param("video", ParamKind::File, true),
            ],
            output: OutputSpec {
                expect: None,
                select: Some("id".into()),
                schema: None,
                or_empty: false,
            },
            writes: true,
            timeout_secs: None,
            idempotency: None,
            page: None,
        }],
        check: None,
    }
}

pub(crate) fn upload_step(id: &str, video: &str) -> bisa_core::Step {
    step(
        id,
        StepKind::Connector {
            connector: Some(ConnectorId::new("media").unwrap()),
            operation: Some(OperationId::new("upload").unwrap()),
            account: None,
            params: BTreeMap::from([
                (
                    "meta".to_string(),
                    // A literal brace is doubled; the placeholder inside stays one.
                    r#"{{"title":"{goal.statement}"}}"#.to_string(),
                ),
                ("video".to_string(), video.to_string()),
            ]),
            output_schema: None,
            // The fixture's write is the person's word; the gate rule has its
            // own tests in the core.
            unattended: true,
        },
    )
}

/// A `file` parameter is a path inside where the run's work landed — the
/// goal's scratch folder when no project is attached — read when the step
/// runs and sent as a multipart part; the model never saw the bytes.
#[tokio::test(flavor = "multi_thread")]
async fn a_file_parameter_is_read_from_the_runs_checkout_and_uploaded_as_a_part() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/upload", 200, json!({"id": "v1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    ws.create_connector(media(&stub)).unwrap();
    let (goal, _) = goal_on(
        &engine,
        "the launch",
        new_workflow("uploads", vec![upload_step("send", "renders/clip.mp4")]),
    );
    let scratch = ws.paths().goal(goal.id).scratch();
    std::fs::create_dir_all(scratch.join("renders")).unwrap();
    std::fs::write(scratch.join("renders/clip.mp4"), b"MOVIE").unwrap();
    engine.start_run(goal.id, BTreeMap::new()).unwrap();
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(
        done.outcome,
        Some(RunOutcome::Done),
        "{:?}",
        done.steps[&sid("send")].error
    );
    assert_eq!(done.steps[&sid("send")].output, Some(json!("v1")));
    let calls = stub.calls();
    assert_eq!(calls.len(), 1);
    let content_type = calls[0].content_type.clone().unwrap_or_default();
    assert!(
        content_type.starts_with("multipart/form-data; boundary=bisa-"),
        "{content_type}"
    );
    assert!(
        calls[0].text.contains("name=\"metadata\"\r\nContent-Type: application/json\r\n\r\n{\"title\":\"the launch\"}\r\n"),
        "the text part rendered against the run: {}",
        calls[0].text
    );
    assert!(
        calls[0].text.contains(
            "name=\"media\"; filename=\"clip.mp4\"\r\nContent-Type: video/mp4\r\n\r\nMOVIE\r\n"
        ),
        "the file's bytes and its own name: {}",
        calls[0].text
    );
    engine.shutdown().await;
}

/// A path that climbs out of the checkout, or names nothing there, fails the
/// step by name before any request exists.
#[tokio::test(flavor = "multi_thread")]
async fn a_file_outside_the_runs_checkout_is_refused_and_nothing_is_sent() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    engine.workspace().create_connector(media(&stub)).unwrap();
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow(
            "uploads",
            vec![upload_step("send", "../elsewhere/clip.mp4")],
        ),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let why = failed.steps[&sid("send")].error.clone().unwrap_or_default();
    assert!(why.contains("`video`") && why.contains("no `..`"), "{why}");
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("uploads2", vec![upload_step("send", "renders/missing.mp4")]),
    );
    let failed = finished_run(&engine, goal.id).await;
    let why = failed.steps[&sid("send")].error.clone().unwrap_or_default();
    assert!(why.contains("renders/missing.mp4"), "{why}");
    assert!(stub.calls().is_empty(), "nothing reached the platform");
    engine.shutdown().await;
}

// ---------------------------------------------------------------------------
// How a call holds up: an ambiguous write stops, a keyed one is sent again
// with the same key, an echoed secret never reaches the output, and an
// agent reads through a connector but never writes.
// ---------------------------------------------------------------------------

#[tokio::test(flavor = "multi_thread")]
async fn an_unkeyed_write_that_times_out_is_stopped_whatever_its_retries() {
    let dir = tempfile::tempdir().unwrap();
    // The platform answers after three seconds; the operation gives it one.
    let stub = Stub::start(vec![slow(
        "POST",
        "/post",
        200,
        json!({"ts": "late"}),
        3_000,
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat_shaped(&engine, &stub, Some(TOKEN), |post| {
        post.timeout_secs = Some(1)
    });
    let mut say = post_step("say", None, None);
    say.retries = 2;
    let (goal, _) = run_on(&engine, "the launch", new_workflow("posts", vec![say]));
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    let record = &failed.steps[&sid("say")];
    assert_eq!(record.state, StepState::Failed);
    assert_eq!(
        record.attempts, 1,
        "no retry was spent on a write the platform may hold"
    );
    let why = record.error.clone().unwrap_or_default();
    assert!(
        why.contains("check there before running this step again"),
        "{why}"
    );
    assert!(
        why.contains("idempotency header"),
        "the way out is named: {why}"
    );
    tokio::time::sleep(std::time::Duration::from_millis(3_500)).await;
    assert_eq!(stub.calls().len(), 1, "sent once, never again");
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_keyed_write_is_sent_again_with_the_same_key() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("POST", "/post", 503, json!({"message": "busy"})),
        canned("POST", "/post", 200, json!({"ok": true, "ts": "9.9"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat_shaped(&engine, &stub, Some(TOKEN), |post| {
        post.idempotency = Some(bisa_core::Idempotency {
            header: "Idempotency-Key".into(),
        })
    });
    let (goal, run) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done));
    assert_eq!(done.steps[&sid("say")].output, Some(json!("9.9")));
    let calls = stub.calls();
    assert_eq!(calls.len(), 2, "the 503 was retried");
    // The key names the entry the write was sent for (`StepRecord::entered`).
    let expected = connectors::step_key(run.id, &sid("say"), done.steps[&sid("say")].entered);
    for call in &calls {
        assert_eq!(
            call.idempotency_key.as_deref(),
            Some(expected.as_str()),
            "the same key on every attempt"
        );
    }
    engine.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_secret_the_platform_echoes_never_reaches_the_steps_output() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned(
        "POST",
        "/post",
        200,
        // Its own token, and a key of somebody else's shape beside it.
        json!({"ok": true, "ts": format!("posted with {TOKEN} beside {}", somebody_elses_key())}),
    )])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done));
    let output = done.steps[&sid("say")]
        .output
        .clone()
        .unwrap_or_default()
        .to_string();
    assert!(
        !output.contains(TOKEN),
        "the answer went through the redactor: {output}"
    );
    assert!(
        !output.contains(&somebody_elses_key()),
        "a secret that is not the call's own is the redactor's to find: {output}"
    );
    assert!(
        output.contains("posted with") && output.contains("beside"),
        "the rest of the answer stands: {output}"
    );
    engine.shutdown().await;
}

/// A made-up key in a shape the redactor knows, spelled in two halves so no
/// scanner reads this file as holding one.
fn somebody_elses_key() -> String {
    format!("{}{}", "AKIA", "A".repeat(16))
}

#[tokio::test(flavor = "multi_thread")]
async fn an_agent_reads_through_a_connector_and_is_refused_a_write() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(
        (0..2)
            .map(|_| canned("GET", "/whoami", 200, json!({"user": "stub", "team": "T1"})))
            .collect(),
    )
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let account = install_chat(&engine, &stub, Some(TOKEN)).expect("an account");
    // Any agent lists the connectors; the roster carries no secret.
    let listed = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "list_connectors", "agent": "researcher"}),
    )
    .await;
    assert_eq!(listed["ok"], json!(true), "{listed}");
    assert!(
        listed["text"].as_str().unwrap_or("").contains("chat"),
        "{listed}"
    );
    assert!(!listed.to_string().contains(TOKEN));
    // A read goes out as the default account and comes back screened.
    let read = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "whoami", "agent": "researcher"}),
    )
    .await;
    assert_eq!(read["ok"], json!(true), "{read}");
    assert!(
        read.get("output").is_some() || read["withheld"] == json!(true),
        "the answer, or the screen's sentence: {read}"
    );
    assert!(!read.to_string().contains(TOKEN), "{read}");
    assert_eq!(stub.calls().len(), 1);
    assert_eq!(stub.calls()[0].path, "/whoami");
    // A write is a workflow step behind a gate, never a call.
    let refused = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "post", "params": {"text": "hi"}, "agent": "researcher"}),
    )
    .await;
    assert_eq!(refused["ok"], json!(false), "{refused}");
    assert!(
        refused["errors"][0]
            .as_str()
            .unwrap_or("")
            .contains("writes"),
        "{refused}"
    );
    assert_eq!(stub.calls().len(), 1, "nothing was posted");
    // An operation the connector does not have is named with the ones it
    // has; an account is an id, and a named one is the one that is used.
    let said = |reply: &serde_json::Value| reply["errors"][0].as_str().unwrap_or("").to_string();
    let unknown = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "nope", "agent": "researcher"}),
    )
    .await;
    assert!(
        said(&unknown).contains("has no operation `nope` (it has ")
            && said(&unknown).contains("whoami"),
        "{unknown}"
    );
    let bad_account = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "whoami", "account": "mine", "agent": "researcher"}),
    )
    .await;
    assert_eq!(said(&bad_account), "`account` is not an account id");
    assert_eq!(stub.calls().len(), 1);
    let named = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "whoami", "account": account.to_string(), "agent": "researcher"}),
    )
    .await;
    assert_eq!(named["ok"], json!(true), "{named}");
    assert_eq!(stub.calls().len(), 2);
    // The roster says which account is the default and which is connected:
    // a new default with no token yet, and the first one beside it.
    engine
        .workspace()
        .create_connector_account(NewConnectorAccount {
            connector: bisa_core::ConnectorId::new("chat").unwrap(),
            label: "spare".into(),
            params: BTreeMap::new(),
            default: true,
        })
        .unwrap();
    let listed = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "list_connectors", "agent": "researcher"}),
    )
    .await;
    let text = listed["text"].as_str().unwrap_or("").to_string();
    assert!(text.contains("spare (default, not connected)"), "{text}");
    assert!(!text.contains("(not connected),"), "{text}");
    engine.shutdown().await;
}

/// A connector installed from the catalog is a change to the definitions,
/// said on the bus: an open designer and every other window learn of it
/// without being asked to look again. A second install changes nothing and
/// says nothing.
#[tokio::test(flavor = "multi_thread")]
async fn a_connector_installed_from_the_catalog_is_announced() {
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let definitions = |e: &bisa_engine::EngineEvent| matches!(&e.payload, EnginePayload::ConnectorsChanged { what } if what.as_str() == "definitions");
    let mut rx = engine.events();
    let installed = bisa_engine::admin::install_catalog_entry(
        engine.inner(),
        bisa_store::CatalogKind::Connector,
        "slack",
    )
    .unwrap();
    assert_eq!(installed.connectors, vec!["slack".to_string()]);
    wait_for(&mut rx, "the definitions change", definitions).await;
    let mut rx = engine.events();
    bisa_engine::admin::install_catalog_entry(
        engine.inner(),
        bisa_store::CatalogKind::Connector,
        "slack",
    )
    .unwrap();
    let mut again = Vec::new();
    while let Ok(event) = rx.try_recv() {
        again.push(event);
    }
    assert!(
        !again.iter().any(definitions),
        "nothing changed, nothing said"
    );
    // A pending connection the person gave up on is forgotten by name.
    let cid = bisa_core::ConnectorId::new("slack").unwrap();
    let nobody = bisa_core::AccountId::from_ulid(ulid::Ulid::from_parts(1, 1));
    assert!(!connectors::oauth_cancel(engine.inner(), &cid, nobody));
    engine.shutdown().await;
}

/// `connectors.agents` is the workspace's word on who may call a connector
/// on their own: everyone unless it says otherwise; with *assigned*, an
/// agent carrying the Connectors skill and the platform's own; with
/// *nobody*, no one — refused in a sentence, before anything is read.
#[tokio::test(flavor = "multi_thread")]
async fn who_may_call_a_connector_is_the_workspaces_word() {
    use bisa_engine::connectors::{CONNECTORS_SKILL, NOBODY_MAY_CALL, NOT_ASSIGNED_TO_CALL};
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(
        (0..3)
            .map(|_| canned("GET", "/whoami", 200, json!({"user": "stub"})))
            .collect(),
    )
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let ws = engine.workspace();
    let read = |agent: &str| json!({"op": "call_connector", "connector": "chat", "operation": "whoami", "agent": agent});
    let policy = |word: &str| {
        ws.set_setting(
            bisa_core::SettingScope::Workspace,
            None,
            "connectors.agents",
            json!(word),
        )
        .unwrap();
    };
    let said = |reply: &serde_json::Value| reply["errors"][0].as_str().unwrap_or("").to_string();
    let bare = ws.add_agent(crate::browser::scout(vec![])).unwrap();
    // Unset: everyone, as before the setting existed.
    let reply = intake_roundtrip(engine.socket_path(), read(bare.id.as_str())).await;
    assert_eq!(reply["ok"], json!(true), "{reply}");
    assert_eq!(stub.calls().len(), 1);

    policy("nobody");
    for agent in [bare.id.as_str(), "general-agent"] {
        let reply = intake_roundtrip(engine.socket_path(), read(agent)).await;
        assert_eq!(said(&reply), NOBODY_MAY_CALL, "{agent}: {reply}");
    }
    // Refused before anything is read: a connector nobody installed is not
    // even looked for.
    let reply = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "absent", "operation": "x", "agent": bare.id.as_str()}),
    )
    .await;
    assert_eq!(said(&reply), NOBODY_MAY_CALL);

    policy("assigned");
    let reply = intake_roundtrip(engine.socket_path(), read(bare.id.as_str())).await;
    assert_eq!(said(&reply), NOT_ASSIGNED_TO_CALL);
    assert_eq!(stub.calls().len(), 1, "nothing went out under a refusal");
    ws.install(bisa_store::CatalogKind::Skill, CONNECTORS_SKILL)
        .unwrap();
    let skilled = ws
        .add_agent(crate::browser::scout(vec![bisa_core::SkillId::new(
            CONNECTORS_SKILL,
        )
        .unwrap()]))
        .unwrap();
    for agent in [skilled.id.as_str(), "general-agent"] {
        let reply = intake_roundtrip(engine.socket_path(), read(agent)).await;
        assert_eq!(reply["ok"], json!(true), "{agent}: {reply}");
    }
    assert_eq!(stub.calls().len(), 3);
    engine.shutdown().await;
}

/// A `patch` a definition calls a read is still a change to the platform:
/// it is sent once and never blindly again, and no session makes it on its
/// own word.
#[tokio::test(flavor = "multi_thread")]
async fn a_change_a_definition_calls_a_read_is_held_to_the_write_rules() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(
        (0..3)
            .map(|_| canned("PATCH", "/post", 502, json!({})))
            .collect(),
    )
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat_shaped(&engine, &stub, Some(TOKEN), |post| {
        post.method = HttpMethod::Patch;
        post.writes = false;
    });
    let refused = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "post", "params": {"text": "hi"}, "agent": "researcher"}),
    )
    .await;
    assert_eq!(refused["ok"], json!(false), "{refused}");
    assert!(
        refused["errors"][0]
            .as_str()
            .unwrap_or("")
            .contains("writes"),
        "{refused}"
    );
    assert!(stub.calls().is_empty(), "a session patched nothing");
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow("patches", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed));
    assert_eq!(
        stub.calls().len(),
        1,
        "a gateway's error says nothing of whether the change landed"
    );
    engine.shutdown().await;
}

/// The engine's start brings an installed catalog connector to the bundle's
/// revision — the definition rewritten, the credential moved to the field
/// the new scheme reads — and says so in the activity feed, since the bus
/// has nobody yet. A plain open never did it: this is a truth write, under
/// the engine's lock.
#[tokio::test(flavor = "multi_thread")]
async fn the_start_refreshes_an_installed_catalog_connector_and_moves_its_secret() {
    let dir = tempfile::tempdir().unwrap();
    let cid = ConnectorId::new("linear").unwrap();
    let account = {
        let ws = workspace(&dir);
        ws.install(bisa_store::CatalogKind::Connector, "linear")
            .unwrap();
        // The copy an earlier bundle installed: the bearer scheme, no revision.
        let mut old = ws.get_connector(&cid).unwrap();
        old.revision = 0;
        old.auth = AuthScheme::Bearer;
        ws.update_connector(old).unwrap();
        let account = ws
            .create_connector_account(NewConnectorAccount {
                connector: cid.clone(),
                label: "work".into(),
                params: BTreeMap::new(),
                default: true,
            })
            .unwrap();
        ws.set_connector_secrets(
            &cid,
            account.id,
            &BTreeMap::from([(SecretField::Token, "lin_api_1".to_string())]),
        )
        .unwrap();
        account.id
    };
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let fresh = ws.get_connector(&cid).unwrap();
    assert!(
        matches!(fresh.auth, AuthScheme::ApiKey { .. }),
        "the bundle's scheme: {:?}",
        fresh.auth
    );
    assert!(fresh.revision >= 1);
    assert_eq!(
        ws.connector_secret(&cid, account, SecretField::ApiKey)
            .unwrap()
            .as_deref(),
        Some("lin_api_1")
    );
    assert_eq!(
        ws.connector_secret(&cid, account, SecretField::Token)
            .unwrap(),
        None
    );
    let whats: Vec<String> = ws
        .activity_page(None, None, 200)
        .unwrap()
        .into_iter()
        .filter(|r| r.kind == "connectors_changed")
        .filter_map(|r| serde_json::from_str::<serde_json::Value>(&r.event).ok())
        .filter_map(|e| e["what"].as_str().map(str::to_string))
        .collect();
    assert!(
        whats.contains(&"definitions".to_string()) && whats.contains(&"accounts".to_string()),
        "the feed holds both facts: {whats:?}"
    );
    engine.shutdown().await;
}

/// An OAuth2 scheme's consent page and token endpoint are hosts the scheme
/// declares by its own URLs: a connection starts without a hand-written
/// allow list, the deny list still wins, and connecting again forgets what
/// *Check* said about the tokens held before.
#[tokio::test(flavor = "multi_thread")]
async fn an_oauth_consent_page_needs_no_allow_list_and_connecting_again_forgets_the_health() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("GET", "/whoami", 200, json!({"user": "me"})),
        canned(
            "POST",
            "/token",
            200,
            json!({"access_token": "acc-2", "refresh_token": "ref-2", "expires_in": 3600, "token_type": "bearer"}),
        ),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let def = chat(
        &stub,
        AuthScheme::OAuth2 {
            // Not one of the connector's hosts — the scheme's own.
            authorization_url: "https://consent.example.test/auth".into(),
            token_url: format!("{}/token", stub.base_url),
            scopes: vec!["chat".into()],
            pkce: true,
            extra: BTreeMap::new(),
            client_id_param: "client_id".into(),
            scope_join: Default::default(),
            code_challenge: Default::default(),
        },
    );
    let created = ws.create_connector(def).unwrap();
    assert_eq!(
        created.oauth_hosts(),
        vec!["consent.example.test".to_string(), stub.host.clone()]
    );
    let cid = ConnectorId::new("chat").unwrap();
    let account = ws
        .create_connector_account(NewConnectorAccount {
            connector: cid.clone(),
            label: "me".into(),
            params: BTreeMap::new(),
            default: true,
        })
        .unwrap();
    ws.set_connector_secrets(
        &cid,
        account.id,
        &BTreeMap::from([
            (SecretField::ClientId, "my-app".to_string()),
            (SecretField::AccessToken, "acc-1".to_string()),
        ]),
    )
    .unwrap();
    let health = &engine.inner().connector_health;
    health
        .check(engine.inner(), &cid, account.id, None)
        .await
        .unwrap();
    assert_eq!(
        health.view_of(&cid, account.id).state,
        bisa_engine::connector_health::AccountHealthState::Ok
    );

    let start = connectors::oauth_start(engine.inner(), &cid, account.id, 4478)
        .expect("the consent page is the scheme's own host");
    assert!(
        start.url.starts_with("https://consent.example.test/auth?"),
        "{}",
        start.url
    );
    let state = url_query(&start.url, "state").expect("a state");
    connectors::oauth_complete(engine.inner(), &state, "the-code")
        .await
        .unwrap();
    assert_eq!(
        health.view_of(&cid, account.id).state,
        bisa_engine::connector_health::AccountHealthState::Unknown,
        "connected again: what was checked is not what is held"
    );

    // The deny list is read ahead of the scheme's own hosts.
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "security.net.deny_hosts",
        json!(["consent.example.test"]),
    )
    .unwrap();
    engine.inner().security.invalidate();
    let err = connectors::oauth_start(engine.inner(), &cid, account.id, 4478).unwrap_err();
    assert!(err.to_string().contains("deny_hosts"), "{err}");
    engine.shutdown().await;
}

/// The node's own deadline on a connector call (`connector_timeout_secs`),
/// when the operation sets none: a platform that answers too late fails the
/// step with the deadline it had.
#[tokio::test(flavor = "multi_thread")]
async fn the_nodes_deadline_ends_a_call_the_operation_set_none_for() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![slow(
        "POST",
        "/post",
        200,
        json!({"ts": "late"}),
        3_000,
    )])
    .await;
    let engine = Engine::start(
        workspace(&dir),
        catalog_with(vec![MockAdapter::default()]),
        EngineConfig {
            connector_timeout_secs: 1,
            ..design_off_config()
        },
    )
    .unwrap();
    install_chat(&engine, &stub, Some(TOKEN));
    let (goal, _) = run_on(
        &engine,
        "a late platform",
        new_workflow("posts", vec![post_step("say", None, None)]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{failed:?}");
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(why.contains("1s") || why.contains("timed out"), "{why}");
    engine.shutdown().await;
}

// ---------------------------------------------------------------------------
// The edges: an answer that does not fit, no account here, an account read
// from a step's own words, an operation gone since the design, a stop
// cutting a call short, every method and body on the wire, paging, and the
// roster's words
// ---------------------------------------------------------------------------

/// An answer the step's own schema does not accept fails the step with
/// the schema's words; a connector that needs an account and has none here
/// fails the step saying to add one.
#[tokio::test(flavor = "multi_thread")]
async fn an_answer_that_does_not_fit_and_a_connector_with_no_account_fail_the_step() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("POST", "/post", 200, json!({"ts": "1.1"})),
        canned("POST", "/post", 200, json!({"ts": "1.2"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let mut say = post_step("say", None, None);
    if let StepKind::Connector { output_schema, .. } = &mut say.kind {
        *output_schema = Some(json!({"type": "object", "required": ["id"]}));
    }
    let (goal, _) = run_on(
        &engine,
        "a shape it is not",
        new_workflow("shaped", vec![say]),
    );
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{failed:?}");
    let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
    assert!(why.contains("does not fit"), "{why}");
    // The same answer against a shape it is: the step is done.
    let mut fits = post_step("say", None, None);
    if let StepKind::Connector { output_schema, .. } = &mut fits.kind {
        *output_schema = Some(json!({"type": "string"}));
    }
    let (goal, _) = run_on(
        &engine,
        "a shape it is",
        new_workflow("fitting", vec![fits]),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{done:?}");

    // The account went while the run held before the call: the start
    // admitted the step when one was there; the call finds none and says
    // to add one.
    let ws = engine.workspace();
    let mut hold = step(
        "hold",
        StepKind::Wait {
            until: bisa_core::WaitFor::Release,
        },
    );
    hold.then = vec![Flow::to(sid("call"))];
    let (goal, run) = run_on(
        &engine,
        "nobody here any more",
        new_workflow("lonely", vec![hold, post_step("call", None, None)]),
    );
    step_in_state(&engine, goal.id, "hold", "waiting").await;
    let account = ws
        .list_connector_accounts(&ConnectorId::new("chat").unwrap())
        .unwrap()[0]
        .id;
    ws.delete_connector_account(&ConnectorId::new("chat").unwrap(), account)
        .unwrap();
    engine.release_step(run.id, &sid("hold"), None).unwrap();
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{failed:?}");
    let why = failed.steps[&sid("call")].error.clone().unwrap_or_default();
    assert!(why.contains("no account"), "{why}");
    engine.shutdown().await;
}

/// The account a step names by id is the one called with; an input meant
/// to hold one and holding something else fails the step by name.
#[tokio::test(flavor = "multi_thread")]
async fn the_account_a_step_names_is_used_and_an_input_that_is_no_account_fails() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![canned("POST", "/post", 200, json!({"ts": "1.1"}))]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let account = install_chat(&engine, &stub, Some(TOKEN)).unwrap();
    let (goal, _) = run_on(
        &engine,
        "by id",
        new_workflow(
            "by-id",
            vec![post_step("say", Some(ValueRef::Fixed(account)), None)],
        ),
    );
    assert_eq!(
        finished_run(&engine, goal.id).await.outcome,
        Some(RunOutcome::Done)
    );

    let mut draft = new_workflow(
        "by-input",
        vec![post_step(
            "say",
            Some(ValueRef::Input {
                input: InputName::new("acct").unwrap(),
            }),
            None,
        )],
    );
    draft.inputs = vec![InputDef {
        name: InputName::new("acct").unwrap(),
        label: "Account".into(),
        kind: InputKind::Account {
            connector: Some(ConnectorId::new("chat").unwrap()),
        },
        default: None,
        required: true,
    }];
    let (goal, _) = goal_on(&engine, "by a word", draft);
    let started = engine.start_run(
        goal.id,
        BTreeMap::from([("acct".to_string(), json!("not-an-account"))]),
    );
    match started {
        Err(e) => assert!(e.to_string().contains("acct"), "{e}"),
        Ok(_) => {
            let failed = finished_run(&engine, goal.id).await;
            assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{failed:?}");
            let why = failed.steps[&sid("say")].error.clone().unwrap_or_default();
            assert!(why.contains("acct"), "{why}");
        }
    }
    engine.shutdown().await;
}

/// A stop cuts a connector call short — the call's task is aborted — and
/// leaves another run's call to finish.
#[tokio::test(flavor = "multi_thread")]
async fn a_stop_cuts_its_runs_call_short_and_leaves_anothers() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        slow("POST", "/post", 200, json!({"ts": "1"}), 2_500),
        slow("POST", "/post", 200, json!({"ts": "2"}), 2_500),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let (stopped, _) = run_on(
        &engine,
        "stopped",
        new_workflow("a", vec![post_step("say", None, None)]),
    );
    let (kept, _) = run_on(
        &engine,
        "kept",
        new_workflow("b", vec![post_step("say", None, None)]),
    );
    step_in_state(&engine, stopped.id, "say", "running").await;
    step_in_state(&engine, kept.id, "say", "running").await;
    engine.stop_goal(stopped.id, None).await.unwrap();
    let ended = finished_run(&engine, stopped.id).await;
    assert_eq!(ended.status(), bisa_core::RunStatus::Cancelled, "{ended:?}");
    let done = finished_run(&engine, kept.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{done:?}");
    engine.shutdown().await;
}

/// The roster the designer reads names every connector: its default
/// account marked, and a long description cut at a sentence's length with
/// an ellipsis.
#[tokio::test(flavor = "multi_thread")]
async fn the_roster_marks_the_default_and_cuts_a_long_description() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    install_chat(&engine, &stub, Some(TOKEN));
    let mut wordy = chat(&stub, AuthScheme::None);
    wordy.id = ConnectorId::new("wordy").unwrap();
    wordy.description = "A platform ".repeat(20);
    ws.create_connector(wordy).unwrap();
    ws.create_connector_account(NewConnectorAccount {
        connector: ConnectorId::new("chat").unwrap(),
        label: "spare".into(),
        params: BTreeMap::new(),
        default: false,
    })
    .unwrap();
    let rendered = ConnectorRoster::of(ws).unwrap().render();
    assert!(rendered.contains("(default)"), "{rendered}");
    assert!(rendered.contains("spare"), "{rendered}");
    assert!(!rendered.contains("spare (default)"), "{rendered}");
    assert!(rendered.contains("wordy"), "{rendered}");
    assert!(
        rendered.contains('…'),
        "a long description is cut: {rendered}"
    );
    engine.shutdown().await;
}

/// Every method and every body a definition may write reaches the wire as
/// written, a bool parameter among them, and a paged read follows the
/// cursor the answer names.
#[tokio::test(flavor = "multi_thread")]
async fn every_method_and_body_reaches_the_wire_and_a_paged_read_follows_the_cursor() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("PUT", "/put", 200, json!({"ok": true})),
        canned("PATCH", "/patch", 200, json!({"ok": true})),
        canned("DELETE", "/delete", 200, json!({"ok": true})),
        canned("HEAD", "/head", 200, json!({})),
        canned("POST", "/form", 200, json!({"ok": true})),
        canned("POST", "/raw", 200, json!({"ok": true})),
        canned("GET", "/pages", 200, json!({"items": [1, 2], "next": "c2"})),
        canned("GET", "/pages", 200, json!({"items": [3], "next": null})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let op = |id: &str,
              method: HttpMethod,
              path: &str,
              body: Option<OperationBody>,
              params: Vec<bisa_core::ParamDef>,
              page: Option<bisa_core::Paging>,
              select: Option<&str>| Operation {
        id: OperationId::new(id).unwrap(),
        name: id.to_uppercase(),
        description: format!("{id} on the stub"),
        method,
        path: path.into(),
        query: BTreeMap::new(),
        headers: BTreeMap::new(),
        body,
        params,
        output: OutputSpec {
            expect: None,
            select: select.map(str::to_string),
            schema: None,
            or_empty: false,
        },
        writes: !matches!(method, HttpMethod::Get | HttpMethod::Head),
        timeout_secs: None,
        idempotency: None,
        page,
    };
    let mut def = chat(&stub, AuthScheme::None);
    def.id = ConnectorId::new("shapes").unwrap();
    def.check = None;
    def.operations = vec![
        op("put", HttpMethod::Put, "/put", None, vec![], None, None),
        op(
            "patch",
            HttpMethod::Patch,
            "/patch",
            None,
            vec![],
            None,
            None,
        ),
        op(
            "delete",
            HttpMethod::Delete,
            "/delete",
            None,
            vec![],
            None,
            None,
        ),
        op("head", HttpMethod::Head, "/head", None, vec![], None, None),
        op(
            "form",
            HttpMethod::Post,
            "/form",
            Some(OperationBody::Form {
                fields: BTreeMap::from([("loud".to_string(), "{params.loud}".to_string())]),
            }),
            vec![param("loud", ParamKind::Bool, true)],
            None,
            None,
        ),
        op(
            "raw",
            HttpMethod::Post,
            "/raw",
            Some(OperationBody::Raw {
                content_type: "text/plain".into(),
                from: bisa_core::connector::ParamName::new("blob").unwrap(),
            }),
            vec![param("blob", ParamKind::Text, true)],
            None,
            None,
        ),
        {
            let mut pages = op(
                "pages",
                HttpMethod::Get,
                "/pages",
                None,
                vec![param("cursor", ParamKind::Text, false)],
                Some(bisa_core::Paging {
                    cursor_param: bisa_core::connector::ParamName::new("cursor").unwrap(),
                    next_cursor: "next".into(),
                    max_pages: 5,
                }),
                Some("items"),
            );
            pages.query = BTreeMap::from([("cursor".to_string(), "{params.cursor}".to_string())]);
            pages
        },
    ];
    ws.create_connector(def).unwrap();
    let step_for = |id: &str, params: &[(&str, &str)]| {
        step(
            id,
            StepKind::Connector {
                connector: Some(ConnectorId::new("shapes").unwrap()),
                operation: Some(OperationId::new(id).unwrap()),
                account: None,
                params: params
                    .iter()
                    .map(|(k, v)| (k.to_string(), v.to_string()))
                    .collect(),
                output_schema: None,
                unattended: true,
            },
        )
    };
    let (goal, _) = run_on(
        &engine,
        "every shape",
        new_workflow(
            "shapes",
            chain(vec![
                step_for("put", &[]),
                step_for("patch", &[]),
                step_for("delete", &[]),
                step_for("head", &[]),
                step_for("form", &[("loud", "true")]),
                step_for("raw", &[("blob", "hello there")]),
                step_for("pages", &[]),
            ]),
        ),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{done:?}");
    let calls = stub.calls();
    let methods: Vec<String> = calls.iter().map(|c| c.method.clone()).collect();
    assert_eq!(
        methods,
        ["PUT", "PATCH", "DELETE", "HEAD", "POST", "POST", "GET", "GET"]
    );
    assert!(calls[4].text.contains("loud=true"), "{}", calls[4].text);
    assert_eq!(calls[5].text, "hello there");
    assert_eq!(
        done.steps[&sid("pages")].output,
        Some(json!([1, 2, 3])),
        "the cursor the first page named was followed, and every page's items joined"
    );
    engine.shutdown().await;
}

// added by the coverage pass: connectors.rs (the desk, a step's deadline, the run's files, the call's guards)

/// A step that names no connector gets the machine's deadline; the desk
/// says how many flows are pending; and the run's files refuse a checkout
/// that cannot be read, a link that leaves it, a folder, and a file over
/// the size a connector reads — each by name.
#[tokio::test(flavor = "multi_thread")]
async fn a_deadline_without_a_definition_the_desk_in_words_and_the_runs_files_at_their_edges() {
    use bisa_connectors::Files;
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let inner = engine.inner();
    let nameless = step(
        "call",
        StepKind::Connector {
            connector: None,
            operation: None,
            account: None,
            params: BTreeMap::new(),
            output_schema: None,
            unattended: false,
        },
    );
    let deadline = connectors::step_deadline(inner, &nameless);
    let machine = std::time::Duration::from_secs(inner.config.connector_timeout_secs.max(1));
    assert!(
        deadline > machine,
        "{deadline:?} is not the machine's plus the overhead"
    );
    assert!(format!("{:?}", inner.connectors).contains("pending"));

    let checkout = dir.path().join("checkout");
    std::fs::create_dir_all(checkout.join("sub")).unwrap();
    std::fs::write(dir.path().join("outside.txt"), "x").unwrap();
    std::os::unix::fs::symlink(dir.path().join("outside.txt"), checkout.join("link.txt")).unwrap();
    let big = std::fs::File::create(checkout.join("big.bin")).unwrap();
    big.set_len(bisa_connectors::MAX_FILE_BYTES as u64 + 1)
        .unwrap();
    let files = connectors::RunFiles {
        root: checkout.clone(),
    };
    let says = |r: Result<bisa_connectors::FileData, String>| r.unwrap_err();
    assert!(says(files.read("link.txt").await).contains("points outside"));
    assert!(says(files.read("sub").await).contains("is not a file"));
    assert!(says(files.read("big.bin").await).contains("a file is read up to"));
    let gone = connectors::RunFiles {
        root: dir.path().join("nowhere"),
    };
    assert!(says(gone.read("a.txt").await).contains("not readable"));
    // A file nobody may read: its size is read, its bytes are not.
    use std::os::unix::fs::PermissionsExt;
    std::fs::write(checkout.join("locked.txt"), "x").unwrap();
    std::fs::set_permissions(
        checkout.join("locked.txt"),
        std::fs::Permissions::from_mode(0o000),
    )
    .unwrap();
    assert!(says(files.read("locked.txt").await).contains("locked.txt"));
    engine.shutdown().await;
}

/// The call's own guards, past the validator: a step that is no connector
/// step, one naming no connector, one naming no operation, and one naming
/// an operation its connector lacks — each refused by name.
#[tokio::test(flavor = "multi_thread")]
async fn a_call_refuses_a_step_that_names_too_little_by_name() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN)).unwrap();
    let (_wf, run) = workspace_run(
        &engine,
        new_workflow("plain", vec![agent_step("do", "mock")]),
    );
    let bare = |connector: Option<&str>, operation: Option<&str>| {
        step(
            "call",
            StepKind::Connector {
                connector: connector.map(|c| ConnectorId::new(c).unwrap()),
                operation: operation.map(|o| OperationId::new(o).unwrap()),
                account: None,
                params: BTreeMap::new(),
                output_schema: None,
                unattended: false,
            },
        )
    };
    let says = |e: bisa_engine::EngineError| e.to_string();
    let plain = agent_step("plain", "mock");
    let err = connectors::call(engine.inner(), &run, &plain)
        .await
        .unwrap_err();
    assert!(says(err).contains("plain"));
    let err = connectors::call(engine.inner(), &run, &bare(None, None))
        .await
        .unwrap_err();
    assert!(says(err).contains("no connector"));
    let err = connectors::call(engine.inner(), &run, &bare(Some("chat"), None))
        .await
        .unwrap_err();
    assert!(says(err).contains("no operation"));
    let err = connectors::call(engine.inner(), &run, &bare(Some("chat"), Some("nope")))
        .await
        .unwrap_err();
    assert!(says(err).contains("nope"));
    assert!(stub.calls().is_empty(), "nothing reached the wire");
    engine.shutdown().await;
}

// added by the connectors quality programme: a lost answer, a diverted call, a full pool

/// A write the platform took and never answered — the connection closed
/// before a response — is stopped, never re-sent by the step's own
/// `retries`: one request reaches the platform, and the step says it may
/// have received it.
#[tokio::test(flavor = "multi_thread")]
async fn a_write_whose_answer_was_lost_is_stopped_and_never_sent_again_by_retries() {
    use std::io::Read;
    use std::sync::atomic::{AtomicUsize, Ordering};
    let dir = tempfile::tempdir().unwrap();
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let connections = Arc::new(AtomicUsize::new(0));
    std::thread::spawn({
        let connections = Arc::clone(&connections);
        move || {
            for stream in listener.incoming() {
                let Ok(mut stream) = stream else { break };
                let mut request = [0u8; 4096];
                let _bytes_read = stream.read(&mut request);
                connections.fetch_add(1, Ordering::SeqCst);
                drop(stream);
            }
        }
    });
    let stub = Stub::start(vec![]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let mut def = chat(&stub, AuthScheme::None);
    def.base_url = format!("http://{addr}");
    def.hosts = vec![addr.to_string()];
    engine.workspace().create_connector(def).unwrap();
    let mut say = post_step("say", None, None);
    say.retries = 1;
    let (goal, _) = run_on(&engine, "lost", new_workflow("lost", vec![say]));
    let failed = finished_run(&engine, goal.id).await;
    assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{failed:?}");
    let record = &failed.steps[&sid("say")];
    assert_eq!(record.attempts, 1, "stopped, whatever `retries` allowed");
    let why = record.error.clone().unwrap_or_default();
    assert!(why.contains(bisa_core::run::AMBIGUOUS_WRITE), "{why}");
    tokio::time::sleep(std::time::Duration::from_millis(300)).await;
    assert_eq!(
        connections.load(Ordering::SeqCst),
        1,
        "one request reached the platform; a second never"
    );
    engine.shutdown().await;
}

/// A run that ends while a `connector` step's call is still in flight — a
/// sibling branch reached its end — aborts the call: the step reads
/// cancelled, the call's task is gone, and nothing waits on the platform
/// for a step nobody reads any more.
#[tokio::test(flavor = "multi_thread")]
async fn a_run_that_ends_mid_call_drops_the_call_in_flight() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![slow("POST", "/post", 200, json!({"ts": "1"}), 8_000)]).await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat(&engine, &stub, Some(TOKEN));
    let mut rx = engine.events();
    let mut first = step(
        "first",
        StepKind::Notify {
            scope: None,
            template: "go".into(),
            mentions: vec![],
            author: None,
        },
    );
    first.then = vec![Flow::to(sid("say")), Flow::to(sid("ask"))];
    let say = post_step("say", None, None);
    let mut ask = step(
        "ask",
        StepKind::Approval {
            prompt: "Done?".into(),
        },
    );
    ask.then = vec![Flow::to(sid("finish"))];
    let finish = step(
        "finish",
        StepKind::End {
            finish: Finish::Done,
        },
    );
    let (goal, run) = run_on(
        &engine,
        "a slow platform",
        new_workflow("ending", vec![first, say, ask, finish]),
    );
    // The call is in flight: the platform has the request and sits on it.
    step_in_state(&engine, goal.id, "say", "running").await;
    until("the platform has the request", || {
        (!stub.calls().is_empty()).then_some(())
    })
    .await;
    let opened = wait_for(&mut rx, "the approval gate", |e| {
        matches!(
            &e.payload,
            EnginePayload::GateOpened {
                gate: Gate::Approval,
                ..
            }
        )
    })
    .await;
    let EnginePayload::GateOpened { gate_id, .. } = opened.payload else {
        unreachable!()
    };
    let started = std::time::Instant::now();
    engine.decide(&gate_id, true, None, None, None).unwrap();
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{done:?}");
    assert!(
        started.elapsed() < std::time::Duration::from_secs(5),
        "the run did not wait the call out: {:?}",
        started.elapsed()
    );
    assert_eq!(done.steps[&sid("say")].state, StepState::Cancelled);
    assert!(
        !engine
            .inner()
            .connector_calls
            .contains_key(&(run.id, sid("say"))),
        "the call's task is gone with the run"
    );
    engine.shutdown().await;
}

/// An agent's read that waits at a full permit pool is refused in the
/// operation's own time plus the engine's overhead — never when the pool
/// frees — and the request is never sent.
#[tokio::test(flavor = "multi_thread")]
async fn an_agents_read_waiting_at_a_full_permit_pool_is_timed_out_in_the_operations_time() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        slow("POST", "/post", 200, json!({"ts": "1"}), 9_000),
        canned("GET", "/whoami", 200, json!({"user": "me"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    engine
        .set_setting(
            SettingScope::Machine,
            None,
            connectors::CONCURRENCY_KEY,
            json!(1),
        )
        .unwrap();
    let ws = engine.workspace();
    let mut def = chat(&stub, AuthScheme::Bearer);
    def.operations[1].timeout_secs = Some(1);
    ws.create_connector(def).unwrap();
    let account = ws
        .create_connector_account(NewConnectorAccount {
            connector: ConnectorId::new("chat").unwrap(),
            label: "work".into(),
            params: BTreeMap::new(),
            default: true,
        })
        .unwrap();
    ws.set_connector_secrets(
        &ConnectorId::new("chat").unwrap(),
        account.id,
        &BTreeMap::from([(SecretField::Token, TOKEN.to_string())]),
    )
    .unwrap();
    // The step's call holds the one permit.
    let (goal, _) = run_on(
        &engine,
        "hold the pool",
        new_workflow("a", vec![post_step("say", None, None)]),
    );
    step_in_state(&engine, goal.id, "say", "running").await;
    // A step reads *running* a moment before its call takes the permit: the
    // pool is full once the stub has heard the step's request, and not
    // before — a read sent in between is simply answered.
    common::until("the step's call to hold the one permit", || {
        stub.calls().iter().any(|c| c.path == "/post").then_some(())
    })
    .await;
    let started = std::time::Instant::now();
    let read = intake_roundtrip(
        engine.socket_path(),
        json!({"op": "call_connector", "connector": "chat", "operation": "whoami", "agent": "researcher"}),
    )
    .await;
    assert_eq!(read["ok"], json!(false), "{read}");
    let why = read["errors"][0].as_str().unwrap_or("").to_string();
    assert!(why.contains("timed out after 6s"), "{why}");
    assert!(
        started.elapsed() < std::time::Duration::from_secs(8),
        "refused in the operation's time plus the overhead, not when the pool freed: {:?}",
        started.elapsed()
    );
    assert_eq!(
        stub.calls().iter().filter(|c| c.path == "/whoami").count(),
        0,
        "never sent"
    );
    engine.shutdown().await;
}

// --- the hardening pass (2026-11) ---

/// A keyed write inside a loop is one write **per iteration**: the key
/// names the entry it was sent for, so the platform does not read the
/// second item's write as a replay of the first and answer it without
/// doing it. Within one entry — a retry, a restart — the key stays.
#[tokio::test(flavor = "multi_thread")]
async fn a_keyed_write_in_a_loop_carries_a_key_of_its_own_each_iteration() {
    let dir = tempfile::tempdir().unwrap();
    let stub = Stub::start(vec![
        canned("POST", "/post", 200, json!({"ok": true, "ts": "1"})),
        // The second item's first try is turned away: its retry carries the same key.
        canned("POST", "/post", 503, json!({"message": "busy"})),
        canned("POST", "/post", 200, json!({"ok": true, "ts": "2"})),
        canned("POST", "/post", 200, json!({"ok": true, "ts": "3"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    install_chat_shaped(&engine, &stub, Some(TOKEN), |post| {
        post.idempotency = Some(bisa_core::Idempotency {
            header: "Idempotency-Key".into(),
        })
    });
    let mut each = step(
        "each",
        StepKind::ForEach {
            items: "[\"a\", \"b\", \"c\"]".into(),
            max_iterations: 10,
        },
    );
    each.then = [("say", "each"), ("after", "done")]
        .iter()
        .map(|(to, branch)| Flow::branch(sid(to), bisa_core::Branch::new(*branch).unwrap()))
        .collect();
    let mut say = post_step("say", None, None);
    say.then = vec![Flow::to(sid("each"))];
    let (goal, _) = run_on(
        &engine,
        "the launch",
        new_workflow(
            "posts",
            vec![
                each,
                say,
                step(
                    "after",
                    StepKind::End {
                        finish: Finish::Done,
                    },
                ),
            ],
        ),
    );
    let done = finished_run(&engine, goal.id).await;
    assert_eq!(done.outcome, Some(RunOutcome::Done), "{:?}", done.steps);
    let keys: Vec<String> = stub
        .calls()
        .iter()
        .map(|c| c.idempotency_key.clone().unwrap_or_default())
        .collect();
    assert_eq!(keys.len(), 4, "three writes and one retry: {keys:?}");
    assert_eq!(keys[1], keys[2], "a retry is the same write: {keys:?}");
    let distinct: std::collections::BTreeSet<&String> = keys.iter().collect();
    assert_eq!(distinct.len(), 3, "one key per iteration: {keys:?}");
    assert!(keys.iter().all(|k| k.starts_with("bisa-")), "{keys:?}");
    engine.shutdown().await;
}

/// A write the platform **took** — it answered 2xx, or redirected after
/// doing it — whose answer this side then could not use (the selected field
/// is not there, the answer does not fit the step's schema) is not sent
/// again by the step's retries: each resend would be another message
/// posted. The step stops with the cause, for a person to look.
#[tokio::test(flavor = "multi_thread")]
async fn a_write_the_platform_took_is_never_sent_again_because_its_answer_was_unusable() {
    for (case, answer, status, schema) in [
        ("no selected field", json!({"ok": true}), 200, None),
        (
            "an answer that does not fit",
            json!({"ok": true, "ts": "text"}),
            200,
            Some(json!({"type": "number"})),
        ),
        ("a redirect after the work", json!({}), 302, None),
    ] {
        let dir = tempfile::tempdir().unwrap();
        let stub = Stub::start(
            (0..3)
                .map(|_| canned("POST", "/post", status, answer.clone()))
                .collect(),
        )
        .await;
        let engine = engine_with(&dir, vec![MockAdapter::default()]);
        install_chat(&engine, &stub, Some(TOKEN));
        let mut say = post_step("say", None, None);
        say.retries = 2;
        if let StepKind::Connector { output_schema, .. } = &mut say.kind {
            *output_schema = schema.clone();
        }
        let (goal, _) = run_on(&engine, "the launch", new_workflow("posts", vec![say]));
        let failed = finished_run(&engine, goal.id).await;
        assert_eq!(failed.outcome, Some(RunOutcome::Failed), "{case}");
        let record = &failed.steps[&sid("say")];
        assert_eq!(stub.calls().len(), 1, "{case}: sent once, never again");
        assert_eq!(record.attempts, 1, "{case}: no retry was spent on it");
        let why = record.error.clone().unwrap_or_default();
        assert!(
            why.contains("check there before running this step again"),
            "{case}: {why}"
        );
        engine.shutdown().await;
    }
}

/// A made-up key, spelled in two halves so no scanner reads this file as
/// holding one.
fn made_up(kind: &str) -> String {
    format!("{kind}-{}", "0a1b2c3d".repeat(2))
}

/// The second key of a key scheme, end to end: each key from the keystore
/// to its own header, an account with one key of two not connected, and
/// neither key in what a refusal says.
#[tokio::test(flavor = "multi_thread")]
async fn a_connector_with_two_keys_sends_each_in_its_own_header() {
    let dir = tempfile::tempdir().unwrap();
    let (api, app) = (made_up("api"), made_up("app"));
    let stub = Stub::start(vec![
        canned("GET", "/whoami", 200, json!({"user": "me"})),
        canned(
            "GET",
            "/whoami",
            403,
            json!({"message": format!("{app} may not read this")}),
        ),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let def = chat(
        &stub,
        serde_json::from_value(json!({
            "scheme": "api_key",
            "place": {"in": "header", "name": "DD-API-KEY"},
            "extra_keys": [{
                "secret": "app_key",
                "label": "Application key",
                "place": {"in": "header", "name": "DD-APPLICATION-KEY"}
            }]
        }))
        .unwrap(),
    );
    let cid = def.id.clone();
    ws.create_connector(def).unwrap();
    let account = ws
        .create_connector_account(NewConnectorAccount {
            connector: cid.clone(),
            label: "work".into(),
            params: BTreeMap::new(),
            default: true,
        })
        .unwrap()
        .id;
    ws.set_connector_secrets(
        &cid,
        account,
        &BTreeMap::from([(SecretField::ApiKey, api.clone())]),
    )
    .unwrap();
    let check = || {
        connectors::check_account(
            engine.inner(),
            &cid,
            account,
            connectors::check_budget(None),
        )
    };

    // One key of two: nothing is sent, and the missing one is named.
    let half = check().await.unwrap();
    assert_ne!(half.state, connectors::AccountCheckState::Connected);
    assert!(
        half.reason.clone().unwrap_or_default().contains("app_key"),
        "{half:?}"
    );
    assert!(stub.calls().is_empty(), "half a credential is never sent");

    ws.set_connector_secrets(
        &cid,
        account,
        &BTreeMap::from([(SecretField::AppKey, app.clone())]),
    )
    .unwrap();
    let ok = check().await.unwrap();
    assert_eq!(ok.state, connectors::AccountCheckState::Connected);
    let call = &stub.calls()[0];
    assert_eq!(call.header("dd-api-key"), Some(api.as_str()));
    assert_eq!(call.header("dd-application-key"), Some(app.as_str()));
    assert_eq!(call.authorization, None);

    let refused = check().await.unwrap();
    let said = refused.reason.unwrap_or_default();
    assert!(said.contains("may not read this"), "{said}");
    assert!(!said.contains(&app) && !said.contains(&api), "{said}");
    engine.shutdown().await;
}

/// A client-credentials connector, end to end: no browser — the first call
/// asks the token endpoint with the client's id and secret and a pair read
/// from the account, the token lands in the keystore with its expiry, the
/// next call reuses it, and a consent flow is refused in words.
#[tokio::test(flavor = "multi_thread")]
async fn a_client_credentials_connector_asks_for_its_own_token() {
    let dir = tempfile::tempdir().unwrap();
    let (secret, token) = (made_up("cs"), made_up("at"));
    let stub = Stub::start(vec![
        canned(
            "POST",
            "/oauth/token",
            200,
            json!({"access_token": token, "expires_in": 3600, "token_type": "bearer", "scope": "read"}),
        ),
        canned("GET", "/whoami", 200, json!({"user": "me"})),
        canned("GET", "/whoami", 200, json!({"user": "me"})),
    ])
    .await;
    let engine = engine_with(&dir, vec![MockAdapter::default()]);
    let ws = engine.workspace();
    let mut def = chat(
        &stub,
        serde_json::from_value(json!({
            "scheme": "client_credentials",
            "token_url": format!("{}/oauth/token", stub.base_url),
            "scopes": ["read"],
            "token_auth": "basic",
            "grant_type": "account_credentials",
            "params": {"account_id": "{account.tenant}"}
        }))
        .unwrap(),
    );
    def.params = vec![param("tenant", ParamKind::Text, true)];
    let cid = def.id.clone();
    ws.create_connector(def).unwrap();
    let account = ws
        .create_connector_account(NewConnectorAccount {
            connector: cid.clone(),
            label: "work".into(),
            params: BTreeMap::from([("tenant".to_string(), json!("t-42"))]),
            default: true,
        })
        .unwrap()
        .id;
    ws.set_connector_secrets(
        &cid,
        account,
        &BTreeMap::from([
            (SecretField::ClientId, "cid-1".to_string()),
            (SecretField::ClientSecret, secret.clone()),
        ]),
    )
    .unwrap();
    assert!(ws
        .get_connector_account(&cid, account)
        .unwrap()
        .is_connected(&ws.get_connector(&cid).unwrap().auth));

    let mut rx = engine.events();
    for _ in 0..2 {
        let ok = connectors::check_account(
            engine.inner(),
            &cid,
            account,
            connectors::check_budget(None),
        )
        .await
        .unwrap();
        assert_eq!(ok.state, connectors::AccountCheckState::Connected, "{ok:?}");
    }
    let calls = stub.calls();
    let asked: Vec<&Call> = calls.iter().filter(|c| c.path == "/oauth/token").collect();
    assert_eq!(asked.len(), 1, "one grant for two calls");
    let form: BTreeMap<String, String> = url::form_urlencoded::parse(asked[0].text.as_bytes())
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect();
    assert_eq!(form["grant_type"], "account_credentials");
    assert_eq!(form["scope"], "read");
    assert_eq!(form["account_id"], "t-42");
    assert!(!form.contains_key("client_secret"), "basic: {form:?}");
    assert!(asked[0]
        .authorization
        .as_deref()
        .is_some_and(|a| a.starts_with("Basic ")));
    let bearer = format!("Bearer {token}");
    assert!(calls
        .iter()
        .filter(|c| c.path == "/whoami")
        .all(|c| c.authorization.as_deref() == Some(bearer.as_str())));

    // The token is the keystore's, with its expiry and scope on the record,
    // and the desktop hears the account changed.
    let record = ws.get_connector_account(&cid, account).unwrap();
    assert!(record.auth.fields_set.contains(&SecretField::AccessToken));
    assert!(record.auth.expires_at.is_some());
    assert_eq!(record.auth.scope.as_deref(), Some("read"));
    assert_eq!(
        ws.connector_secret(&cid, account, SecretField::AccessToken)
            .unwrap()
            .as_deref(),
        Some(token.as_str())
    );
    wait_for(&mut rx, "the accounts change", |e| {
        matches!(&e.payload, EnginePayload::ConnectorsChanged { what } if what.as_str() == "accounts")
    })
    .await;

    // No consent page exists for this scheme: connecting is setting secrets.
    let refused = connectors::oauth_start(engine.inner(), &cid, account, 4478).unwrap_err();
    assert!(
        refused.to_string().contains("client_credentials"),
        "{refused}"
    );
    engine.shutdown().await;
}
