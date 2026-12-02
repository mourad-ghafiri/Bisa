//! Mobile development over HTTP (ide/19): every mobile route is 503 on a
//! node started without the tools; the switch refuses the person's routes
//! with 409 until it is on; the status, the devices, a boot and a capture
//! read the fake the test hands in; a frame is bytes that are never cached;
//! a Flutter checkout is recognised; the run line names the resolved
//! Flutter in the checkout.

use crate::node::Node;
use bisa_core::settings::Scope as SettingScope;
use bisa_engine::EngineConfig;
use bisa_mobile_development::fake::{emulator, png_fixture, simulator};
use bisa_mobile_development::{
    Detail, DeviceState, DeviceType, FakeMobileDevelopment, FlutterInfo, IosRuntime,
    MobileDevelopmentError, Toolchain,
};
use http_body_util::{BodyExt as _, Full};
use hyper::body::Bytes;
use hyper::Request;
use hyper_util::rt::TokioIo;
use serde_json::json;
use std::sync::Arc;
use tokio::net::UnixStream;

const TOKEN: &str = "test-token-0123456789abcdef";

const IPHONE: &str = "com.apple.CoreSimulator.SimDeviceType.iPhone-16";
const IOS: &str = "com.apple.CoreSimulator.SimRuntime.iOS-18-2";

/// A machine with Flutter, one device type and one runtime to make a
/// simulator of.
fn toolchain() -> Toolchain {
    Toolchain {
        flutter: FlutterInfo {
            installed: true,
            path: Some("/opt/flutter/bin/flutter".into()),
            version: Some("3.24.3".into()),
            channel: Some("stable".into()),
            dart: Some("3.5.3".into()),
        },
        ios_devicetypes: vec![DeviceType {
            identifier: IPHONE.into(),
            name: "iPhone 16".into(),
        }],
        ios_runtimes: vec![IosRuntime {
            identifier: IOS.into(),
            name: "iOS 18.2".into(),
            version: "18.2".into(),
            available: true,
        }],
        ..Toolchain::default()
    }
}

fn fake() -> Arc<FakeMobileDevelopment> {
    Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(toolchain())
            .with_devices(vec![
                simulator("AAAA-1", "iPhone 16", DeviceState::Shutdown),
                emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
            ])
            .with_screenshot(png_fixture(1170, 2532)),
    )
}

async fn node_with(tools: Option<Arc<FakeMobileDevelopment>>) -> Node {
    node_budgeted(tools, Default::default()).await
}

async fn node_budgeted(
    tools: Option<Arc<FakeMobileDevelopment>>,
    budgets: bisa_engine::mobile_development::Budgets,
) -> Node {
    Node::start_in(
        tempfile::tempdir().expect("tempdir"),
        EngineConfig {
            design_enabled: false,
            mobile_development: tools
                .map(|t| t as Arc<dyn bisa_mobile_development::MobileDevelopmentTools>),
            mobile_development_budgets: budgets,
            ..Default::default()
        },
    )
    .await
}

fn switch_on(node: &Node) {
    node.ws
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.enabled",
            json!(true),
        )
        .unwrap();
}

/// [`get_bytes`], for another module's test.
pub(crate) async fn get_bytes_at(
    socket: &std::path::Path,
    path: &str,
) -> (u16, Option<String>, Option<String>, Vec<u8>) {
    get_bytes(socket, path).await
}

/// One GET answering the status, the content type, the cache header and
/// the bytes — for the routes that answer an image.
async fn get_bytes(
    socket: &std::path::Path,
    path: &str,
) -> (u16, Option<String>, Option<String>, Vec<u8>) {
    let stream = UnixStream::connect(socket).await.expect("connect");
    let (mut sender, conn) = hyper::client::conn::http1::handshake(TokioIo::new(stream))
        .await
        .expect("handshake");
    tokio::spawn(conn);
    let request = Request::builder()
        .method("GET")
        .uri(path)
        .header(hyper::header::HOST, "localhost")
        .header(hyper::header::AUTHORIZATION, format!("Bearer {TOKEN}"))
        .body(Full::new(Bytes::new()))
        .unwrap();
    let resp = sender.send_request(request).await.expect("request");
    let status = resp.status().as_u16();
    let header = |name: hyper::header::HeaderName| {
        resp.headers()
            .get(name)
            .and_then(|v| v.to_str().ok())
            .map(str::to_string)
    };
    let content_type = header(hyper::header::CONTENT_TYPE);
    let cache = header(hyper::header::CACHE_CONTROL);
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    (status, content_type, cache, bytes.to_vec())
}

#[tokio::test(flavor = "multi_thread")]
async fn every_mobile_route_is_503_without_the_tools_and_409_while_off() {
    let node = node_with(None).await;
    let (code, v) = node.req("GET", "/mobile-development/status", None).await;
    assert_eq!(code, 503, "{v}");
    assert!(
        v["error"].as_str().unwrap().contains("not available"),
        "{v}"
    );
    // The switch is read before the tools: off says off.
    let (code, v) = node.req("GET", "/mobile-development/devices", None).await;
    assert_eq!(code, 409, "{v}");
    assert!(v["error"].as_str().unwrap().contains("turned off"), "{v}");
    switch_on(&node);
    for (method, path) in [
        ("GET", "/mobile-development/devices"),
        ("POST", "/mobile-development/devices/AAAA-1/boot"),
        ("POST", "/mobile-development/devices/AAAA-1/screenshot"),
    ] {
        let (code, v) = node.req(method, path, Some(json!({}))).await;
        assert_eq!(code, 503, "{method} {path}: {v}");
    }
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/AAAA-1/look",
            Some(json!({"scheme": "dark"})),
        )
        .await;
    assert_eq!(code, 503, "{v}");
}

/// A device's look over HTTP: a simulator or an emulator that is up is
/// given the parts the body names and answered with them; a body that
/// names no part, a word that is none of them, a field nobody knows, a
/// phone and a device that is down are the caller's (400); a device nobody
/// lists is a 404; the switch is read first (409); a tool's own failure
/// keeps its status.
#[tokio::test(flavor = "multi_thread")]
async fn a_device_s_look_is_set_over_http_and_what_cannot_be_is_the_caller_s() {
    use bisa_mobile_development::{Look, Scheme, TextSize};
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(toolchain())
            .with_devices(vec![
                simulator("AAAA-1", "iPhone 16", DeviceState::Booted),
                emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
                bisa_mobile_development::fake::phone("R58M", "Galaxy S23", DeviceState::Running),
            ]),
    );
    let node = node_with(Some(Arc::clone(&tools))).await;
    let look = "/mobile-development/devices/AAAA-1/look";
    // Off: said before the body is read for what it asks.
    let (code, v) = node.req("POST", look, Some(json!({}))).await;
    assert_eq!(code, 409, "{v}");
    switch_on(&node);

    let (code, v) = node
        .req(
            "POST",
            look,
            Some(json!({"scheme": "dark", "text_size": "largest"})),
        )
        .await;
    assert_eq!(code, 200, "{v}");
    assert_eq!(v["device"]["id"], json!("AAAA-1"));
    assert_eq!(v["look"], json!({"scheme": "dark", "text_size": "largest"}));
    // One part named is one part set, and one part answered.
    let (code, v) = node
        .req("POST", look, Some(json!({"text_size": "default"})))
        .await;
    assert_eq!(code, 200, "{v}");
    assert_eq!(v["look"], json!({"text_size": "default"}));
    assert_eq!(
        tools.look_of("AAAA-1"),
        Look {
            scheme: Some(Scheme::Dark),
            text_size: Some(TextSize::Default)
        }
    );

    let (code, v) = node.req("POST", look, Some(json!({}))).await;
    assert_eq!(code, 400, "{v}");
    assert_eq!(
        v["text"]["id"],
        json!("error-engine-invalid-look-needs-a-part"),
        "{v}"
    );
    for body in [
        json!({"scheme": "sepia"}),
        json!({"text_size": "huge"}),
        json!({"scheme": "dark", "contrast": "high"}),
    ] {
        let (code, v) = node.req("POST", look, Some(body.clone())).await;
        assert_eq!(code, 400, "{body}: {v}");
    }
    for (id, code, message, said) in [
        (
            "Pixel_8",
            400,
            "error-mobile-development-refused-no-look-yet",
            "Pixel 8 is shut down: its look is set once it is up",
        ),
        (
            "R58M",
            400,
            "error-mobile-development-refused-look-not-set-here",
            "Galaxy S23 is a device: its look is not set from here",
        ),
        (
            "ZZZZ",
            404,
            "error-mobile-development-no-such-device",
            "no device ZZZZ",
        ),
    ] {
        let (status, v) = node
            .req(
                "POST",
                &format!("/mobile-development/devices/{id}/look"),
                Some(json!({"scheme": "light"})),
            )
            .await;
        assert_eq!(status, code, "{id}: {v}");
        assert_eq!(v["text"]["id"], json!(message), "{v}");
        assert_eq!(v["error"], json!(said));
    }
    assert_eq!(
        tools.look_of("AAAA-1").scheme,
        Some(Scheme::Dark),
        "none of the refusals set a thing"
    );

    // A tool's own failure keeps its status.
    for (error, code) in [
        (
            MobileDevelopmentError::Timeout {
                what: "simctl ui AAAA-1 appearance light".into(),
                secs: 15,
            },
            504,
        ),
        (
            MobileDevelopmentError::Failed {
                what: "simctl ui AAAA-1 appearance light".into(),
                detail: Detail::Said("Invalid device".into()),
            },
            502,
        ),
        (MobileDevelopmentError::NotInstalled("xcrun".into()), 503),
    ] {
        tools.fail("set_look", error);
        let (status, v) = node
            .req("POST", look, Some(json!({"scheme": "light"})))
            .await;
        assert_eq!(status, code, "{v}");
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn the_status_the_devices_a_boot_and_a_capture_read_the_machine() {
    let tools = fake();
    let node = node_with(Some(Arc::clone(&tools))).await;
    // The status is read before the switch is on: what to install comes first.
    let status = node.get("/mobile-development/status").await;
    assert_eq!(status["enabled"], json!(false));
    assert_eq!(status["platforms"], json!("both"));
    assert_eq!(status["toolchain"]["flutter"]["version"], json!("3.24.3"));
    assert!(status["checked_at"].as_u64().unwrap() > 0);
    let again = node
        .post("/mobile-development/status/check", json!({}))
        .await;
    assert!(again["checked_at"].as_u64().unwrap() >= status["checked_at"].as_u64().unwrap());
    assert_eq!(
        tools.calls().iter().filter(|c| *c == "toolchain").count(),
        2,
        "once at first read, once on check again"
    );
    switch_on(&node);
    let listed = node.get("/mobile-development/devices").await;
    let devices = listed["devices"].as_array().unwrap();
    assert_eq!(devices.len(), 2, "{listed}");
    assert_eq!(
        devices.iter().map(|d| &d["id"]).collect::<Vec<_>>(),
        [&json!("Pixel_8"), &json!("AAAA-1")],
        "a picker's order: by platform when nothing is up"
    );
    assert_eq!(devices[1]["state"], json!("shutdown"));
    assert_eq!(devices[0]["image"], json!("Pixel_8"));
    assert!(devices[1].get("image").is_none(), "a simulator has none");
    let booted = node
        .post("/mobile-development/devices/AAAA-1/boot", json!({}))
        .await;
    assert_eq!(booted["state"], json!("booted"), "{booted}");
    let down = node
        .post("/mobile-development/devices/AAAA-1/shutdown", json!({}))
        .await;
    assert_eq!(down["state"], json!("shutdown"), "{down}");
    let booted = node
        .post("/mobile-development/devices/AAAA-1/boot", json!({}))
        .await;
    assert_eq!(booted["state"], json!("booted"), "{booted}");
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/ZZZZ/boot",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 404, "{v}");
    // An emulator's image answers as the device it became, under the id it
    // runs as; shut down by that id, it answers as its image again.
    let up = node
        .post("/mobile-development/devices/Pixel_8/boot", json!({}))
        .await;
    assert_eq!(
        (&up["id"], &up["state"], &up["image"]),
        (
            &json!("emulator-5554"),
            &json!("running"),
            &json!("Pixel_8")
        ),
        "{up}"
    );
    let down = node
        .post(
            "/mobile-development/devices/emulator-5554/shutdown",
            json!({}),
        )
        .await;
    assert_eq!(
        (&down["id"], &down["state"]),
        (&json!("Pixel_8"), &json!("shutdown")),
        "{down}"
    );
    // A capture is an attachment the node then serves as an image.
    let shot = node
        .post("/mobile-development/devices/AAAA-1/screenshot", json!({}))
        .await;
    assert_eq!(shot["width"], json!(1170));
    let path = std::path::PathBuf::from(shot["path"].as_str().unwrap());
    assert!(path.is_file(), "{}", path.display());
    let sha = shot["attachment"]["sha256"].as_str().unwrap().to_string();
    let (code, content_type, _, bytes) =
        get_bytes(node.socket(), &format!("/attachments/{sha}?as=image")).await;
    assert_eq!(code, 200);
    assert_eq!(content_type.as_deref(), Some("image/png"));
    assert_eq!(bytes, png_fixture(1170, 2532));
    // A simulator made answers 201 and is then listed.
    let (code, made) = node
        .req(
            "POST",
            "/mobile-development/simulators",
            Some(json!({"name": "Test iPhone", "devicetype": IPHONE, "runtime": IOS})),
        )
        .await;
    assert_eq!(code, 201, "{made}");
    assert_eq!(made["name"], json!("Test iPhone"));
    assert_eq!(
        node.get("/mobile-development/devices").await["devices"]
            .as_array()
            .unwrap()
            .len(),
        3
    );
    // A platform that is off hides its devices and refuses its boot.
    node.ws
        .set_setting(
            SettingScope::Machine,
            None,
            "mobile_development.platforms",
            json!("ios"),
        )
        .unwrap();
    let listed = node.get("/mobile-development/devices").await;
    assert!(listed["devices"]
        .as_array()
        .unwrap()
        .iter()
        .all(|d| d["platform"] == json!("ios")));
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/Pixel_8/boot",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 409, "{v}");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_frame_is_image_bytes_that_are_never_cached() {
    let node = node_with(Some(fake())).await;
    switch_on(&node);
    node.post("/mobile-development/devices/AAAA-1/boot", json!({}))
        .await;
    let (code, content_type, cache, bytes) = get_bytes(
        node.socket(),
        "/mobile-development/devices/AAAA-1/frame?format=png",
    )
    .await;
    assert_eq!(code, 200);
    assert_eq!(
        content_type.as_deref(),
        Some("image/png"),
        "the type the bytes say"
    );
    assert_eq!(cache.as_deref(), Some("no-store"));
    assert_eq!(bytes, png_fixture(1170, 2532));
    let (code, _, _, _) = get_bytes(
        node.socket(),
        "/mobile-development/devices/AAAA-1/frame?format=gif",
    )
    .await;
    assert_eq!(code, 400, "png or jpeg");
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/AAAA-1/show",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 200, "{v}");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_flutter_checkout_is_recognised_and_its_run_line_is_the_flutter_in_the_checkout() {
    let node = node_with(Some(fake())).await;
    let made = node
        .post("/projects", json!({"kind": "new", "slug": "shop"}))
        .await;
    let pid = made["project"]["id"].as_str().unwrap().to_string();
    let project = node.ws.get_project(pid.parse().unwrap()).unwrap();
    let root = node.ws.project_root_path(&project);
    let facts = node
        .get(&format!("/workstreams/{pid}/mobile-development"))
        .await;
    assert_eq!(
        facts,
        json!({"flutter": false, "ios": false, "android": false})
    );
    std::fs::write(
        root.join("pubspec.yaml"),
        "name: shop\ndependencies:\n  flutter:\n    sdk: flutter\n",
    )
    .unwrap();
    std::fs::create_dir_all(root.join("ios")).unwrap();
    let facts = node
        .get(&format!("/workstreams/{pid}/mobile-development"))
        .await;
    assert_eq!(
        facts,
        json!({"flutter": true, "ios": true, "android": false})
    );
    // Off: no run line.
    let (code, v) = node
        .req(
            "GET",
            &format!("/workstreams/{pid}/mobile-development/run-command?device=AAAA-1"),
            None,
        )
        .await;
    assert_eq!(code, 409, "{v}");
    switch_on(&node);
    let run = node
        .get(&format!(
            "/workstreams/{pid}/mobile-development/run-command?device=AAAA-1"
        ))
        .await;
    assert_eq!(
        run["command"],
        json!("/opt/flutter/bin/flutter run -d AAAA-1")
    );
    assert_eq!(run["cwd"], json!(root.display().to_string()));
    assert_eq!(run["device"], json!("AAAA-1"));
    let (code, v) = node
        .req(
            "GET",
            &format!("/workstreams/{pid}/mobile-development/run-command?device="),
            None,
        )
        .await;
    assert_eq!(code, 400, "{v}");
}

/// What the machine's tools answer is told by status: one that did not
/// answer in time is a 504, one that failed a 502, a call that makes no
/// sense for the device a 400 — each with its sentence and the message
/// behind it, so a reader in another language is not handed English.
#[tokio::test(flavor = "multi_thread")]
async fn a_tool_s_failure_is_told_by_status_with_its_sentence_and_its_message() {
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(toolchain())
            .with_devices(vec![
                simulator("AAAA-1", "iPhone 16", DeviceState::Shutdown),
                emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
                bisa_mobile_development::fake::phone("R58M", "Galaxy S23", DeviceState::Running),
            ])
            .with_screenshot(png_fixture(1170, 2532)),
    );
    let node = node_with(Some(Arc::clone(&tools))).await;
    switch_on(&node);
    let boot = "/mobile-development/devices/AAAA-1/boot";

    tools.fail(
        "boot",
        MobileDevelopmentError::Timeout {
            what: "simctl bootstatus".into(),
            secs: 120,
        },
    );
    let (code, v) = node.req("POST", boot, Some(json!({}))).await;
    assert_eq!(code, 504, "{v}");
    assert_eq!(
        v["error"],
        json!("simctl bootstatus timed out after 120s"),
        "{v}"
    );
    assert_eq!(v["text"]["id"], json!("error-mobile-development-timeout"));

    tools.fail(
        "boot",
        MobileDevelopmentError::Failed {
            what: "simctl boot".into(),
            detail: Detail::Said("Unable to boot device in current state: Creating".into()),
        },
    );
    let (code, v) = node.req("POST", boot, Some(json!({}))).await;
    assert_eq!(code, 502, "{v}");
    assert_eq!(
        v["error"],
        json!("simctl boot: Unable to boot device in current state: Creating")
    );
    tools.mend("boot");

    // A phone is not booted from here, and a shut-down simulator has
    // nothing on its screen: the caller's, each said by its own message.
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/R58M/boot",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 400, "{v}");
    assert_eq!(
        v["error"],
        json!("Galaxy S23 is a device: it is not booted from here")
    );
    assert_eq!(
        v["text"]["id"],
        json!("error-mobile-development-refused-not-booted-here")
    );
    assert_eq!(v["text"]["args"]["kind"], json!("physical"), "{v}");
    let (code, v) = node
        .req("GET", "/mobile-development/devices/AAAA-1/frame", None)
        .await;
    assert_eq!(code, 400, "{v}");
    assert_eq!(
        v["text"]["id"],
        json!("error-mobile-development-refused-nothing-on-screen")
    );
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/Pixel_8/show",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 400, "{v}");

    // A platform whose tool failed is said beside the other's devices, and
    // a device of it answers that failure — not "no such device".
    tools.fail(
        "listing android",
        MobileDevelopmentError::Failed {
            what: "adb devices -l".into(),
            detail: Detail::Said("daemon not running".into()),
        },
    );
    let listed = node.get("/mobile-development/devices").await;
    assert_eq!(listed["devices"].as_array().unwrap().len(), 1, "{listed}");
    assert_eq!(listed["problems"][0]["platform"], json!("android"));
    assert_eq!(
        listed["problems"][0]["error"],
        json!("adb devices -l: daemon not running")
    );
    assert_eq!(
        listed["problems"][0]["text"]["id"],
        json!("error-mobile-development-failed")
    );
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/devices/Pixel_8/boot",
            Some(json!({})),
        )
        .await;
    assert_eq!(code, 502, "{v}");
    tools.mend("listing android");
    assert!(
        node.get("/mobile-development/devices")
            .await
            .get("problems")
            .is_none(),
        "no problems is no field"
    );

    // A simulator of parts this machine does not list is the caller's
    // mistake, said before simctl is asked.
    for body in [
        json!({"name": "T", "devicetype": "com.apple.CoreSimulator.SimDeviceType.iPhone-99", "runtime": IOS}),
        json!({"name": "T", "devicetype": IPHONE, "runtime": "com.apple.CoreSimulator.SimRuntime.iOS-26-0"}),
        json!({"name": "T", "devicetype": "", "runtime": IOS}),
        json!({"name": "T", "devicetype": IPHONE, "runtime": " "}),
    ] {
        let (code, v) = node
            .req("POST", "/mobile-development/simulators", Some(body))
            .await;
        assert_eq!(code, 400, "{v}");
    }
    assert!(
        !tools
            .calls()
            .iter()
            .any(|c| c.starts_with("create_simulator")),
        "{:?}",
        tools.calls()
    );
    // What simctl itself refuses is its own failure.
    tools.fail(
        "create_simulator",
        MobileDevelopmentError::Failed {
            what: "simctl create".into(),
            detail: Detail::Nothing,
        },
    );
    let (code, v) = node
        .req(
            "POST",
            "/mobile-development/simulators",
            Some(json!({"name": "T", "devicetype": IPHONE, "runtime": IOS})),
        )
        .await;
    assert_eq!(code, 502, "{v}");
    assert_eq!(v["error"], json!("simctl create: it answered nothing"));
    assert_eq!(
        v["text"]["id"],
        json!("error-mobile-development-failed-nothing")
    );
}

/// A status that is not answered within its budget is a 503 that says the
/// machine is still being examined — and the next read has the answer, of
/// the one examination.
#[tokio::test(flavor = "multi_thread")]
async fn a_status_still_under_examination_is_a_503_and_the_next_read_has_it() {
    let tools = Arc::new(
        FakeMobileDevelopment::new()
            .with_toolchain(toolchain())
            .slow("toolchain", std::time::Duration::from_millis(500)),
    );
    let node = node_budgeted(
        Some(Arc::clone(&tools)),
        bisa_engine::mobile_development::Budgets {
            examination: std::time::Duration::from_millis(40),
            ..Default::default()
        },
    )
    .await;
    let (code, v) = node.req("GET", "/mobile-development/status", None).await;
    assert_eq!(code, 503, "{v}");
    assert!(
        v["error"]
            .as_str()
            .unwrap()
            .contains("still being examined"),
        "{v}"
    );
    assert_eq!(
        v["text"]["id"],
        json!("error-engine-mobile-development-unavailable-still-examining")
    );
    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(20);
    loop {
        let (code, v) = node.req("GET", "/mobile-development/status", None).await;
        if code == 200 {
            assert_eq!(v["toolchain"]["flutter"]["version"], json!("3.24.3"));
            break;
        }
        assert!(std::time::Instant::now() < deadline, "{v}");
        tokio::time::sleep(std::time::Duration::from_millis(50)).await;
    }
    assert_eq!(
        tools.calls().iter().filter(|c| *c == "toolchain").count(),
        1,
        "examined once in all"
    );
}
