//! Connectors over HTTP: a definition validates before it lands, an account's
//! rows say which secret fields are set and never a value, the OAuth callback
//! listener comes up on the configured port for a flow and goes away after
//! it, its page never echoes a code, and it is the one connector route that
//! answers without the token.

use crate::node::Node;
use http_body_util::{BodyExt as _, Full};
use hyper::body::Bytes;
use hyper::Request;
use hyper_util::rt::TokioIo;
use serde_json::{json, Value};
use std::time::Duration;

/// A loopback stub standing in for a platform: a token endpoint and a
/// `check` endpoint. Nothing real is reached.
async fn platform_stub() -> (String, tokio::task::JoinHandle<()>) {
    use axum::routing::{get, post};
    let app = axum::Router::new()
        .route(
            "/token",
            post(|| async {
                axum::Json(json!({
                    "access_token": "stub-access-token",
                    "token_type": "bearer",
                    "expires_in": 3600,
                    "refresh_token": "stub-refresh-token"
                }))
            }),
        )
        .route("/me", get(|| async { axum::Json(json!({"ok": true})) }));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let task = tokio::spawn(async move {
        let _served = axum::serve(listener, app).await;
    });
    (format!("127.0.0.1:{}", addr.port()), task)
}

fn free_port() -> u16 {
    std::net::TcpListener::bind(("127.0.0.1", 0))
        .unwrap()
        .local_addr()
        .unwrap()
        .port()
}

/// A bearer-auth definition over the stub, with one `check` operation.
fn bearer_definition(host: &str) -> Value {
    json!({
        "id": "acme",
        "name": "Acme",
        "description": "A stub platform.",
        "tags": ["ops"],
        "base_url": format!("http://{host}"),
        "hosts": [host],
        "auth": { "scheme": "bearer" },
        "operations": [{
            "id": "me",
            "name": "Who am I",
            "description": "Answers the account.",
            "method": "get",
            "path": "/me",
            "output": {},
            "writes": false
        }],
        "check": "me"
    })
}

fn oauth_definition(host: &str) -> Value {
    json!({
        "id": "acme-oauth",
        "name": "Acme OAuth",
        "description": "A stub platform that speaks OAuth.",
        "tags": ["ops"],
        "base_url": format!("http://{host}"),
        "hosts": [host],
        "auth": {
            "scheme": "oauth2",
            "authorization_url": format!("http://{host}/auth"),
            "token_url": format!("http://{host}/token"),
            "scopes": ["read"],
            "pkce": true,
            "extra": {}
        },
        "operations": [{
            "id": "me",
            "name": "Who am I",
            "description": "Answers the account.",
            "method": "get",
            "path": "/me",
            "output": {},
            "writes": false
        }],
        "check": "me"
    })
}

/// One raw request over TCP to the callback listener: status and body text.
async fn tcp_get(port: u16, path: &str) -> std::io::Result<(u16, String)> {
    let stream = tokio::net::TcpStream::connect(("127.0.0.1", port)).await?;
    let (mut sender, conn) = hyper::client::conn::http1::handshake(TokioIo::new(stream))
        .await
        .map_err(std::io::Error::other)?;
    tokio::spawn(conn);
    let request = Request::builder()
        .method("GET")
        .uri(path)
        .header(hyper::header::HOST, "127.0.0.1")
        .body(Full::new(Bytes::new()))
        .unwrap();
    let resp = sender
        .send_request(request)
        .await
        .map_err(std::io::Error::other)?;
    let status = resp.status().as_u16();
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    Ok((status, String::from_utf8_lossy(&bytes).into_owned()))
}

fn query_param(url: &str, name: &str) -> Option<String> {
    let (_, query) = url.split_once('?')?;
    query.split('&').find_map(|pair| {
        let (k, v) = pair.split_once('=')?;
        (k == name).then(|| v.to_string())
    })
}

/// A connector or an account nobody recorded is not found; one whose file
/// was cut short is said as that, by its file, and the lists go on without
/// it — never a bare parse error, never a refusal of the request.
#[tokio::test(flavor = "multi_thread")]
async fn a_connector_nobody_recorded_is_not_found_and_one_cut_short_is_said_by_its_file() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let said = |v: &Value| v["error"].as_str().unwrap_or_default().to_string();

    let (status, v) = node.req("GET", "/connectors/nobody", None).await;
    assert_eq!(status, 404, "{v}");
    assert!(said(&v).contains("nobody"), "{v}");
    let (status, v) = node
        .req(
            "POST",
            "/connectors/nobody/accounts/01ARZ3NDEKTSV4RRFFQ69G5FAV/check",
            Some(json!({})),
        )
        .await;
    assert_eq!(status, 404, "{v}");

    node.post("/connectors", bearer_definition(&host)).await;
    let mut other = bearer_definition(&host);
    other["id"] = json!("beta");
    other["name"] = json!("Beta");
    node.post("/connectors", other).await;
    let row = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "work", "secrets": {"token": "acme-token-that-must-never-show"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let (status, v) = node
        .req(
            "POST",
            "/connectors/acme/accounts/01ARZ3NDEKTSV4RRFFQ69G5FAV/check",
            Some(json!({})),
        )
        .await;
    assert_eq!(status, 404, "an account nobody added: {v}");

    // Written over by something that is no record — another shape of the
    // code, a disk that lost the end of the file.
    let paths = node.ws.paths();
    let connector = paths.connector_file(&bisa_core::ConnectorId::new("beta").unwrap());
    let account = paths.connector_account_file(
        &bisa_core::ConnectorId::new("acme").unwrap(),
        aid.parse().unwrap(),
    );
    for file in [&connector, &account] {
        assert!(file.is_file(), "{}", file.display());
        std::fs::write(file, b"{ \"id\": ").unwrap();
    }
    let (status, v) = node.req("GET", "/connectors/beta", None).await;
    assert_eq!(status, 404, "{v}");
    assert!(
        said(&v).contains("beta.json") && !said(&v).contains("not found"),
        "names the file it could not read: {v}"
    );
    let listed = node.get("/connectors").await;
    let ids: Vec<&str> = listed["connectors"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|c| c["connector"]["id"].as_str().or(c["id"].as_str()))
        .collect();
    assert_eq!(ids, ["acme"], "the list goes on without it: {listed}");
    let accounts = node.get("/connectors/acme/accounts").await;
    assert_eq!(accounts["accounts"], json!([]), "{accounts}");
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme/accounts/{aid}/check"),
            Some(json!({})),
        )
        .await;
    assert_eq!(status, 404, "{v}");
    assert!(said(&v).contains(&format!("{aid}.json")), "{v}");
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn connector_accounts_carry_which_fields_are_set_and_never_a_value() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let created = node.post("/connectors", bearer_definition(&host)).await;
    assert_eq!(created["connector"]["id"], "acme");
    assert_eq!(created["connector"]["auth"], "bearer");
    assert_eq!(created["connector"]["accounts"], 0);

    let secret = "acme-token-that-must-never-show";
    let row = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "work", "secrets": {"token": secret}}),
        )
        .await;
    assert_eq!(row["label"], "work");
    assert_eq!(row["default"], true, "the first account is the default");
    assert_eq!(row["secrets_set"], json!(["token"]));
    assert_eq!(row["token_source"], "file");
    assert!(
        row.get("oauth").is_none(),
        "a bearer account has no OAuth facts"
    );
    let aid = row["id"].as_str().unwrap().to_string();

    for path in [
        "/connectors",
        "/connectors/acme",
        "/connectors/acme/accounts",
    ] {
        let text = node.get(path).await.to_string();
        assert!(!text.contains(secret), "{path} leaks the token: {text}");
    }
    let detail = node.get("/connectors/acme").await;
    assert_eq!(detail["accounts"][0]["id"], aid);
    assert_eq!(detail["connector"]["operations"][0]["id"], "me");

    // A field the scheme does not have is refused by name.
    let (status, v) = node
        .req(
            "PUT",
            "/connectors/acme/accounts",
            Some(json!({"id": aid, "label": "work", "secrets": {"api_key": "k"}})),
        )
        .await;
    assert_eq!(status, 400, "{v}");
    assert!(v["error"].as_str().unwrap().contains("api_key"), "{v}");

    // The check runs the one operation against the stub.
    let check = node
        .post(&format!("/connectors/acme/accounts/{aid}/check"), json!({}))
        .await;
    assert_eq!(check["state"], "connected", "{check}");
    assert_eq!(check["status"], 200);

    // Forgotten: the row is gone, and so is the token.
    node.delete(&format!("/connectors/acme/accounts/{aid}"))
        .await;
    assert_eq!(
        node.get("/connectors/acme/accounts").await["accounts"],
        json!([])
    );
    node.shutdown().await;
}

/// A webhook-shaped connector over HTTP: its key is placed in the address.
/// The definition validates, a prefix or a name on such a place is refused,
/// and a check reaches the platform only at the address the key completes —
/// while no answer of the node carries the key.
#[tokio::test(flavor = "multi_thread")]
async fn a_key_in_the_address_is_validated_kept_and_sent_as_the_address() {
    use axum::routing::get;
    const KEY: &str = "u-1234567/h-abcdefg";
    let app = axum::Router::new().route(
        "/hooks/catch/u-1234567/h-abcdefg/me",
        get(|| async { axum::Json(json!({"ok": true})) }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let host = format!("127.0.0.1:{}", listener.local_addr().unwrap().port());
    let _stub = tokio::spawn(async move {
        let _served = axum::serve(listener, app).await;
    });
    let node = Node::start().await;
    let mut hooked = bearer_definition(&host);
    hooked["base_url"] = json!(format!("http://{host}/hooks/catch"));
    hooked["auth"] = json!({"scheme": "api_key", "place": {"in": "path"}});
    assert_eq!(
        node.post("/connectors/validate", hooked.clone()).await,
        json!({"ok": true, "problems": []})
    );

    // The address carries the key as it is.
    let mut prefixed = hooked.clone();
    prefixed["auth"]["prefix"] = json!("Token ");
    let v = node.post("/connectors/validate", prefixed).await;
    assert_eq!(v["ok"], false, "{v}");
    assert_eq!(v["problems"][0]["field"], "auth.prefix", "{v}");
    assert_eq!(
        v["problems"][0]["text"]["id"], "problem-connector-path-key-takes-no-prefix",
        "{v}"
    );
    // And the place has no name to give.
    let mut named = hooked.clone();
    named["auth"]["place"]["name"] = json!("hook");
    let (status, v) = node.req("POST", "/connectors/validate", Some(named)).await;
    assert_eq!(status, 400, "{v}");
    assert!(
        v["error"].as_str().is_some_and(|e| e.contains("name")),
        "the refusal names the field the place does not have: {v}"
    );

    let created = node.post("/connectors", hooked).await;
    assert_eq!(created["connector"]["auth"], "api_key", "{created}");
    let row = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "the hook", "secrets": {"api_key": KEY}}),
        )
        .await;
    assert_eq!(row["secrets_set"], json!(["api_key"]), "{row}");
    let aid = row["id"].as_str().unwrap().to_string();
    let check = node
        .post(&format!("/connectors/acme/accounts/{aid}/check"), json!({}))
        .await;
    assert_eq!(
        check["state"], "connected",
        "only the address the key completes answers: {check}"
    );
    for path in [
        "/connectors".to_string(),
        "/connectors/acme".to_string(),
        "/connectors/acme/accounts".to_string(),
    ] {
        let text = node.get(&path).await.to_string();
        assert!(
            !text.contains("h-abcdefg") && !text.contains("u-1234567"),
            "{path} says the key: {text}"
        );
    }
    assert!(!check.to_string().contains("h-abcdefg"), "{check}");
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn validate_answers_problems_without_saving() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let mut bad = bearer_definition(&host);
    bad["hosts"] = json!([]);
    let v = node.post("/connectors/validate", bad.clone()).await;
    assert_eq!(v["ok"], false);
    assert!(!v["problems"].as_array().unwrap().is_empty(), "{v}");
    assert!(
        v["problems"][0]["text"]["id"].is_string(),
        "a problem is a message, not prose"
    );
    // A parameter's default of another kind is named at the operation's params.
    let mut wrong_default = bearer_definition(&host);
    wrong_default["operations"][0]["params"] = json!([
        {"name": "max", "label": "Max", "kind": "number", "default": "100"}
    ]);
    let v = node.post("/connectors/validate", wrong_default).await;
    assert_eq!(v["ok"], false, "{v}");
    assert!(
        v["problems"]
            .as_array()
            .unwrap()
            .iter()
            .any(|p| p["text"]["id"] == json!("problem-connector-parameter-default-not-of-kind")),
        "{v}"
    );
    assert_eq!(
        node.get("/connectors").await["connectors"],
        json!([]),
        "nothing was saved"
    );

    // The same definition refused on create, with the problems typed.
    let (status, e) = node.req("POST", "/connectors", Some(bad)).await;
    assert_eq!(status, 400, "{e}");
    assert!(
        e["detail"]["problems"]
            .as_array()
            .is_some_and(|p| !p.is_empty()),
        "{e}"
    );

    let good = node
        .post("/connectors/validate", bearer_definition(&host))
        .await;
    assert_eq!(good, json!({"ok": true, "problems": []}));
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_catalog_connector_cannot_be_put_and_a_used_one_cannot_be_deleted() {
    let node = Node::start().await;
    let installed = node
        .post(
            "/catalog/install",
            json!({"kind": "connector", "slug": "slack"}),
        )
        .await;
    assert_eq!(installed["installed"]["connectors"], json!(["slack"]));
    let slack = node.get("/connectors/slack").await;
    assert_eq!(
        slack["connector"]["origin"],
        json!({"catalog": {"slug": "slack"}})
    );

    // The catalog's is not edited here.
    let mut body = slack["connector"].clone();
    body.as_object_mut().unwrap().remove("origin");
    body.as_object_mut().unwrap().remove("created_at");
    body.as_object_mut().unwrap().remove("revision");
    body["name"] = json!("Renamed");
    let (status, v) = node.req("PUT", "/connectors/slack", Some(body)).await;
    assert_eq!(status, 409, "{v}");

    // An account makes it used; so does a step.
    let row = node
        .put(
            "/connectors/slack/accounts",
            json!({"label": "team", "secrets": {"token": "xoxb-stub"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let (status, v) = node.req("DELETE", "/connectors/slack", None).await;
    assert_eq!(status, 409, "{v}");
    assert!(v["error"].as_str().unwrap().contains("team"), "{v}");
    node.delete(&format!("/connectors/slack/accounts/{aid}"))
        .await;
    let wf = node
        .workflow(json!({
            "name": "tell slack",
            "steps": [{
                "id": "tell", "name": "Tell", "kind": "connector",
                "connector": "slack", "operation": "post_message",
                "params": {"channel": "general", "text": "hello"}
            }]
        }))
        .await;
    let (status, v) = node.req("DELETE", "/connectors/slack", None).await;
    assert_eq!(status, 409, "{v}");
    assert!(v["error"].as_str().unwrap().contains("tell slack"), "{v}");
    node.delete(&format!("/workflows/{wf}")).await;
    node.delete("/connectors/slack").await;
    assert_eq!(node.get("/connectors").await["connectors"], json!([]));
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn the_callback_is_token_exempt_and_everything_else_under_connectors_is_not() {
    let node = Node::start().await;
    // Without the token: the callback answers (a 400 for a stale link), the
    // rest is 401.
    let (status, _) = node
        .req_without_token("GET", "/connectors/oauth/callback?state=nope&code=x")
        .await;
    assert_eq!(status, 400);
    for path in [
        "/connectors",
        "/connectors/slack",
        "/connectors/slack/accounts",
    ] {
        let (status, _) = node.req_without_token("GET", path).await;
        assert_eq!(status, 401, "{path}");
    }
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn oauth_start_binds_the_configured_port_and_stops_after_completion() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let port = free_port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": port}}),
    )
    .await;
    node.post("/connectors", oauth_definition(&host)).await;
    let row = node
        .put(
            "/connectors/acme-oauth/accounts",
            json!({"label": "me", "secrets": {"client_id": "stub-client", "client_secret": "stub-secret"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    assert_eq!(row["oauth"]["expired"], false);
    assert!(row["oauth"].get("expires_at").is_none());

    // Nothing listens on the port before a flow starts.
    assert!(tcp_get(port, "/connectors/oauth/callback").await.is_err());

    let started = node
        .post(
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/start"),
            json!({}),
        )
        .await;
    let url = started["url"].as_str().unwrap().to_string();
    assert!(url.starts_with(&format!("http://{host}/auth?")), "{url}");
    assert_eq!(
        started["redirect_uri"],
        format!("http://127.0.0.1:{port}/connectors/oauth/callback")
    );
    let state = query_param(&url, "state").expect("a state");
    assert!(query_param(&url, "code_challenge").is_some(), "PKCE");

    // The listener is up: a stale state is a 400 page that echoes nothing.
    let (status, body) = tcp_get(
        port,
        "/connectors/oauth/callback?state=stale&code=SECRETCODE",
    )
    .await
    .expect("the callback listener is up");
    assert_eq!(status, 400);
    assert!(body.contains("stale or unknown"), "{body}");
    assert!(!body.contains("SECRETCODE"));
    assert!(!body.contains("<script"));

    // The browser comes back: the exchange runs against the stub, the tokens
    // land in the keystore, and the page says so without the code.
    let (status, body) = tcp_get(
        port,
        &format!("/connectors/oauth/callback?state={state}&code=THECODE"),
    )
    .await
    .unwrap();
    assert_eq!(status, 200, "{body}");
    assert!(body.contains("Connected"), "{body}");
    assert!(!body.contains("THECODE"));
    let rows = node.get("/connectors/acme-oauth/accounts").await;
    let mine = &rows["accounts"][0];
    let set = mine["secrets_set"].as_array().unwrap();
    assert!(
        set.contains(&json!("access_token")) && set.contains(&json!("refresh_token")),
        "{mine}"
    );
    assert!(mine["oauth"]["expires_at"].as_u64().is_some());
    assert_eq!(mine["oauth"]["expired"], false);
    assert!(!rows.to_string().contains("stub-access-token"));

    // No flow pending: the listener is gone.
    let mut down = false;
    for _ in 0..50 {
        if tcp_get(port, "/connectors/oauth/callback").await.is_err() {
            down = true;
            break;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    assert!(down, "the callback listener stayed up after the last flow");

    // The pasted-code door completes a started flow too.
    node.post(
        &format!("/connectors/acme-oauth/accounts/{aid}/oauth/start"),
        json!({}),
    )
    .await;
    let done = node
        .post(
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/complete"),
            json!({"code": "PASTED"}),
        )
        .await;
    assert_eq!(done["connected"], true);
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/complete"),
            Some(json!({"code": "AGAIN"})),
        )
        .await;
    assert_eq!(status, 400, "no flow is pending any more: {v}");

    // A person who gives up says so: the flow is forgotten, a code pasted
    // afterwards has nothing to complete, and the listener is let go.
    node.post(
        &format!("/connectors/acme-oauth/accounts/{aid}/oauth/start"),
        json!({}),
    )
    .await;
    let gone = node
        .post(
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/cancel"),
            json!({}),
        )
        .await;
    assert_eq!(gone["cancelled"], true, "{gone}");
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/complete"),
            Some(json!({"code": "LATE"})),
        )
        .await;
    assert_eq!(status, 400, "the flow was given up: {v}");
    let mut down = false;
    for _ in 0..50 {
        if tcp_get(port, "/connectors/oauth/callback").await.is_err() {
            down = true;
            break;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    assert!(down, "the callback listener stayed up after a cancel");
    let again = node
        .post(
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/cancel"),
            json!({}),
        )
        .await;
    assert_eq!(again["cancelled"], false, "nothing was pending: {again}");
    node.shutdown().await;
}

/// A stub whose `me` sits on its answer — a platform that is slow.
async fn sleepy_platform_stub(delay: Duration) -> (String, tokio::task::JoinHandle<()>) {
    use axum::routing::get;
    let app = axum::Router::new().route(
        "/me",
        get(move || async move {
            tokio::time::sleep(delay).await;
            axum::Json(json!({"ok": true}))
        }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let task = tokio::spawn(async move {
        let _served = axum::serve(listener, app).await;
    });
    (format!("127.0.0.1:{}", addr.port()), task)
}

/// Every account row carries its health — unknown until a check, then what
/// the check found and when — the check takes a budget, a budget the body
/// cannot spell is refused, and new secrets take the health down.
#[tokio::test(flavor = "multi_thread")]
async fn account_rows_carry_the_health_the_last_check_found() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    node.post("/connectors", bearer_definition(&host)).await;
    let row = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "work", "secrets": {"token": "acme-token"}}),
        )
        .await;
    assert_eq!(row["health"], json!({"state": "unknown"}), "{row}");
    let aid = row["id"].as_str().unwrap().to_string();
    let listed = node.get("/connectors").await;
    assert_eq!(
        listed["connectors"][0]["check"], "me",
        "the row names the operation *Check* runs: {listed}"
    );

    // With an empty body and with a budget: the same check.
    let (status, check) = node
        .req(
            "POST",
            &format!("/connectors/acme/accounts/{aid}/check"),
            Some(json!({})),
        )
        .await;
    assert_eq!(status, 200, "{check}");
    assert_eq!(check["state"], "connected");
    let check = node
        .post(
            &format!("/connectors/acme/accounts/{aid}/check"),
            json!({"timeout_secs": 5}),
        )
        .await;
    assert_eq!(check["state"], "connected", "{check}");
    let accounts = node.get("/connectors/acme/accounts").await;
    let health = &accounts["accounts"][0]["health"];
    assert_eq!(health["state"], "ok", "{accounts}");
    assert_eq!(health["check"], "connected");
    assert_eq!(health["status"], 200);
    assert!(health["checked_at"].as_u64().is_some_and(|t| t > 0));
    let detail = node.get("/connectors/acme").await;
    assert_eq!(detail["accounts"][0]["health"]["state"], "ok", "{detail}");

    // A key the body does not have is refused by name.
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme/accounts/{aid}/check"),
            Some(json!({"nope": 1})),
        )
        .await;
    assert_eq!(status, 400, "{v}");

    // New secrets: what was checked is not what is held.
    node.put(
        "/connectors/acme/accounts",
        json!({"id": aid, "label": "work", "secrets": {"token": "another"}}),
    )
    .await;
    let accounts = node.get("/connectors/acme/accounts").await;
    assert_eq!(
        accounts["accounts"][0]["health"],
        json!({"state": "unknown"})
    );
    node.shutdown().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_check_budget_ends_the_wait_on_a_platform_that_never_answers() {
    let node = Node::start().await;
    let (host, _stub) = sleepy_platform_stub(Duration::from_secs(5)).await;
    node.post("/connectors", bearer_definition(&host)).await;
    let row = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "work", "secrets": {"token": "acme-token"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let started = std::time::Instant::now();
    let check = node
        .post(
            &format!("/connectors/acme/accounts/{aid}/check"),
            json!({"timeout_secs": 1}),
        )
        .await;
    assert!(started.elapsed() < Duration::from_secs(4), "{check}");
    assert_eq!(check["state"], "unreachable", "{check}");
    let accounts = node.get("/connectors/acme/accounts").await;
    let health = &accounts["accounts"][0]["health"];
    assert_eq!(health["state"], "failing", "{accounts}");
    assert_eq!(health["check"], "unreachable");
    node.shutdown().await;
}

// added by the coverage pass: connectors.rs

/// The connector routes' edges: a body naming another connector than the
/// path, an edit that is refused with its problems and one that lands, a
/// validation with tags that are no tags, a list narrowed by tag, an
/// account that is no id, an account edited with its secrets and made the
/// default in one body, and a pasted code that is blank.
#[tokio::test(flavor = "multi_thread")]
async fn the_connector_routes_at_their_edges() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    node.post("/connectors", bearer_definition(&host)).await;

    let mut other = bearer_definition(&host);
    other["id"] = json!("other");
    let (status, v) = node.req("PUT", "/connectors/acme", Some(other)).await;
    assert_eq!(status, 400, "{v}");
    let mut broken = bearer_definition(&host);
    broken["check"] = json!("missing");
    let (status, v) = node.req("PUT", "/connectors/acme", Some(broken)).await;
    assert_eq!(status, 400, "{v}");
    assert_eq!(v["detail"]["problems"][0]["field"], "check", "{v}");
    let mut mistagged = bearer_definition(&host);
    mistagged["tags"] = json!(["not a tag!"]);
    let (status, v) = node.req("PUT", "/connectors/acme", Some(mistagged)).await;
    assert_eq!(status, 400, "{v}");
    let mut renamed = bearer_definition(&host);
    renamed["description"] = json!("The same platform, described anew.");
    let (status, v) = node.req("PUT", "/connectors/acme", Some(renamed)).await;
    assert_eq!(status, 200, "{v}");
    assert_eq!(v["connector"]["id"], "acme");
    let detail = node.get("/connectors/acme").await;
    assert_eq!(
        detail["connector"]["description"],
        "The same platform, described anew."
    );

    let mut tagged_wrong = bearer_definition(&host);
    tagged_wrong["id"] = json!("tagged");
    tagged_wrong["tags"] = json!(["not a tag!"]);
    let v = node.post("/connectors/validate", tagged_wrong).await;
    assert_eq!(v["ok"], false, "{v}");
    assert!(
        v["problems"]
            .as_array()
            .unwrap()
            .iter()
            .any(|p| p["field"] == json!("tags")),
        "{v}"
    );

    // A definition with tags that are no tags is refused at the door, and
    // one with more problems than the words name says how many more.
    let mut untagged = bearer_definition(&host);
    untagged["id"] = json!("untagged");
    untagged["tags"] = json!(["not a tag!"]);
    let (status, v) = node.req("POST", "/connectors", Some(untagged)).await;
    assert_eq!(status, 400, "{v}");
    let many = json!({
        "id": "many", "name": " ", "description": " ", "base_url": "", "hosts": [],
        "auth": {"scheme": "bearer"}, "operations": [], "check": "missing"
    });
    let v = node.post("/connectors/validate", many.clone()).await;
    assert!(v["problems"].as_array().unwrap().len() > 3, "{v}");
    let (status, v) = node.req("POST", "/connectors", Some(many)).await;
    assert_eq!(status, 400, "{v}");
    assert!(v["error"].as_str().unwrap().contains("more"), "{v}");
    // An account with a parameter the connector never declared.
    let (status, v) = node
        .req(
            "PUT",
            "/connectors/acme/accounts",
            Some(json!({"label": "odd", "params": {"nope": 1}, "secrets": {"token": "t-0"}})),
        )
        .await;
    assert_eq!(status, 400, "{v}");

    let listed = node.get("/connectors?tag=ops").await;
    assert_eq!(
        listed["connectors"].as_array().unwrap().len(),
        1,
        "{listed}"
    );
    let none = node.get("/connectors?tag=nope").await;
    assert_eq!(none["connectors"], json!([]), "{none}");

    let (status, v) = node
        .req("DELETE", "/connectors/acme/accounts/not-an-id", None)
        .await;
    assert_eq!(status, 404, "{v}");

    let first = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "first", "secrets": {"token": "t-1"}}),
        )
        .await;
    let second = node
        .put(
            "/connectors/acme/accounts",
            json!({"label": "second", "secrets": {"token": "t-2"}}),
        )
        .await;
    assert_eq!(first["default"], true);
    assert_eq!(second["default"], false);
    let edited = node
        .put(
            "/connectors/acme/accounts",
            json!({"id": second["id"], "label": "second", "secrets": {"token": "t-3"}, "default": true}),
        )
        .await;
    assert_eq!(edited["default"], true, "{edited}");
    assert_eq!(edited["secrets_set"], json!(["token"]));
    let relabelled = node
        .put(
            "/connectors/acme/accounts",
            json!({"id": second["id"], "label": "second, renamed"}),
        )
        .await;
    assert_eq!(relabelled["label"], "second, renamed", "{relabelled}");
    let rows = node.get("/connectors/acme/accounts").await;
    let defaults: Vec<bool> = rows["accounts"]
        .as_array()
        .unwrap()
        .iter()
        .map(|a| a["default"].as_bool().unwrap())
        .collect();
    assert_eq!(
        defaults.iter().filter(|d| **d).count(),
        1,
        "one default: {rows}"
    );

    let aid = first["id"].as_str().unwrap();
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme/accounts/{aid}/oauth/complete"),
            Some(json!({"code": "   "})),
        )
        .await;
    assert_eq!(status, 400, "{v}");
    node.shutdown().await;
}

/// The page the browser lands on when the platform declined: a refusal
/// with the platform's reason, every angle bracket of it escaped.
#[tokio::test(flavor = "multi_thread")]
async fn a_declined_consent_lands_on_a_page_that_says_so_and_escapes_the_reason() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let port = free_port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": port}}),
    )
    .await;
    node.post("/connectors", oauth_definition(&host)).await;
    let row = node
        .put(
            "/connectors/acme-oauth/accounts",
            json!({"label": "me", "secrets": {"client_id": "stub-client", "client_secret": "stub-secret"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let started = node
        .post(
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/start"),
            json!({}),
        )
        .await;
    let (status, body) = tcp_get(
        port,
        "/connectors/oauth/callback?error=access_denied&error_description=%3Cb%3E%22no%22%26%27%3C%2Fb%3E",
    )
    .await
    .unwrap();
    assert_eq!(status, 400, "{body}");
    assert!(
        body.contains("&lt;b&gt;&quot;no&quot;&amp;&#39;&lt;/b&gt;"),
        "{body}"
    );
    assert!(!body.contains("<b>"), "{body}");
    // A decline that names its flow abandons it — the one above named none
    // and abandoned nothing — and the listener goes at once rather than
    // waiting the flow's lifetime out.
    let state = query_param(started["url"].as_str().unwrap(), "state").unwrap();
    let (status, _) = tcp_get(
        port,
        &format!("/connectors/oauth/callback?error=access_denied&state={state}"),
    )
    .await
    .unwrap();
    assert_eq!(status, 400);
    port_refuses_soon(port).await;
    node.shutdown().await;
}

/// The port refuses within a few seconds: the listener went down.
async fn port_refuses_soon(port: u16) {
    let deadline = std::time::Instant::now() + Duration::from_secs(10);
    loop {
        if tcp_get(port, "/connectors/oauth/callback").await.is_err() {
            return;
        }
        assert!(
            std::time::Instant::now() < deadline,
            "the callback listener on {port} stayed up"
        );
        tokio::time::sleep(Duration::from_millis(100)).await;
    }
}

/// A platform whose token endpoint refuses the exchange — the code was used,
/// the client is not known — in OAuth's own words.
async fn refusing_platform_stub() -> (String, tokio::task::JoinHandle<()>) {
    use axum::http::StatusCode;
    use axum::routing::{get, post};
    let app = axum::Router::new()
        .route(
            "/token",
            post(|| async {
                (
                    StatusCode::BAD_REQUEST,
                    axum::Json(json!({
                        "error": "invalid_grant",
                        "error_description": "the code was already used"
                    })),
                )
            }),
        )
        .route("/me", get(|| async { axum::Json(json!({"ok": true})) }));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let task = tokio::spawn(async move {
        let _served = axum::serve(listener, app).await;
    });
    (format!("127.0.0.1:{}", addr.port()), task)
}

/// A refused exchange is said as the platform's refusal, in its words, not
/// as a stale link; through the route it is a coded refusal a client tells
/// apart; and a forgotten account's pending flow goes with it, the listener
/// too.
#[tokio::test(flavor = "multi_thread")]
async fn a_refused_exchange_is_the_platforms_word_and_a_forgotten_flow_frees_the_listener() {
    let node = Node::start().await;
    let (host, _stub) = refusing_platform_stub().await;
    let port = free_port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": port}}),
    )
    .await;
    node.post("/connectors", oauth_definition(&host)).await;
    let row = node
        .put(
            "/connectors/acme-oauth/accounts",
            json!({"label": "me", "secrets": {"client_id": "stub-client", "client_secret": "stub-secret"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let start_path = format!("/connectors/acme-oauth/accounts/{aid}/oauth/start");
    // The browser lands with a code the platform will not take.
    let (_, started) = node.req("POST", &start_path, Some(json!({}))).await;
    let state = query_param(started["url"].as_str().unwrap(), "state").unwrap();
    let (status, body) = tcp_get(
        port,
        &format!("/connectors/oauth/callback?code=used&state={state}"),
    )
    .await
    .unwrap();
    assert_eq!(status, 400, "{body}");
    assert!(
        body.contains("refused to finish the connection") && body.contains("invalid_grant"),
        "the platform's own refusal, not a stale link: {body}"
    );
    assert!(!body.contains("stale"), "{body}");
    port_refuses_soon(port).await;
    // The same refusal through the route carries its code.
    node.req("POST", &start_path, Some(json!({}))).await;
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/complete"),
            Some(json!({"code": "used"})),
        )
        .await;
    assert_eq!(status, 409, "{v}");
    assert_eq!(v["code"], json!("connector_refused"), "{v}");
    assert!(
        v["error"].as_str().unwrap_or("").contains("invalid_grant"),
        "{v}"
    );
    // A flow pending, then the account forgotten: nothing waits for the browser.
    node.req("POST", &start_path, Some(json!({}))).await;
    let (status, v) = node
        .req(
            "DELETE",
            &format!("/connectors/acme-oauth/accounts/{aid}"),
            None,
        )
        .await;
    assert_eq!(status, 200, "{v}");
    port_refuses_soon(port).await;
    node.shutdown().await;
}

/// A blank secret — or one the scheme does not use — refuses the whole
/// account: none is left behind, and an edit with one moves nothing.
#[tokio::test(flavor = "multi_thread")]
async fn a_blank_secret_leaves_no_account_behind_and_moves_no_edit() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let mut basic = bearer_definition(&host);
    basic["id"] = json!("basicy");
    basic["auth"] = json!({"scheme": "basic"});
    node.post("/connectors", basic).await;
    let (status, v) = node
        .req(
            "PUT",
            "/connectors/basicy/accounts",
            Some(json!({"label": "half", "secrets": {"username": "me", "password": "  "}})),
        )
        .await;
    assert_eq!(status, 400, "{v}");
    let rows = node.get("/connectors/basicy/accounts").await;
    assert_eq!(
        rows["accounts"],
        json!([]),
        "no account left behind: {rows}"
    );
    let row = node
        .put(
            "/connectors/basicy/accounts",
            json!({"label": "whole", "secrets": {"username": "me", "password": "pw"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let (status, v) = node
        .req(
            "PUT",
            "/connectors/basicy/accounts",
            Some(json!({"id": aid, "label": "renamed", "params": {}, "secrets": {"password": ""}})),
        )
        .await;
    assert_eq!(status, 400, "{v}");
    let rows = node.get("/connectors/basicy/accounts").await;
    assert_eq!(
        rows["accounts"][0]["label"],
        json!("whole"),
        "the edit moved nothing: {rows}"
    );
    node.shutdown().await;
}

/// The callback listener: a busy port is said with its number; a second
/// start on the same port keeps the listener; a start after the port moved
/// follows it; and a code whose exchange reaches no token endpoint lands on
/// a page that says the account is not connected.
#[tokio::test(flavor = "multi_thread")]
async fn the_callback_listener_follows_its_port_and_a_refused_exchange_lands_on_a_page() {
    let node = Node::start().await;
    let (host, _stub) = platform_stub().await;
    let mut unreachable = oauth_definition(&host);
    unreachable["auth"]["token_url"] = json!("http://127.0.0.1:1/token");
    unreachable["hosts"] = json!([host, "127.0.0.1:1"]);
    node.post("/connectors", unreachable).await;
    let row = node
        .put(
            "/connectors/acme-oauth/accounts",
            json!({"label": "me", "secrets": {"client_id": "stub-client", "client_secret": "stub-secret"}}),
        )
        .await;
    let aid = row["id"].as_str().unwrap().to_string();
    let start_path = format!("/connectors/acme-oauth/accounts/{aid}/oauth/start");

    // The port is taken: said, with the port.
    let taken = std::net::TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let busy = taken.local_addr().unwrap().port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": busy}}),
    )
    .await;
    let (status, v) = node.req("POST", &start_path, Some(json!({}))).await;
    assert_eq!(status, 409, "{v}");
    assert!(
        v["error"].as_str().unwrap().contains(&busy.to_string()),
        "{v}"
    );
    drop(taken);

    // Up on one port, asked again on the same, then moved to another.
    let first = free_port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": first}}),
    )
    .await;
    let (status, v) = node.req("POST", &start_path, Some(json!({}))).await;
    assert_eq!(status, 200, "{v}");
    let (status, v) = node.req("POST", &start_path, Some(json!({}))).await;
    assert_eq!(status, 200, "{v}");
    let second = free_port();
    node.put(
        "/settings/machine",
        json!({"values": {"connectors.oauth.port": second}}),
    )
    .await;
    let (status, started) = node.req("POST", &start_path, Some(json!({}))).await;
    assert_eq!(status, 200, "{started}");
    let url = started["url"].as_str().unwrap();
    let state = url
        .split("state=")
        .nth(1)
        .and_then(|rest| rest.split('&').next())
        .unwrap_or_else(|| panic!("a state in {url}"))
        .to_string();
    let (status, body) = tcp_get(
        second,
        &format!("/connectors/oauth/callback?code=stale&state={state}"),
    )
    .await
    .unwrap();
    assert_eq!(status, 502, "{body}");
    // The same through the route: a platform nobody reaches is a coded
    // refusal a client tells from the node's own failures.
    node.req("POST", &start_path, Some(json!({}))).await;
    let (status, v) = node
        .req(
            "POST",
            &format!("/connectors/acme-oauth/accounts/{aid}/oauth/complete"),
            Some(json!({"code": "stale"})),
        )
        .await;
    assert_eq!(status, 502, "{v}");
    assert_eq!(v["code"], json!("connector_unreachable"), "{v}");
    node.shutdown().await;
}
