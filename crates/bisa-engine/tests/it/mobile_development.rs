//! Mobile development (ide/19): the mobile tools answer through the engine
//! from the fake the test hands in — none configured is said as such; the
//! workspace's word on who may ask is checked before anything runs; a
//! platform that is off hides its devices; the toolchain is examined once
//! and again on *Check again* or a `mobile_development.*` write; a capture is stored
//! as an attachment and answered by path; the run line names the resolved
//! Flutter and the checkout; the designer reads a `Mobile:` line only when
//! the feature is on.

use crate::common::{
    catalog_with, design_off_config, drive_on, guided, intake_roundtrip, until, wait_for, workspace,
};
use bisa_core::settings::Scope as SettingScope;
use bisa_core::{AgentId, SkillId};
use bisa_engine::mobile_development::{
    facts_of_tree, DeviceState, MobileDevelopmentChange, MOBILE_DEVELOPMENT_SKILL, NOBODY_MAY,
    NOT_ASSIGNED, NO_TOOLS, OFF, PLATFORM_OFF,
};
use bisa_engine::{Engine, EngineConfig, EnginePayload};
use bisa_harness::mock::MockAdapter;
use bisa_harness::HarnessCatalog;
use bisa_mobile_development::fake::{emulator, png_fixture, simulator};
use bisa_mobile_development::{FakeMobileDevelopment, FlutterInfo, Toolchain};
use bisa_store::{CatalogKind, NewAgent};
use serde_json::json;
use std::sync::Arc;

fn fake() -> Arc<FakeMobileDevelopment> {
    Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(Toolchain {
                flutter: FlutterInfo {
                    installed: true,
                    path: Some("/opt/flutter/bin/flutter".into()),
                    version: Some("3.24.3".into()),
                    channel: Some("stable".into()),
                    dart: Some("3.5.3".into()),
                },
                ..Toolchain::default()
            })
            .with_devices(vec![
                simulator("AAAA-1", "iPhone 16", DeviceState::Shutdown),
                emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
            ])
            .with_screenshot(png_fixture(1170, 2532)),
    )
}

fn engine_with_mobile(dir: &tempfile::TempDir, tools: Arc<FakeMobileDevelopment>) -> Engine {
    let config = EngineConfig {
        mobile_development: Some(tools),
        ..design_off_config()
    };
    let engine = Engine::start(workspace(dir), catalog_with(vec![]), config).unwrap();
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    engine
}

fn scout(skills: Vec<SkillId>) -> NewAgent {
    NewAgent {
        name: "Scout".into(),
        photo: None,
        description: None,
        system_prompt: "You are Scout.".into(),
        harness: "chat-harness".into(),
        models: Default::default(),
        skills,
        mcps: vec![],
        tags: Default::default(),
        respond: Default::default(),
        decision_making: false,
    }
}

fn errors_of(reply: &serde_json::Value) -> Vec<String> {
    reply["errors"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|e| e.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default()
}

fn ask(agent: &str, request: serde_json::Value) -> serde_json::Value {
    json!({"op": "mobile_development", "agent": agent, "request": request})
}

#[tokio::test(flavor = "multi_thread")]
async fn no_tools_configured_is_said_as_such_and_off_is_said_first() {
    let dir = tempfile::tempdir().unwrap();
    let engine = Engine::start(workspace(&dir), catalog_with(vec![]), design_off_config()).unwrap();
    let socket = engine.socket_path().to_path_buf();
    // Off by default: the switch is read before the tools are looked for.
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(reply["ok"], json!(false));
    assert_eq!(errors_of(&reply), vec![OFF.to_string()]);
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(errors_of(&reply), vec![NO_TOOLS.to_string()]);
    let status = bisa_engine::mobile_development::status(engine.inner(), false).await;
    assert!(
        matches!(
            status,
            Err(bisa_engine::EngineError::MobileDevelopmentUnavailable(_))
        ),
        "{status:?}"
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn nobody_and_unassigned_are_refused_and_the_skill_is_the_assignment() {
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with_mobile(&dir, fake());
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    // Everyone, by default: an agent with no skill lists the devices.
    let plain = ws.add_agent(scout(vec![])).unwrap();
    let reply = intake_roundtrip(
        &socket,
        ask(plain.id.as_str(), json!({"action": "devices"})),
    )
    .await;
    assert_eq!(reply["ok"], json!(true), "{reply}");
    assert_eq!(reply["result"]["devices"].as_array().unwrap().len(), 2);
    // Nobody: the core agents too.
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "mobile_development.agents",
        json!("nobody"),
    )
    .unwrap();
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(errors_of(&reply), vec![NOBODY_MAY.to_string()]);
    // Assigned: an agent without the skill is told what to attach; with it,
    // and for a core agent, the list answers.
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "mobile_development.agents",
        json!("assigned"),
    )
    .unwrap();
    let reply = intake_roundtrip(
        &socket,
        ask(plain.id.as_str(), json!({"action": "devices"})),
    )
    .await;
    assert_eq!(errors_of(&reply), vec![NOT_ASSIGNED.to_string()]);
    ws.install(CatalogKind::Skill, MOBILE_DEVELOPMENT_SKILL)
        .unwrap();
    let skilled = ws
        .add_agent(scout(vec![SkillId::new(MOBILE_DEVELOPMENT_SKILL).unwrap()]))
        .unwrap();
    let reply = intake_roundtrip(
        &socket,
        ask(skilled.id.as_str(), json!({"action": "devices"})),
    )
    .await;
    assert_eq!(reply["ok"], json!(true), "{reply}");
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(
        reply["ok"],
        json!(true),
        "a core agent needs no skill: {reply}"
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn a_platform_that_is_off_hides_its_devices_and_refuses_booting_one() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    ws.set_setting(
        SettingScope::Machine,
        None,
        "mobile_development.platforms",
        json!("ios"),
    )
    .unwrap();
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    let devices = reply["result"]["devices"].as_array().unwrap().clone();
    assert_eq!(devices.len(), 1, "{reply}");
    assert_eq!(devices[0]["id"], json!("AAAA-1"));
    let reply = intake_roundtrip(
        &socket,
        ask(
            "general-agent",
            json!({"action": "boot", "device": "Pixel_8"}),
        ),
    )
    .await;
    assert_eq!(errors_of(&reply), vec![PLATFORM_OFF.to_string()]);
    assert!(
        !tools.calls().iter().any(|c| c.starts_with("boot")),
        "nothing was booted: {:?}",
        tools.calls()
    );
    // Booting a simulator answers it booted, and the bus says the devices changed.
    let mut bus = engine.events();
    let reply = intake_roundtrip(
        &socket,
        ask(
            "general-agent",
            json!({"action": "boot", "device": "AAAA-1"}),
        ),
    )
    .await;
    assert_eq!(
        reply["result"]["device"]["state"],
        json!("booted"),
        "{reply}"
    );
    wait_for(&mut bus, "devices changed", |e| {
        matches!(
            e.payload,
            EnginePayload::MobileDevelopmentChanged {
                what: MobileDevelopmentChange::Devices
            }
        )
    })
    .await;
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "boot"}))).await;
    assert!(errors_of(&reply)[0].contains("name a device"), "{reply}");
    let reply = intake_roundtrip(
        &socket,
        ask("general-agent", json!({"action": "boot", "device": "ZZZZ"})),
    )
    .await;
    assert!(errors_of(&reply)[0].contains("no device ZZZZ"), "{reply}");
}

#[tokio::test(flavor = "multi_thread")]
async fn the_toolchain_is_examined_once_until_check_again_or_a_mobile_setting_write() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let mut bus = engine.events();
    let first = bisa_engine::mobile_development::status(engine.inner(), false)
        .await
        .unwrap();
    assert!(first.enabled);
    assert_eq!(first.toolchain.flutter.version.as_deref(), Some("3.24.3"));
    assert!(first.checked_at > 0);
    wait_for(&mut bus, "toolchain examined", |e| {
        matches!(
            e.payload,
            EnginePayload::MobileDevelopmentChanged {
                what: MobileDevelopmentChange::Toolchain
            }
        )
    })
    .await;
    let probes =
        |tools: &FakeMobileDevelopment| tools.calls().iter().filter(|c| *c == "toolchain").count();
    assert_eq!(probes(&tools), 1);
    bisa_engine::mobile_development::status(engine.inner(), false)
        .await
        .unwrap();
    assert_eq!(probes(&tools), 1, "the last look answers within its TTL");
    bisa_engine::mobile_development::status(engine.inner(), true)
        .await
        .unwrap();
    assert_eq!(probes(&tools), 2, "check again examines");
    engine
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.flutter.path",
            json!("/elsewhere/flutter"),
        )
        .unwrap();
    let after = bisa_engine::mobile_development::status(engine.inner(), false)
        .await
        .unwrap();
    assert_eq!(
        probes(&tools),
        3,
        "a mobile_development.* write makes the look stale"
    );
    assert_eq!(
        after.hints.flutter_path.as_deref(),
        Some("/elsewhere/flutter")
    );
    // The op answers the same, through the socket, with `fresh`.
    let socket = engine.socket_path().to_path_buf();
    let reply = intake_roundtrip(
        &socket,
        ask("general-agent", json!({"action": "status", "fresh": true})),
    )
    .await;
    assert_eq!(
        reply["result"]["toolchain"]["flutter"]["channel"],
        json!("stable"),
        "{reply}"
    );
    assert_eq!(probes(&tools), 4);
}

#[tokio::test(flavor = "multi_thread")]
async fn a_screenshot_is_stored_as_an_attachment_and_answered_by_path() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let socket = engine.socket_path().to_path_buf();
    let shoot = || {
        ask(
            "general-agent",
            json!({"action": "screenshot", "device": "AAAA-1"}),
        )
    };
    // A device that is not up has nothing on its screen: refused in words.
    let refused = intake_roundtrip(&socket, shoot()).await;
    assert_eq!(refused["ok"], json!(false), "{refused}");
    assert!(
        refused.to_string().contains("nothing is on its screen"),
        "{refused}"
    );
    let booted = intake_roundtrip(
        &socket,
        ask(
            "general-agent",
            json!({"action": "boot", "device": "AAAA-1"}),
        ),
    )
    .await;
    assert_eq!(booted["ok"], json!(true), "{booted}");
    let reply = intake_roundtrip(&socket, shoot()).await;
    assert_eq!(reply["ok"], json!(true), "{reply}");
    let shot = &reply["result"];
    let path = std::path::PathBuf::from(shot["path"].as_str().unwrap());
    assert!(
        path.is_file(),
        "the named copy is on disk: {}",
        path.display()
    );
    assert!(
        path.file_name()
            .unwrap()
            .to_str()
            .unwrap()
            .starts_with("mobile-AAAA1-"),
        "{}",
        path.display()
    );
    assert_eq!(shot["width"], json!(1170));
    assert_eq!(shot["height"], json!(2532));
    let sha = shot["attachment"]["sha256"].as_str().unwrap();
    assert!(
        engine.workspace().attachment_path(sha).is_some(),
        "the blob is stored"
    );
    assert_eq!(std::fs::read(&path).unwrap(), png_fixture(1170, 2532));
    assert!(tools.calls().contains(&"screenshot AAAA-1 png".to_string()));
}

#[tokio::test(flavor = "multi_thread")]
async fn the_run_line_names_the_resolved_flutter_and_the_checkout() {
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with_mobile(&dir, fake());
    let ws = engine.workspace();
    let project = ws
        .create_project(bisa_store::NewProject::managed("shop").unwrap())
        .unwrap();
    let root = ws.project_root_path(&project);
    std::fs::create_dir_all(&root).unwrap();
    std::fs::write(
        root.join("pubspec.yaml"),
        "name: shop\ndependencies:\n  flutter:\n    sdk: flutter\n",
    )
    .unwrap();
    std::fs::create_dir_all(root.join("android")).unwrap();
    let wid = ws.primary_workstream(project.id).unwrap().id;
    let facts = bisa_engine::mobile_development::project_facts(engine.inner(), wid)
        .await
        .unwrap();
    assert!(facts.flutter && facts.android && !facts.ios);
    assert_eq!(facts, facts_of_tree(&root));
    // The session's framing names the platforms while the feature is on.
    let note = bisa_engine::framing::mobile_development_note(
        engine.inner(),
        Some(project.id),
        Some(&AgentId::general()),
        &[],
        true,
    );
    assert!(note.contains("Mobile"), "{note:?}");
    // The last examination's answer names flutter for the run line.
    bisa_engine::mobile_development::status(engine.inner(), false)
        .await
        .unwrap();
    let run = bisa_engine::mobile_development::run_command(engine.inner(), wid, "AAAA-1")
        .await
        .unwrap();
    assert_eq!(run.command, "/opt/flutter/bin/flutter run -d AAAA-1");
    assert_eq!(run.cwd, root.display().to_string());
    assert_eq!(run.device, "AAAA-1");
    assert!(
        bisa_engine::mobile_development::run_command(engine.inner(), wid, "  ")
            .await
            .is_err(),
        "a run names a device"
    );
    // Off: no line.
    ws.set_setting(
        SettingScope::Machine,
        None,
        "mobile_development.enabled",
        json!(false),
    )
    .unwrap();
    let refused = bisa_engine::mobile_development::run_command(engine.inner(), wid, "AAAA-1").await;
    assert!(
        matches!(refused, Err(bisa_engine::EngineError::Conflict(ref why)) if why.to_string() == OFF),
        "{refused:?}"
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn the_designer_reads_a_mobile_line_only_when_the_feature_is_on() {
    for on in [false, true] {
        let dir = tempfile::tempdir().unwrap();
        let ws = workspace(&dir);
        drive_on(&ws, &AgentId::workflow(), "mock-guided");
        let adapter = Arc::new(MockAdapter {
            id: "mock-guided".into(),
            ..Default::default()
        });
        let mut catalog = HarnessCatalog::new();
        catalog.register(Arc::clone(&adapter) as Arc<dyn bisa_harness::HarnessAdapter>);
        let config = EngineConfig {
            design_enabled: true,
            events_enabled: false,
            mobile_development: Some(fake()),
            ..Default::default()
        };
        let engine = Engine::start(ws, catalog, config).unwrap();
        if on {
            engine
                .workspace()
                .set_setting(
                    SettingScope::Machine,
                    None,
                    "mobile_development.enabled",
                    json!(true),
                )
                .unwrap();
            engine
                .workspace()
                .set_setting(
                    SettingScope::Machine,
                    None,
                    "mobile_development.platforms",
                    json!("android"),
                )
                .unwrap();
        }
        engine.submit_goal(guided("ship the shop app")).unwrap();
        let prompt = until("the prompt", || adapter.prompts().first().cloned()).await;
        let goal_block = prompt.split("GOAL\n").nth(1).expect("a GOAL block");
        if on {
            assert!(
                goal_block.contains("Mobile: on (Android only)"),
                "a fact beside the mode, never a probe: {goal_block}"
            );
        } else {
            assert!(!prompt.contains("Mobile:"), "{prompt}");
        }
    }
}

/// A device tool that answers more than a screen is answering something
/// else: the frame is refused with its size, and nothing that size is kept.
#[tokio::test(flavor = "multi_thread")]
async fn a_frame_over_the_bound_is_refused_and_never_kept() {
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(Toolchain {
                flutter: FlutterInfo {
                    installed: true,
                    path: Some("/opt/flutter/bin/flutter".into()),
                    version: Some("3.24.3".into()),
                    channel: Some("stable".into()),
                    dart: Some("3.5.3".into()),
                },
                ..Toolchain::default()
            })
            .with_devices(vec![simulator("AAAA-1", "iPhone 16", DeviceState::Booted)])
            .with_screenshot(vec![
                0u8;
                bisa_engine::mobile_development::MAX_FRAME_BYTES + 1
            ]),
    );
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let inner = engine.inner();
    let refused = bisa_engine::mobile_development::frame(
        inner,
        None,
        "AAAA-1",
        bisa_mobile_development::ImageFormat::Png,
    )
    .await
    .unwrap_err();
    assert!(refused.to_string().contains("the most is"), "{refused}");
    let shot = bisa_engine::mobile_development::screenshot(inner, None, "AAAA-1").await;
    assert!(
        shot.is_err(),
        "a screenshot is a frame kept: the same bound holds"
    );
    assert!(
        engine
            .workspace()
            .list_artifacts("general", 10)
            .unwrap()
            .is_empty(),
        "nothing that size is stored"
    );
    engine.shutdown().await;
}

/// The doors the machine's tools answer through, at their edges: a
/// shutdown lands and is read back; a simulator is refused when iOS is off
/// or the name is blank; an Android frame is PNG whatever was asked; the
/// run line reads Flutter off a standing examination and says when none is
/// installed; the Workflow Agent's line names the examination's Flutter;
/// the state says whether it was examined.
#[tokio::test(flavor = "multi_thread")]
async fn the_doors_at_their_edges_a_shutdown_a_refused_simulator_an_android_frame_and_the_lines() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let inner = engine.inner();
    use bisa_engine::mobile_development as md;
    assert!(
        format!("{:?}", inner.mobile_development).contains("examined: false"),
        "{:?}",
        inner.mobile_development
    );
    assert_eq!(
        md::brief_line(inner).as_deref(),
        Some("Mobile: on (iOS and Android) — mobile_development_status probes the toolchain; mobile_development_devices lists the devices."),
    );

    md::boot(inner, None, "AAAA-1").await.unwrap();
    let down = md::shutdown(inner, None, "AAAA-1").await.unwrap();
    assert_eq!(down.state, DeviceState::Shutdown);
    assert!(tools.calls().iter().any(|c| c == "shutdown AAAA-1"));

    // An emulator's image boots into the device `adb` lists: the answer
    // carries the id it runs as and the image that says which one it is —
    // not "no device Pixel_8".
    let up = md::boot(inner, None, "Pixel_8").await.unwrap();
    assert_eq!(
        (up.id.as_str(), up.state, up.image.as_deref()),
        ("emulator-5554", DeviceState::Running, Some("Pixel_8"))
    );
    let listed = md::devices(inner, None).await.unwrap().devices;
    assert!(
        listed.iter().all(|d| d.id != "Pixel_8"),
        "the image that runs is listed once, as the device: {listed:?}"
    );

    // An Android screen is PNG whatever was asked.
    let (bytes, format) = md::frame(
        inner,
        None,
        "emulator-5554",
        bisa_mobile_development::ImageFormat::Jpeg,
    )
    .await
    .unwrap();
    assert_eq!(format, bisa_mobile_development::ImageFormat::Png);
    assert_eq!(bytes, png_fixture(1170, 2532));
    assert!(tools
        .calls()
        .iter()
        .any(|c| c == "screenshot emulator-5554 png"));

    // Shut down, it is its image again.
    let down = md::shutdown(inner, None, "emulator-5554").await.unwrap();
    assert_eq!(
        (down.id.as_str(), down.state),
        ("Pixel_8", DeviceState::Shutdown)
    );

    // A simulator needs a name, and iOS on.
    let blank = md::create_simulator(inner, "  ", "iPhone-16", "iOS-18-2").await;
    assert!(
        matches!(blank, Err(bisa_engine::EngineError::Invalid(_))),
        "{blank:?}"
    );
    ws.set_setting(
        SettingScope::Machine,
        None,
        "mobile_development.platforms",
        json!("android"),
    )
    .unwrap();
    let off = md::create_simulator(inner, "Test", "iPhone-16", "iOS-18-2").await;
    assert!(
        matches!(off, Err(bisa_engine::EngineError::Conflict(ref why)) if why.to_string() == PLATFORM_OFF),
        "{off:?}"
    );
    assert_eq!(
        md::brief_line(inner).as_deref(),
        Some("Mobile: on (Android only) — mobile_development_status probes the toolchain; mobile_development_devices lists the devices."),
    );
    assert!(
        !tools
            .calls()
            .iter()
            .any(|c| c.starts_with("create_simulator")),
        "nothing was made: {:?}",
        tools.calls()
    );

    // The examination standing: the run line and the brief read Flutter off it.
    let project = ws
        .create_project(bisa_store::NewProject::managed("shop").unwrap())
        .unwrap();
    let root = ws.project_root_path(&project);
    std::fs::create_dir_all(&root).unwrap();
    let wid = ws.primary_workstream(project.id).unwrap().id;
    md::status(inner, true).await.unwrap();
    assert!(format!("{:?}", inner.mobile_development).contains("examined: true"));
    let run = md::run_command(inner, wid, "Pixel_8").await.unwrap();
    assert_eq!(run.command, "/opt/flutter/bin/flutter run -d Pixel_8");
    assert_eq!(
        md::brief_line(inner).as_deref(),
        Some("Mobile: Android only · Flutter 3.24.3 — mobile_development_devices lists the simulators, emulators and phones here."),
    );
    engine.shutdown().await;
}

/// Without Flutter on this machine the run line says so, and the brief
/// says Flutter is not installed — or names it bare when it is there with
/// no version.
#[tokio::test(flavor = "multi_thread")]
async fn without_flutter_the_run_line_is_refused_and_the_brief_says_so() {
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_toolchain(Toolchain {
        flutter: FlutterInfo {
            installed: false,
            ..FlutterInfo::default()
        },
        ..Toolchain::default()
    }));
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let inner = engine.inner();
    use bisa_engine::mobile_development as md;
    let project = ws
        .create_project(bisa_store::NewProject::managed("shop").unwrap())
        .unwrap();
    std::fs::create_dir_all(ws.project_root_path(&project)).unwrap();
    let wid = ws.primary_workstream(project.id).unwrap().id;
    let not_installed = |refused: &Result<
        md::MobileDevelopmentRunCommand,
        bisa_engine::EngineError,
    >| {
        matches!(refused, Err(bisa_engine::EngineError::MobileDevelopment(bisa_mobile_development::MobileDevelopmentError::NotInstalled(ref what))) if what == "flutter")
    };
    let refused = md::run_command(inner, wid, "AAAA-1").await;
    assert!(not_installed(&refused), "{refused:?}");
    md::status(inner, true).await.unwrap();
    // An examination that found no Flutter stands: the line is refused the
    // same, by the tools' own lookup.
    let refused = md::run_command(inner, wid, "AAAA-1").await;
    assert!(not_installed(&refused), "{refused:?}");
    assert_eq!(md::run_line(inner, "AAAA-1").await, None);
    assert_eq!(
        md::brief_line(inner).as_deref(),
        Some("Mobile: iOS and Android · Flutter not installed — mobile_development_devices lists the simulators, emulators and phones here."),
    );

    // Installed with no version word: named bare.
    let bare = Arc::new(FakeMobileDevelopment::new().with_toolchain(Toolchain {
        flutter: FlutterInfo {
            installed: true,
            path: Some("/opt/flutter/bin/flutter".into()),
            ..FlutterInfo::default()
        },
        ..Toolchain::default()
    }));
    let dir2 = tempfile::tempdir().unwrap();
    let engine2 = engine_with_mobile(&dir2, bare);
    md::status(engine2.inner(), true).await.unwrap();
    assert_eq!(
        md::brief_line(engine2.inner()).as_deref(),
        Some("Mobile: iOS and Android · Flutter — mobile_development_devices lists the simulators, emulators and phones here."),
    );
    engine2.shutdown().await;
    engine.shutdown().await;
}

// ---------------------------------------------------------------------------
// Who is held to what: the project's word, and a session of nobody
// ---------------------------------------------------------------------------

/// A work item on `goal`, as the store keeps one: placed in `project` or in
/// none, run by `agent` or by nobody.
fn work_item(
    ws: &bisa_store::Workspace,
    goal: bisa_core::GoalId,
    project: Option<bisa_core::ProjectId>,
    agent: Option<&str>,
) -> bisa_core::WorkItemId {
    let id =
        bisa_core::WorkItemId::from_ulid(ulid::Ulid::from_datetime(std::time::SystemTime::now()));
    ws.put_work_item(&bisa_core::workitem::WorkItemSpec {
        id,
        home: bisa_core::Home::Goal { goal },
        run: None,
        step: None,
        instructions: "do the work".into(),
        state: bisa_core::workitem::WorkItemState::Open,
        project,
        harness_candidates: vec!["mock".into()],
        model: None,
        effort: None,
        output_schema: None,
        budget: bisa_core::Budget::default(),
        assignees: vec![],
        tier_ceiling: bisa_core::ToolTier::Write,
        agent: agent.map(str::to_string),
        spawn_allowlist: vec![],
        depth_budget: 0,
        result_attempts: 0,
        interruptions: 0,
    })
    .unwrap();
    id
}

fn by_item(item: bisa_core::WorkItemId) -> serde_json::Value {
    json!({"op": "mobile_development", "work_item": item, "request": {"action": "devices"}})
}

/// A step placed in a project is held to that project's word: where the
/// project says *nobody* its session is refused before any tool is asked —
/// the workspace's *everyone* does not reach in — and a step placed
/// nowhere still hears the workspace.
#[tokio::test(flavor = "multi_thread")]
async fn a_step_placed_in_a_project_is_held_to_that_project_s_word() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    let goal = engine
        .submit_goal(bisa_engine::SubmitRequest {
            mode: bisa_core::GoalMode::Manual,
            ..guided("ship the shop app")
        })
        .unwrap();
    let project = ws
        .create_project(bisa_store::NewProject::managed("shop").unwrap())
        .unwrap();
    let placed = work_item(ws, goal.id, Some(project.id), Some("general-agent"));
    let elsewhere = work_item(ws, goal.id, None, Some("general-agent"));
    let reply = intake_roundtrip(&socket, by_item(placed)).await;
    assert_eq!(reply["ok"], json!(true), "everyone, by default: {reply}");

    ws.set_setting(
        SettingScope::Project,
        Some(project.id),
        "mobile_development.agents",
        json!("nobody"),
    )
    .unwrap();
    let asked = tools.calls().len();
    let reply = intake_roundtrip(&socket, by_item(placed)).await;
    assert_eq!(errors_of(&reply), vec![NOBODY_MAY.to_string()], "{reply}");
    assert_eq!(
        tools.calls().len(),
        asked,
        "refused before any tool is asked"
    );
    let reply = intake_roundtrip(&socket, by_item(elsewhere)).await;
    assert_eq!(
        reply["ok"],
        json!(true),
        "off the project the workspace's word stands: {reply}"
    );
    engine.shutdown().await;
}

/// A session no agent can be resolved for is nobody's assignment: under
/// *assigned* it is refused — it is never counted as the General Agent,
/// which is admitted as one of the platform's own — and under *everyone* it
/// asks like anyone.
#[tokio::test(flavor = "multi_thread")]
async fn a_session_of_no_agent_is_refused_under_assigned_and_never_counted_as_the_general_agent() {
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with_mobile(&dir, fake());
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    let goal = engine
        .submit_goal(bisa_engine::SubmitRequest {
            mode: bisa_core::GoalMode::Manual,
            ..guided("ship the shop app")
        })
        .unwrap();
    let nobody_s = work_item(ws, goal.id, None, None);
    let nameless = json!({"op": "mobile_development", "request": {"action": "devices"}});
    // Everyone, by default: a step with no agent lists the devices.
    for op in [by_item(nobody_s), nameless.clone()] {
        let reply = intake_roundtrip(&socket, op).await;
        assert_eq!(reply["ok"], json!(true), "{reply}");
    }
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "mobile_development.agents",
        json!("assigned"),
    )
    .unwrap();
    for op in [
        by_item(nobody_s),
        nameless,
        // A name that is no agent's id names nobody.
        ask("Not An Id", json!({"action": "devices"})),
    ] {
        let reply = intake_roundtrip(&socket, op).await;
        assert_eq!(errors_of(&reply), vec![NOT_ASSIGNED.to_string()], "{reply}");
    }
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(
        reply["ok"],
        json!(true),
        "the platform's own agent, named: {reply}"
    );
    engine.shutdown().await;
}

/// Under *assigned* the agent that judges a screen is admitted beside the
/// one that builds it: carrying the UI/UX Design skill is an assignment as
/// carrying the Flutter Development skill is — the designer reads the app on
/// the device, never from the code — and an agent with neither is told of
/// both.
#[tokio::test(flavor = "multi_thread")]
async fn under_assigned_the_design_skill_admits_an_agent_as_the_flutter_skill_does() {
    use bisa_engine::framing::mobile_development_note as note;
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with_mobile(&dir, fake());
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    ws.install(CatalogKind::Skill, bisa_core::design::DESIGN_SKILL)
        .unwrap();
    let design = SkillId::new(bisa_core::design::DESIGN_SKILL).unwrap();
    let designer = ws.add_agent(scout(vec![design.clone()])).unwrap();
    let plain = ws.add_agent(scout(vec![])).unwrap();
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "mobile_development.agents",
        json!("assigned"),
    )
    .unwrap();
    let reply = intake_roundtrip(
        &socket,
        ask(designer.id.as_str(), json!({"action": "devices"})),
    )
    .await;
    assert_eq!(
        reply["ok"],
        json!(true),
        "the designer is assigned: {reply}"
    );
    assert_eq!(reply["result"]["devices"].as_array().unwrap().len(), 2);
    let reply = intake_roundtrip(
        &socket,
        ask(plain.id.as_str(), json!({"action": "devices"})),
    )
    .await;
    assert_eq!(errors_of(&reply), vec![NOT_ASSIGNED.to_string()]);
    assert!(
        NOT_ASSIGNED.contains("Flutter Development") && NOT_ASSIGNED.contains("UI/UX Design"),
        "the refusal names both skills that assign: {NOT_ASSIGNED}"
    );
    // What the prompt says follows the same rule: the designer is told of
    // the tools, the agent with neither skill is not.
    let inner = engine.inner();
    assert!(!note(inner, None, Some(&designer.id), &[design], true).is_empty());
    assert_eq!(note(inner, None, Some(&plain.id), &[], true), "");
    engine.shutdown().await;
}

/// The sentence about the mobile tools is said only where they would
/// answer the session: the node has them, the switch is on, the workspace's
/// word admits the agent and the harness can call the platform's tools.
#[tokio::test(flavor = "multi_thread")]
async fn the_prompt_note_is_said_only_where_the_tools_would_answer() {
    use bisa_engine::framing::mobile_development_note as note;
    let dir = tempfile::tempdir().unwrap();
    let engine = engine_with_mobile(&dir, fake());
    let ws = engine.workspace();
    let inner = engine.inner();
    let general = AgentId::general();
    let plain = ws.add_agent(scout(vec![])).unwrap();
    ws.install(CatalogKind::Skill, MOBILE_DEVELOPMENT_SKILL)
        .unwrap();
    let skill = SkillId::new(MOBILE_DEVELOPMENT_SKILL).unwrap();
    let skilled = ws.add_agent(scout(vec![skill.clone()])).unwrap();

    let said = note(inner, None, Some(&plain.id), &[], true);
    assert!(said.contains("mobile_development_devices"), "{said:?}");
    assert_eq!(
        note(inner, None, Some(&plain.id), &[], false),
        "",
        "a harness that cannot call the platform's tools is not told of them"
    );
    assert!(!note(inner, None, None, &[], true).is_empty(), "everyone");

    let policy = |word: &str| {
        ws.set_setting(
            SettingScope::Workspace,
            None,
            "mobile_development.agents",
            json!(word),
        )
        .unwrap();
    };
    policy("assigned");
    assert_eq!(note(inner, None, Some(&plain.id), &[], true), "");
    assert_eq!(
        note(inner, None, None, &[], true),
        "",
        "nobody's assignment"
    );
    assert!(!note(inner, None, Some(&skilled.id), &[skill], true).is_empty());
    assert!(
        !note(inner, None, Some(&general), &[], true).is_empty(),
        "a core agent needs no skill"
    );
    policy("nobody");
    assert_eq!(note(inner, None, Some(&general), &[], true), "");
    assert_eq!(
        bisa_engine::mobile_development::brief_line(inner).as_deref(),
        Some("Mobile: on (iOS and Android) — the mobile tools do not answer agents here."),
        "the designer is told the fact, not of tools that refuse it"
    );
    // A project's word binds a session in it, and nowhere else.
    policy("everyone");
    let project = ws
        .create_project(bisa_store::NewProject::managed("shop").unwrap())
        .unwrap();
    ws.set_setting(
        SettingScope::Project,
        Some(project.id),
        "mobile_development.agents",
        json!("nobody"),
    )
    .unwrap();
    assert_eq!(note(inner, Some(project.id), Some(&general), &[], true), "");
    assert!(!note(inner, None, Some(&general), &[], true).is_empty());
    engine.shutdown().await;

    // A node started without the tools says nothing of them, switch on or not.
    let bare = tempfile::tempdir().unwrap();
    let engine =
        Engine::start(workspace(&bare), catalog_with(vec![]), design_off_config()).unwrap();
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    assert_eq!(note(engine.inner(), None, Some(&general), &[], true), "");
    assert_eq!(
        bisa_engine::mobile_development::brief_line(engine.inner()).as_deref(),
        Some("Mobile: on (iOS and Android) — the mobile tools do not answer agents here."),
    );
    engine.shutdown().await;
}

// ---------------------------------------------------------------------------
// The machine asked sparingly: one examination, one listing
// ---------------------------------------------------------------------------

fn whole() -> Toolchain {
    Toolchain {
        flutter: FlutterInfo {
            installed: true,
            path: Some("/opt/flutter/bin/flutter".into()),
            version: Some("3.24.3".into()),
            channel: Some("stable".into()),
            dart: Some("3.5.3".into()),
        },
        ..Toolchain::default()
    }
}

fn engine_budgeted(
    dir: &tempfile::TempDir,
    tools: Arc<FakeMobileDevelopment>,
    budgets: bisa_engine::mobile_development::Budgets,
) -> Engine {
    let config = EngineConfig {
        mobile_development: Some(tools),
        mobile_development_budgets: budgets,
        ..design_off_config()
    };
    let engine = Engine::start(workspace(dir), catalog_with(vec![]), config).unwrap();
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    engine
}

fn count(tools: &FakeMobileDevelopment, call: &str) -> usize {
    tools.calls().iter().filter(|c| *c == call).count()
}

/// However many screens and agents read at once, the machine is examined
/// once: a reader that arrives while an examination is under way waits on
/// that one — *Check again* pressed twice included.
#[tokio::test(flavor = "multi_thread")]
async fn readers_at_once_share_one_examination() {
    use bisa_engine::mobile_development as md;
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(whole())
            .slow("toolchain", std::time::Duration::from_millis(300)),
    );
    let engine = engine_budgeted(&dir, Arc::clone(&tools), md::Budgets::default());
    let inner = engine.inner();
    let (a, b, c) = tokio::join!(
        md::status(inner, false),
        md::status(inner, false),
        md::status(inner, false)
    );
    for read in [a, b, c] {
        assert_eq!(
            read.unwrap().toolchain.flutter.version.as_deref(),
            Some("3.24.3")
        );
    }
    assert_eq!(count(&tools, "toolchain"), 1);
    let (a, b) = tokio::join!(md::status(inner, true), md::status(inner, true));
    assert!(a.is_ok() && b.is_ok());
    assert_eq!(
        count(&tools, "toolchain"),
        2,
        "two presses of Check again are one examination"
    );
    engine.shutdown().await;
}

/// An examination that left a question unanswered — Flutter's doctor timed
/// out — does not stand for ten minutes: it answers the reads of the next
/// moment, and then the machine is asked again.
#[tokio::test(flavor = "multi_thread")]
async fn an_examination_that_left_a_question_unanswered_does_not_stand_for_long() {
    use bisa_engine::mobile_development as md;
    let unsure = || Toolchain {
        unanswered: vec!["flutter doctor".into()],
        ..whole()
    };
    // The node's own budgets: the next moment's read is answered by it.
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_toolchain(unsure()));
    let engine = engine_budgeted(&dir, Arc::clone(&tools), md::Budgets::default());
    let first = md::status(engine.inner(), false).await.unwrap();
    assert_eq!(first.toolchain.unanswered, vec!["flutter doctor"]);
    md::status(engine.inner(), false).await.unwrap();
    assert_eq!(count(&tools, "toolchain"), 1);
    engine.shutdown().await;

    // Past its short while, it is asked again — until it answers whole.
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_toolchain(unsure()));
    let engine = engine_budgeted(
        &dir,
        Arc::clone(&tools),
        md::Budgets {
            unanswered_ttl: std::time::Duration::ZERO,
            ..md::Budgets::default()
        },
    );
    let inner = engine.inner();
    md::status(inner, false).await.unwrap();
    md::status(inner, false).await.unwrap();
    assert_eq!(count(&tools, "toolchain"), 2, "asked again");
    assert!(
        md::brief_line(inner)
            .unwrap()
            .contains("probes the toolchain"),
        "an answer that no longer stands names no Flutter"
    );
    tools.set_toolchain(whole());
    let mended = md::status(inner, false).await.unwrap();
    assert!(mended.toolchain.is_whole());
    md::status(inner, false).await.unwrap();
    assert_eq!(count(&tools, "toolchain"), 3, "a whole answer stands");
    engine.shutdown().await;
}

/// A reader waits for an examination no longer than its budget: past it the
/// reader is told the machine is still being examined, the examination goes
/// on, and its answer stands for the next reader — nobody examines twice.
#[tokio::test(flavor = "multi_thread")]
async fn a_reader_waits_no_longer_than_the_budget_and_the_examination_goes_on() {
    use bisa_engine::mobile_development as md;
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(whole())
            .slow("toolchain", std::time::Duration::from_millis(1500)),
    );
    let engine = engine_budgeted(
        &dir,
        Arc::clone(&tools),
        md::Budgets {
            examination: std::time::Duration::from_millis(40),
            ..md::Budgets::default()
        },
    );
    let inner = engine.inner();
    let mut bus = engine.events();
    // Told before the examination could have answered: the reader was not
    // held for its length.
    let waited = md::status(inner, false).await;
    match waited {
        Err(bisa_engine::EngineError::MobileDevelopmentUnavailable(why)) => {
            assert!(why.to_string().contains("still being examined"), "{why}")
        }
        other => panic!("{other:?}"),
    }
    // A second reader joins the one under way, and is told the same.
    assert!(md::status(inner, false).await.is_err());
    wait_for(&mut bus, "the examination's answer", |e| {
        matches!(
            e.payload,
            EnginePayload::MobileDevelopmentChanged {
                what: MobileDevelopmentChange::Toolchain
            }
        )
    })
    .await;
    let read = md::status(inner, false).await.unwrap();
    assert_eq!(read.toolchain.flutter.version.as_deref(), Some("3.24.3"));
    assert_eq!(count(&tools, "toolchain"), 1, "examined once in all");
    engine.shutdown().await;
}

/// A `mobile_development.*` write is told to the desktop — the setup and
/// the devices are both to be read again — and an examination begun under
/// the settings before it is neither joined nor kept.
#[tokio::test(flavor = "multi_thread")]
async fn a_settings_write_is_announced_and_an_examination_begun_before_it_is_not_kept() {
    use bisa_engine::mobile_development as md;
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(whole())
            .slow("toolchain", std::time::Duration::from_millis(300)),
    );
    let engine = engine_budgeted(&dir, Arc::clone(&tools), md::Budgets::default());
    let inner = engine.inner();
    let early = {
        let inner = Arc::clone(inner);
        tokio::spawn(async move { md::status(&inner, false).await })
    };
    until("the first examination under way", || {
        (count(&tools, "toolchain") == 1).then_some(())
    })
    .await;
    let mut bus = engine.events();
    engine
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.flutter.path",
            json!("/elsewhere/flutter"),
        )
        .unwrap();
    for (what, wanted) in [
        (
            "the setup to be read again",
            MobileDevelopmentChange::Toolchain,
        ),
        (
            "the devices to be read again",
            MobileDevelopmentChange::Devices,
        ),
    ] {
        wait_for(&mut bus, what, |e| {
            matches!(&e.payload, EnginePayload::MobileDevelopmentChanged { what } if *what == wanted)
        })
        .await;
    }
    // A reader under the new settings begins its own.
    let late = md::status(inner, false).await.unwrap();
    assert_eq!(
        late.hints.flutter_path.as_deref(),
        Some("/elsewhere/flutter")
    );
    assert!(early.await.unwrap().is_ok(), "the early reader is answered");
    assert_eq!(count(&tools, "toolchain"), 2);
    md::status(inner, false).await.unwrap();
    assert_eq!(
        count(&tools, "toolchain"),
        2,
        "the examination under the new settings is the one that stands"
    );
    // A setting of something else changes nothing here.
    let before = count(&tools, "toolchain");
    engine
        .set_setting(SettingScope::Machine, None, "browser.enabled", json!(true))
        .unwrap();
    md::status(inner, false).await.unwrap();
    assert_eq!(count(&tools, "toolchain"), before);
    engine.shutdown().await;
}

/// A tool that falls over is a refusal in words, never a request left
/// hanging — and the next reader begins an examination of its own.
#[tokio::test(flavor = "multi_thread")]
async fn a_tool_that_falls_over_is_said_and_the_next_reader_begins_again() {
    use bisa_engine::mobile_development as md;
    use bisa_mobile_development::{
        Device, Hints, ImageFormat, MobileDevelopmentResult, MobileDevelopmentTools,
    };
    /// Tools that panic the first time they are examined — after a while,
    /// when told to take one — or asked to boot.
    #[derive(Debug)]
    struct Falls {
        fell: std::sync::atomic::AtomicBool,
        after: std::time::Duration,
        inner: FakeMobileDevelopment,
    }
    impl MobileDevelopmentTools for Falls {
        fn toolchain(&self, hints: &Hints) -> Toolchain {
            if !self.fell.swap(true, std::sync::atomic::Ordering::SeqCst) {
                std::thread::sleep(self.after);
                panic!("the examination fell over (a test's own panic)");
            }
            self.inner.toolchain(hints)
        }
        fn flutter_path(&self, hints: &Hints) -> Option<std::path::PathBuf> {
            self.inner.flutter_path(hints)
        }
        fn devices(&self, hints: &Hints) -> MobileDevelopmentResult<Vec<Device>> {
            self.inner.devices(hints)
        }
        fn boot(&self, _: &Hints, _: &Device) -> MobileDevelopmentResult<Device> {
            panic!("the boot fell over (a test's own panic)");
        }
        fn shutdown(&self, hints: &Hints, device: &Device) -> MobileDevelopmentResult<Device> {
            self.inner.shutdown(hints, device)
        }
        fn show(&self, hints: &Hints, device: &Device) -> MobileDevelopmentResult<()> {
            self.inner.show(hints, device)
        }
        fn create_simulator(
            &self,
            hints: &Hints,
            name: &str,
            devicetype: &str,
            runtime: &str,
        ) -> MobileDevelopmentResult<String> {
            self.inner
                .create_simulator(hints, name, devicetype, runtime)
        }
        fn screenshot(
            &self,
            hints: &Hints,
            device: &Device,
            format: ImageFormat,
        ) -> MobileDevelopmentResult<Vec<u8>> {
            self.inner.screenshot(hints, device, format)
        }
        fn set_look(
            &self,
            hints: &Hints,
            device: &Device,
            look: &bisa_mobile_development::Look,
        ) -> MobileDevelopmentResult<()> {
            self.inner.set_look(hints, device, look)
        }
    }
    let dir = tempfile::tempdir().unwrap();
    let config = EngineConfig {
        mobile_development: Some(Arc::new(Falls {
            fell: Default::default(),
            after: std::time::Duration::ZERO,
            inner: FakeMobileDevelopment::new()
                .with_toolchain(whole())
                .with_devices(vec![simulator(
                    "AAAA-1",
                    "iPhone 16",
                    DeviceState::Shutdown,
                )]),
        })),
        ..design_off_config()
    };
    let engine = Engine::start(workspace(&dir), catalog_with(vec![]), config).unwrap();
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    let inner = engine.inner();
    let fell = md::status(inner, false).await;
    assert!(
        matches!(fell, Err(bisa_engine::EngineError::Invalid(ref why)) if why.to_string() == "the examination of this machine's mobile tools ended before it answered — check again"),
        "{fell:?}"
    );
    let read = md::status(inner, false).await.unwrap();
    assert_eq!(read.toolchain.flutter.version.as_deref(), Some("3.24.3"));
    let fell = md::boot(inner, None, "AAAA-1").await;
    assert!(
        matches!(fell, Err(bisa_engine::EngineError::Invalid(_))),
        "{fell:?}"
    );
    engine.shutdown().await;

    // One that falls over after its reader stopped waiting is nobody's to
    // join: the next reader begins its own, and is answered.
    let dir = tempfile::tempdir().unwrap();
    let after = std::time::Duration::from_millis(900);
    let config = EngineConfig {
        mobile_development: Some(Arc::new(Falls {
            fell: Default::default(),
            after,
            inner: FakeMobileDevelopment::new().with_toolchain(whole()),
        })),
        mobile_development_budgets: md::Budgets {
            examination: std::time::Duration::from_millis(300),
            ..md::Budgets::default()
        },
        ..design_off_config()
    };
    let engine = Engine::start(workspace(&dir), catalog_with(vec![]), config).unwrap();
    engine
        .workspace()
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
    let inner = engine.inner();
    let waited = md::status(inner, false).await;
    assert!(
        matches!(
            waited,
            Err(bisa_engine::EngineError::MobileDevelopmentUnavailable(_))
        ),
        "{waited:?}"
    );
    tokio::time::sleep(after).await;
    let read = md::status(inner, false).await;
    assert!(
        read.as_ref()
            .is_ok_and(|s| s.toolchain.flutter.version.as_deref() == Some("3.24.3")),
        "an examination of its own, answered: {read:?}"
    );
    engine.shutdown().await;
}

/// A mirror's frames read the device from the listing of a moment ago: the
/// machine's list is read once for all of them, and again when a frame
/// failed, when the devices changed, or when the listing is older than a
/// moment. A capture is asked of the machine as it is now.
#[tokio::test(flavor = "multi_thread")]
async fn a_mirror_s_frames_share_one_listing() {
    use bisa_engine::mobile_development as md;
    use bisa_mobile_development::{Detail, ImageFormat, MobileDevelopmentError};
    let devices = || {
        FakeMobileDevelopment::new()
            .with_toolchain(whole())
            .with_devices(vec![
                simulator("AAAA-1", "iPhone 16", DeviceState::Booted),
                simulator("BBBB-2", "iPhone 16 Pro", DeviceState::Booted),
            ])
            .with_screenshot(png_fixture(1170, 2532))
    };
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(devices());
    let engine = engine_budgeted(
        &dir,
        Arc::clone(&tools),
        md::Budgets {
            listing_ttl: std::time::Duration::from_secs(600),
            ..md::Budgets::default()
        },
    );
    let inner = engine.inner();
    for _ in 0..5 {
        md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg)
            .await
            .unwrap();
    }
    assert_eq!(count(&tools, "listing"), 1, "{:?}", tools.calls());
    assert_eq!(count(&tools, "screenshot AAAA-1 jpeg"), 5);
    // Another device of the same listing costs no listing either.
    md::frame(inner, None, "BBBB-2", ImageFormat::Jpeg)
        .await
        .unwrap();
    assert_eq!(count(&tools, "listing"), 1);
    // A device the listing does not hold is asked of the machine.
    assert!(md::frame(inner, None, "ZZZZ", ImageFormat::Jpeg)
        .await
        .is_err());
    assert_eq!(count(&tools, "listing"), 2);
    // A frame that failed: the device may not be what the listing said.
    tools.fail(
        "screenshot",
        MobileDevelopmentError::Failed {
            what: "simctl io screenshot".into(),
            detail: Detail::Nothing,
        },
    );
    assert!(md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg)
        .await
        .is_err());
    tools.mend("screenshot");
    md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg)
        .await
        .unwrap();
    assert_eq!(count(&tools, "listing"), 3, "asked again after a failure");
    // The devices changed: the next frame asks.
    md::shutdown(inner, None, "BBBB-2").await.unwrap();
    let listed = count(&tools, "listing");
    md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg)
        .await
        .unwrap();
    md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg)
        .await
        .unwrap();
    assert_eq!(
        count(&tools, "listing"),
        listed,
        "the shutdown's own listing answers"
    );
    // A capture is never of a listing a moment old.
    md::screenshot(inner, None, "AAAA-1").await.unwrap();
    assert_eq!(count(&tools, "listing"), listed + 1);
    // A platform switched off between two frames is off for the next one.
    engine
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.platforms",
            json!("android"),
        )
        .unwrap();
    let off = md::frame(inner, None, "AAAA-1", ImageFormat::Jpeg).await;
    assert!(
        matches!(off, Err(bisa_engine::EngineError::Conflict(ref why)) if why.to_string() == PLATFORM_OFF),
        "{off:?}"
    );
    engine.shutdown().await;

    // A listing older than its moment answers nothing.
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(devices());
    let engine = engine_budgeted(
        &dir,
        Arc::clone(&tools),
        md::Budgets {
            listing_ttl: std::time::Duration::ZERO,
            ..md::Budgets::default()
        },
    );
    for _ in 0..3 {
        md::frame(engine.inner(), None, "AAAA-1", ImageFormat::Jpeg)
            .await
            .unwrap();
    }
    assert_eq!(count(&tools, "listing"), 3);
    engine.shutdown().await;
}

/// A machine that develops for one platform asks that platform's tools
/// alone, and a platform whose tool failed is said beside the other's
/// devices — never read as "no devices", and never as "no such device".
#[tokio::test(flavor = "multi_thread")]
async fn one_platform_is_asked_alone_and_a_platform_that_failed_is_said() {
    use bisa_engine::mobile_development as md;
    use bisa_mobile_development::{Detail, MobileDevelopmentError, Platform};
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let inner = engine.inner();
    let socket = engine.socket_path().to_path_buf();

    // `adb` fails: the simulators are answered, with what could not be asked.
    tools.fail(
        "listing android",
        MobileDevelopmentError::Failed {
            what: "adb devices -l".into(),
            detail: Detail::Said("daemon not running".into()),
        },
    );
    let listed = md::devices(inner, None).await.unwrap();
    assert_eq!(
        listed
            .devices
            .iter()
            .map(|d| d.id.as_str())
            .collect::<Vec<_>>(),
        vec!["AAAA-1"]
    );
    assert_eq!(listed.problems.len(), 1);
    assert_eq!(listed.problems[0].platform, Platform::Android);
    assert_eq!(
        listed.problems[0].error,
        "adb devices -l: daemon not running"
    );
    assert_eq!(
        listed.problems[0].text.id,
        "error-mobile-development-failed"
    );
    let reply = intake_roundtrip(&socket, ask("general-agent", json!({"action": "devices"}))).await;
    assert_eq!(
        reply["result"]["problems"][0]["platform"],
        json!("android"),
        "{reply}"
    );
    assert_eq!(reply["result"]["devices"][0]["id"], json!("AAAA-1"));
    // A device of the platform that could not be asked is that failure.
    let lost = md::boot(inner, None, "Pixel_8").await;
    assert!(
        matches!(
            lost,
            Err(bisa_engine::EngineError::MobileDevelopment(
                MobileDevelopmentError::Failed { .. }
            ))
        ),
        "{lost:?}"
    );
    // The other platform's device is found all the same.
    assert_eq!(
        md::boot(inner, None, "AAAA-1").await.unwrap().state,
        DeviceState::Booted
    );
    tools.mend("listing android");
    let listed = md::devices(inner, None).await.unwrap();
    assert!(listed.problems.is_empty());
    assert_eq!(
        serde_json::to_value(&listed).unwrap().get("problems"),
        None,
        "no problems is no field"
    );

    // iOS alone: `adb` is not started for a list.
    ws.set_setting(
        SettingScope::Machine,
        None,
        "mobile_development.platforms",
        json!("ios"),
    )
    .unwrap();
    let before = tools.calls().len();
    md::devices(inner, None).await.unwrap();
    assert_eq!(&tools.calls()[before..], ["listing ios"]);
    // Android alone, the same.
    ws.set_setting(
        SettingScope::Machine,
        None,
        "mobile_development.platforms",
        json!("android"),
    )
    .unwrap();
    let before = tools.calls().len();
    let listed = md::devices(inner, None).await.unwrap();
    assert_eq!(&tools.calls()[before..], ["listing android"]);
    assert!(listed
        .devices
        .iter()
        .all(|d| d.platform == Platform::Android));
    engine.shutdown().await;
}

/// A simulator's device type and runtime are held to the examination: an
/// identifier this machine does not list is refused as the caller's mistake
/// before `simctl` is asked; one it lists is made.
#[tokio::test(flavor = "multi_thread")]
async fn a_simulator_of_parts_this_machine_does_not_list_is_refused_before_simctl_is_asked() {
    use bisa_engine::mobile_development as md;
    use bisa_mobile_development::{DeviceType, IosRuntime};
    let (phone, ios) = (
        "com.apple.CoreSimulator.SimDeviceType.iPhone-16",
        "com.apple.CoreSimulator.SimRuntime.iOS-18-2",
    );
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_toolchain(Toolchain {
        ios_devicetypes: vec![DeviceType {
            identifier: phone.into(),
            name: "iPhone 16".into(),
        }],
        ios_runtimes: vec![IosRuntime {
            identifier: ios.into(),
            name: "iOS 18.2".into(),
            version: "18.2".into(),
            available: true,
        }],
        ..whole()
    }));
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let inner = engine.inner();
    let made = |tools: &FakeMobileDevelopment| {
        tools
            .calls()
            .iter()
            .filter(|c| c.starts_with("create_simulator"))
            .count()
    };
    for (devicetype, runtime, why) in [
        (
            "com.apple.CoreSimulator.SimDeviceType.iPhone-99",
            ios,
            "is not a device type this machine lists",
        ),
        (
            phone,
            "com.apple.CoreSimulator.SimRuntime.iOS-26-0",
            "is not a runtime this machine lists",
        ),
        ("  ", ios, "a simulator needs a device type"),
        (phone, "", "a simulator needs a runtime"),
    ] {
        let refused = md::create_simulator(inner, "Test", devicetype, runtime).await;
        match refused {
            Err(bisa_engine::EngineError::Invalid(said)) => {
                assert!(said.to_string().contains(why), "{said}")
            }
            other => panic!("{other:?}"),
        }
    }
    assert_eq!(made(&tools), 0, "simctl was never asked");
    let device = md::create_simulator(inner, " Test ", phone, ios)
        .await
        .unwrap();
    assert_eq!(
        (device.name.as_str(), device.state),
        ("Test", DeviceState::Shutdown)
    );
    assert_eq!(made(&tools), 1);
    // An examination that cannot be read holds nothing back: simctl is asked.
    tools.set_toolchain(Toolchain {
        unanswered: vec!["simctl list -j devicetypes".into()],
        ..whole()
    });
    md::status(inner, true).await.unwrap();
    md::create_simulator(
        inner,
        "Other",
        "com.apple.CoreSimulator.SimDeviceType.iPhone-99",
        ios,
    )
    .await
    .unwrap();
    assert_eq!(made(&tools), 2);
    engine.shutdown().await;

    // And so does one that cannot be read at all — still under way past the
    // reader's budget: the simulator is not held back by it.
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(whole())
            .slow("toolchain", std::time::Duration::from_millis(1500)),
    );
    let engine = engine_budgeted(
        &dir,
        Arc::clone(&tools),
        md::Budgets {
            examination: std::time::Duration::from_millis(30),
            ..md::Budgets::default()
        },
    );
    let device = md::create_simulator(engine.inner(), "Third", phone, ios)
        .await
        .unwrap();
    assert_eq!(device.name, "Third");
    assert_eq!(made(&tools), 1);
    engine.shutdown().await;
}

/// Booting through the op answers the line that runs the app on the device
/// — the Flutter found here, the id the device runs as — or none when no
/// Flutter is found.
#[tokio::test(flavor = "multi_thread")]
async fn a_boot_answers_the_run_line_of_the_device_it_became() {
    let dir = tempfile::tempdir().unwrap();
    let tools = fake();
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let socket = engine.socket_path().to_path_buf();
    let boot = |device: &str| ask("general-agent", json!({"action": "boot", "device": device}));
    let reply = intake_roundtrip(&socket, boot("Pixel_8")).await;
    assert_eq!(
        reply["result"]["device"]["id"],
        json!("emulator-5554"),
        "{reply}"
    );
    assert_eq!(
        reply["result"]["run"],
        json!("/opt/flutter/bin/flutter run -d emulator-5554"),
        "{reply}"
    );
    engine.shutdown().await;

    let dir = tempfile::tempdir().unwrap();
    let bare = Arc::new(FakeMobileDevelopment::new().with_devices(vec![simulator(
        "AAAA-1",
        "iPhone 16",
        DeviceState::Shutdown,
    )]));
    let engine = engine_with_mobile(&dir, bare);
    let socket = engine.socket_path().to_path_buf();
    let reply = intake_roundtrip(&socket, boot("AAAA-1")).await;
    assert_eq!(reply["result"]["device"]["state"], json!("booted"));
    assert_eq!(reply["result"]["run"], json!(null), "{reply}");
    // A capture names its device, as a boot does.
    let reply = intake_roundtrip(
        &socket,
        ask("general-agent", json!({"action": "screenshot"})),
    )
    .await;
    assert!(errors_of(&reply)[0].contains("name a device"), "{reply}");
    engine.shutdown().await;
}

/// A step's first prompt carries the note where the tools would answer its
/// session, and not where they would refuse it: a step nobody is assigned
/// to under *assigned*, any step under *nobody*, a harness that cannot call
/// the platform's tools.
#[tokio::test(flavor = "multi_thread")]
async fn a_step_s_first_prompt_carries_the_note_only_where_the_tools_would_answer() {
    async fn prompt_of(policy: &str, caps: Option<bisa_core::HarnessCaps>) -> String {
        let dir = tempfile::tempdir().unwrap();
        let mut mock = crate::common::yielding("mock", json!({"ok": true}));
        if let Some(caps) = caps {
            mock.caps = caps;
        }
        let adapter = Arc::new(mock);
        let mut catalog = HarnessCatalog::new();
        catalog.register(Arc::clone(&adapter) as Arc<dyn bisa_harness::HarnessAdapter>);
        let config = EngineConfig {
            mobile_development: Some(fake()),
            ..design_off_config()
        };
        let engine = Engine::start(workspace(&dir), catalog, config).unwrap();
        for (scope, key, value) in [
            (
                SettingScope::Machine,
                "mobile_development.enabled",
                json!(true),
            ),
            (
                SettingScope::Workspace,
                "mobile_development.agents",
                json!(policy),
            ),
        ] {
            engine
                .workspace()
                .set_setting(scope, None, key, value)
                .unwrap();
        }
        let (_, run) = crate::common::workspace_run(
            &engine,
            crate::common::new_workflow(
                "build-it",
                vec![crate::common::agent_step("build", "mock")],
            ),
        );
        crate::common::run_finished(&engine, run.id).await;
        let prompt = adapter
            .prompts()
            .first()
            .cloned()
            .expect("the step's first prompt");
        engine.shutdown().await;
        prompt
    }
    let told = prompt_of("everyone", None).await;
    assert!(
        told.contains("Mobile apps: this machine develops Flutter apps"),
        "{told}"
    );
    assert!(told.contains("Platforms here: iOS and Android."), "{told}");
    for (policy, caps, why) in [
        ("assigned", None, "a step nobody is assigned to"),
        ("nobody", None, "nobody may"),
        (
            "everyone",
            Some(bisa_core::HarnessCaps::STEER | bisa_core::HarnessCaps::FOLLOW_UP),
            "a harness with no platform tools",
        ),
    ] {
        let prompt = prompt_of(policy, caps).await;
        assert!(!prompt.contains("Mobile apps:"), "{why}: {prompt}");
    }
}

fn devices_were_announced(
    bus: &mut tokio::sync::broadcast::Receiver<bisa_engine::EngineEvent>,
) -> bool {
    let mut announced = false;
    while let Ok(e) = bus.try_recv() {
        announced |= matches!(
            e.payload,
            EnginePayload::MobileDevelopmentChanged {
                what: MobileDevelopmentChange::Devices
            }
        );
    }
    announced
}

/// A simulator or an emulator that is up is given a look — light or dark,
/// its text size, or both; a part left out is left alone. The devices are
/// announced when a tool was asked, a failure included, and not when
/// nothing was: a look that names no part, a device that is down, a phone,
/// a device nobody lists, a platform that is off.
#[tokio::test(flavor = "multi_thread")]
async fn a_look_is_set_on_a_device_that_is_up_and_what_cannot_be_is_said() {
    use bisa_engine::mobile_development::{self as md, Look, Scheme, TextSize};
    use bisa_engine::EngineError;
    use bisa_mobile_development::fake::phone;
    use bisa_mobile_development::{Detail, MobileDevelopmentError};
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_devices(vec![
        simulator("AAAA-1", "iPhone 16", DeviceState::Booted),
        emulator("emulator-5554", "Pixel 8", DeviceState::Running),
        emulator("Pixel_7", "Pixel 7", DeviceState::Shutdown),
        phone("R58M", "SM G991B", DeviceState::Running),
    ]));
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let inner = engine.inner();
    let dark_and_largest = Look {
        scheme: Some(Scheme::Dark),
        text_size: Some(TextSize::Largest),
    };
    let mut bus = engine.events();
    let set = md::set_look(inner, None, "AAAA-1", dark_and_largest)
        .await
        .unwrap();
    assert_eq!(
        (set.device.id.as_str(), set.look),
        ("AAAA-1", dark_and_largest)
    );
    assert_eq!(tools.look_of("AAAA-1"), dark_and_largest);
    assert!(
        devices_were_announced(&mut bus),
        "what the screen shows changed"
    );
    assert_eq!(
        json!(set),
        json!({
            "device": {"id": "AAAA-1", "name": "iPhone 16", "platform": "ios", "kind": "simulator", "state": "booted", "os": "iOS 18.2"},
            "look": {"scheme": "dark", "text_size": "largest"}
        }),
        "the wire's words"
    );
    // One part asked is one part set: the emulator's text is left alone.
    let light = Look {
        scheme: Some(Scheme::Light),
        text_size: None,
    };
    let set = md::set_look(inner, None, "emulator-5554", light)
        .await
        .unwrap();
    assert_eq!(json!(set.look), json!({"scheme": "light"}));
    assert_eq!(tools.look_of("emulator-5554"), light);
    assert!(devices_were_announced(&mut bus));

    // What cannot be: said, and nothing announced — no tool was asked.
    let nothing = md::set_look(inner, None, "AAAA-1", Look::default()).await;
    assert!(
        matches!(nothing, Err(EngineError::Invalid(ref why)) if why.to_string() == "say what to set: `scheme` (light or dark), `text_size` (default, larger or largest), or both"),
        "{nothing:?}"
    );
    for (id, why) in [
        (
            "Pixel_7",
            "Pixel 7 is shut down: its look is set once it is up",
        ),
        (
            "R58M",
            "SM G991B is a device: its look is not set from here",
        ),
        ("ZZZZ", "no device ZZZZ"),
    ] {
        let refused = md::set_look(inner, None, id, light).await;
        assert!(
            matches!(refused, Err(EngineError::MobileDevelopment(ref e)) if e.to_string() == why),
            "{id}: {refused:?}"
        );
    }
    engine
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.platforms",
            json!("ios"),
        )
        .unwrap();
    // The write itself announces; what follows is the refusal's alone.
    wait_for(&mut bus, "the write to be announced", |e| {
        matches!(
            e.payload,
            EnginePayload::MobileDevelopmentChanged {
                what: MobileDevelopmentChange::Devices
            }
        )
    })
    .await;
    let off = md::set_look(inner, None, "emulator-5554", light).await;
    assert!(
        matches!(off, Err(EngineError::Conflict(ref why)) if why.to_string() == PLATFORM_OFF),
        "{off:?}"
    );
    assert!(
        !devices_were_announced(&mut bus),
        "nothing was asked of a tool"
    );
    assert_eq!(
        tools
            .calls()
            .iter()
            .filter(|c| c.starts_with("set_look"))
            .collect::<Vec<_>>(),
        [
            "set_look AAAA-1 scheme=dark text_size=largest",
            "set_look emulator-5554 scheme=light",
            "set_look Pixel_7 scheme=light",
            "set_look R58M scheme=light"
        ]
    );

    // A tool that failed may have set a part before it did: announced.
    tools.fail(
        "set_look",
        MobileDevelopmentError::Failed {
            what: "simctl ui AAAA-1 content_size large".into(),
            detail: Detail::Said("Invalid content size category".into()),
        },
    );
    let failed = md::set_look(inner, None, "AAAA-1", dark_and_largest).await;
    assert!(
        matches!(
            failed,
            Err(EngineError::MobileDevelopment(
                MobileDevelopmentError::Failed { .. }
            ))
        ),
        "{failed:?}"
    );
    assert!(devices_were_announced(&mut bus));
    // A tool that is not there was not asked.
    tools.fail(
        "set_look",
        MobileDevelopmentError::NotInstalled("xcrun".into()),
    );
    assert!(md::set_look(inner, None, "AAAA-1", light).await.is_err());
    assert!(!devices_were_announced(&mut bus));
    engine.shutdown().await;
}

/// An agent sets a look by the wire's words: `scheme`, `text_size`, or
/// both, on a device it names. A word that is none of them is said back, a
/// request that names no part is told what it may set — both before any
/// device is listed — and the workspace's word on who may ask holds as it
/// does for every mobile tool.
#[tokio::test(flavor = "multi_thread")]
async fn an_agent_sets_a_device_s_look_by_the_wire_s_words() {
    use bisa_engine::mobile_development::{Look, Scheme, TextSize};
    let dir = tempfile::tempdir().unwrap();
    let tools = Arc::new(FakeMobileDevelopment::new().with_devices(vec![
        simulator("AAAA-1", "iPhone 16", DeviceState::Booted),
        emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
    ]));
    let engine = engine_with_mobile(&dir, Arc::clone(&tools));
    let ws = engine.workspace();
    let socket = engine.socket_path().to_path_buf();
    let appearance = |request: serde_json::Value| ask("general-agent", request);
    let reply = intake_roundtrip(
        &socket,
        appearance(json!({"action": "appearance", "device": "AAAA-1", "scheme": "dark", "text_size": "largest"})),
    )
    .await;
    assert_eq!(reply["ok"], json!(true), "{reply}");
    assert_eq!(reply["result"]["device"]["id"], json!("AAAA-1"));
    assert_eq!(
        reply["result"]["look"],
        json!({"scheme": "dark", "text_size": "largest"})
    );
    // A blank word is a part left out.
    let reply = intake_roundtrip(
        &socket,
        appearance(json!({"action": "appearance", "device": " AAAA-1 ", "scheme": " ", "text_size": "default"})),
    )
    .await;
    assert_eq!(
        reply["result"]["look"],
        json!({"text_size": "default"}),
        "{reply}"
    );
    assert_eq!(
        tools.look_of("AAAA-1"),
        Look {
            scheme: Some(Scheme::Dark),
            text_size: Some(TextSize::Default)
        }
    );
    let listed = count(&tools, "listing");
    for (request, why) in [
        (
            json!({"action": "appearance", "device": "AAAA-1", "scheme": "sepia"}),
            "scheme is light or dark, not \"sepia\"",
        ),
        (
            json!({"action": "appearance", "device": "AAAA-1", "text_size": "huge"}),
            "text_size is default, larger or largest, not \"huge\"",
        ),
        (
            json!({"action": "appearance", "device": "AAAA-1"}),
            "say what to set: scheme (light or dark), text_size (default, larger or largest), or both",
        ),
        (
            json!({"action": "appearance", "scheme": "dark"}),
            "name a device — mobile_development_devices lists them",
        ),
    ] {
        let reply = intake_roundtrip(&socket, appearance(request)).await;
        assert_eq!(reply["ok"], json!(false), "{reply}");
        assert_eq!(errors_of(&reply), vec![why.to_string()]);
    }
    assert_eq!(
        count(&tools, "listing"),
        listed,
        "no device was listed for them"
    );
    // The tools' own refusal reaches the agent in words.
    let reply = intake_roundtrip(
        &socket,
        appearance(json!({"action": "appearance", "device": "Pixel_8", "scheme": "dark"})),
    )
    .await;
    assert_eq!(
        errors_of(&reply),
        vec!["Pixel 8 is shut down: its look is set once it is up".to_string()]
    );
    // Who may ask: the same word as every mobile tool.
    ws.set_setting(
        SettingScope::Workspace,
        None,
        "mobile_development.agents",
        json!("assigned"),
    )
    .unwrap();
    let plain = ws.add_agent(scout(vec![])).unwrap();
    let reply = intake_roundtrip(
        &socket,
        ask(
            plain.id.as_str(),
            json!({"action": "appearance", "device": "AAAA-1", "scheme": "light"}),
        ),
    )
    .await;
    assert_eq!(errors_of(&reply), vec![NOT_ASSIGNED.to_string()]);
    assert_eq!(
        tools.look_of("AAAA-1").scheme,
        Some(Scheme::Dark),
        "nothing was set"
    );
    engine.shutdown().await;
}
