//! Mobile development on this machine (ide/19): the toolchain as Settings
//! reads it, the devices as the IDE lists them, a device booted, shut down,
//! shown, made or given a look, its screen as a frame for the mirror or as a capture
//! stored beside the store, and — for the Tauri shell alone — the
//! `flutter run` line a terminal runs. The engine (`bisa_engine::mobile_development`)
//! asks the machine — off the threads these handlers run on; nothing here
//! spawns a program, reads a checkout or writes the store.
//!
//! These routes are the person's: the switch refuses them with 409 while
//! mobile development is off, and a platform that is off hides its devices;
//! who among the agents may ask is checked at the op, not here.

use crate::route_docs::RouteDoc;
use crate::Query;
use crate::{bad_request, ApiError, Shared};
use axum::body::Body;
use axum::extract::{Path as AxPath, State};
use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use bisa_engine::mobile_development::{self, ImageFormat};
use serde::Deserialize;
use serde_json::json;

pub(crate) fn routes() -> Router<Shared> {
    Router::new()
        .route("/mobile-development/status", get(status))
        .route("/mobile-development/status/check", post(check))
        .route("/mobile-development/devices", get(devices))
        .route("/mobile-development/devices/{id}/boot", post(boot))
        .route("/mobile-development/devices/{id}/shutdown", post(shutdown))
        .route("/mobile-development/devices/{id}/show", post(show))
        .route("/mobile-development/devices/{id}/frame", get(frame))
        .route(
            "/mobile-development/devices/{id}/screenshot",
            post(screenshot),
        )
        .route("/mobile-development/devices/{id}/look", post(look))
        .route("/mobile-development/simulators", post(create_simulator))
        .route(
            "/workstreams/{wid}/mobile-development",
            get(workstream_mobile),
        )
        .route(
            "/workstreams/{wid}/mobile-development/run-command",
            get(workstream_run_command),
        )
}

pub const ROUTES: &[RouteDoc] = &[
    RouteDoc { method: "GET", path: "/mobile-development/status", summary: "What this machine has for mobile development (ide/19): `{enabled, platforms, toolchain: {flutter, xcode, ios_runtimes, ios_devicetypes, cocoapods, android, java, doctor, unanswered?}, hints, checked_at}` — the last examination, or one run now when none stands. An examination that answered every question stands ten minutes; `toolchain.unanswered` names, by command line, the questions a tool did not answer (`flutter doctor`), and such an examination stands half a minute only. Readers at once share one examination. Read whether or not mobile development is on, so the person sees what to install first. 503 when this node was started without the mobile tools, and when the examination is not answered within three minutes — it goes on, and the next read has its answer." },
    RouteDoc { method: "POST", path: "/mobile-development/status/check", summary: "Examine the machine again — *Check again* after a tool was installed — and answer the status; a press while an examination is under way waits on that one. A `mobile_development_changed` frame with `what: toolchain` follows every examination, and a write of any `mobile_development.*` setting sends one with `what: toolchain` and one with `what: devices`." },
    RouteDoc { method: "GET", path: "/mobile-development/devices", summary: "The simulators, emulators and phones this machine can reach, of the platforms it develops for: `{devices: [{id, name, platform, kind, state, os?, image?}], problems?: [{platform, error, text}]}`, the ones that are up first. `state` is `booted` · `shutdown` · `running` · `offline` · `booting`; `image` is the Android virtual device an emulator runs, which is what a running `emulator-5554` and its shut-down image have in common. A platform that is off is not asked; one whose tool failed is in `problems` — its sentence and the message behind it — beside the other platform's devices, never an empty list. 409 while mobile development is off." },
    RouteDoc { method: "POST", path: "/mobile-development/devices/{id}/boot", summary: "Boot a simulator, or start an emulator's image; answers the device once it is up — an emulator under the id it runs as (`emulator-5554`), with its `image`. A device that is up already is answered as it is. A phone is not booted from here, nor an emulator that is offline (400). 404 for an id nobody answers to, 409 for a device of a platform that is off, 502 when the device's tool failed (the platform's listing included), 504 when it did not answer in time. A `mobile_development_changed` frame with `what: devices` follows." },
    RouteDoc { method: "POST", path: "/mobile-development/devices/{id}/shutdown", summary: "Shut a simulator or an emulator down; answers the device as it stands — an emulator as its image again. A phone is not shut down from here (400). The same 404, 409, 502 and 504 as a boot; a `mobile_development_changed` frame with `what: devices` follows." },
    RouteDoc { method: "POST", path: "/mobile-development/devices/{id}/show", summary: "Bring the Simulator's window forward for an iOS simulator and answer the device; nothing about it changes and nothing is announced. An emulator has a window of its own and a phone a screen (400), and so has every device off a Mac." },
    RouteDoc { method: "GET", path: "/mobile-development/devices/{id}/frame", summary: "The device's screen as it is now, as image bytes for the IDE's mirror — never stored: `?format=jpeg` (the default) or `png` for a simulator, PNG always for Android; any other `format` is 400. `Cache-Control: no-store`. The device is read from the listing of the last two seconds, so a mirror's frames do not each list the machine. 409 while the device's platform is off; 400 for a device that is not up or whose screen is not captured from here, and for a frame over 32 MiB; 404, 502 and 504 as a boot." },
    RouteDoc { method: "POST", path: "/mobile-development/devices/{id}/screenshot", summary: "Capture the device's screen as a PNG, stored as an attachment: `{attachment: AttachmentRef, path, width?, height?}` — the path is a named copy beside the store, what a capture the person marks carries and what an agent reads. The device is asked of the machine as it is now. The same refusals as a frame." },
    RouteDoc { method: "POST", path: "/mobile-development/devices/{id}/look", summary: "Give a simulator or an emulator that is up a look: `{scheme?, text_size?}` — `scheme` is `light` · `dark`, `text_size` is `default` · `larger` · `largest`, and a part left out is left as the device has it. Answers `{device, look}`, the look being the parts that were asked. A simulator is set by `simctl ui` (appearance, content size: `large` · `extra-extra-extra-large` · `accessibility-extra-extra-extra-large`), an emulator over `adb shell` (night mode by `cmd uimode`, font scale `1.0` · `1.3` · `2.0` by `settings put system font_scale`). 400 for a body that names no part or a word that is none of them, for a phone — its look is its owner's to set — and for a device that is not up; the same 404, 409, 502, 503 and 504 as a boot. A part set before a later one failed stays set. A `mobile_development_changed` frame with `what: devices` follows whenever a tool was asked." },
    RouteDoc { method: "POST", path: "/mobile-development/simulators", summary: "Make an iOS simulator: `{name, devicetype, runtime}` — a device type and a runtime the status lists, by identifier or by name. Answers the device (201). 400 for a blank name, device type or runtime, and for an identifier the examination does not list or a runtime it lists as unavailable — said before `simctl` is asked; an examination that left a question unanswered holds nothing back. 409 while mobile development or iOS is off; 502 when `simctl` refuses." },
    RouteDoc { method: "GET", path: "/workstreams/{wid}/mobile-development", summary: "What this checkout holds for mobile: `{flutter, ios, android}` — a `pubspec.yaml` naming Flutter, and the platform folders beside it. The pubspec is read as a regular file, up to a megabyte. The IDE shows its Devices button on a Flutter app alone." },
    RouteDoc { method: "GET", path: "/workstreams/{wid}/mobile-development/run-command", summary: "The line a terminal runs to put this checkout's app on a device: `?device=<id>` → `{command, cwd, device}` — the resolved `flutter`, `run -d <id>`, in the checkout. Read by the desktop's shell alone, which names no program of its own (ide/01); the desktop's page never calls it. 400 for no device and for an id or a Flutter path that cannot be written on a command line; 409 while mobile development is off; 503 when Flutter is not installed." },
];

#[derive(Deserialize)]
struct FrameQuery {
    #[serde(default)]
    format: Option<String>,
}

#[derive(Deserialize)]
struct RunCommandQuery {
    #[serde(default)]
    device: String,
}

async fn status(State(state): State<Shared>) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::status(state.engine.inner(), false).await?
    )))
}

async fn check(State(state): State<Shared>) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::status(state.engine.inner(), true).await?
    )))
}

async fn devices(State(state): State<Shared>) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::devices(state.engine.inner(), None).await?
    )))
}

async fn boot(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::boot(state.engine.inner(), None, &id).await?
    )))
}

async fn shutdown(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::shutdown(state.engine.inner(), None, &id).await?
    )))
}

async fn show(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::show(state.engine.inner(), None, &id).await?
    )))
}

async fn frame(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
    Query(q): Query<FrameQuery>,
) -> Result<Response, ApiError> {
    let format = match q.format.as_deref() {
        None | Some("jpeg") | Some("jpg") => ImageFormat::Jpeg,
        Some("png") => ImageFormat::Png,
        Some(other) => {
            return Err(bad_request(bisa_core::text!(
                "error-node-mobile-development-format-png-jpeg",
                other = format!("{other:?}")
            )))
        }
    };
    let (bytes, format) =
        mobile_development::frame(state.engine.inner(), None, &id, format).await?;
    // The type the bytes say, never the one asked for: Android answers PNG.
    let mime = crate::attachments::image_type(&bytes).unwrap_or_else(|| format.mime());
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, mime),
            (header::CACHE_CONTROL, "no-store"),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
        ],
        Body::from(bytes),
    )
        .into_response())
}

async fn screenshot(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
) -> Result<Json<serde_json::Value>, ApiError> {
    Ok(Json(json!(
        mobile_development::screenshot(state.engine.inner(), None, &id).await?
    )))
}

async fn look(
    State(state): State<Shared>,
    AxPath(id): AxPath<String>,
    crate::Body(body): crate::Body<crate::dto::SetDeviceLookBody>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let look = mobile_development::Look {
        scheme: body.scheme,
        text_size: body.text_size,
    };
    Ok(Json(json!(
        mobile_development::set_look(state.engine.inner(), None, &id, look).await?
    )))
}

async fn create_simulator(
    State(state): State<Shared>,
    crate::Body(body): crate::Body<crate::dto::CreateSimulatorBody>,
) -> Result<(StatusCode, Json<serde_json::Value>), ApiError> {
    let device = mobile_development::create_simulator(
        state.engine.inner(),
        &body.name,
        &body.devicetype,
        &body.runtime,
    )
    .await?;
    Ok((StatusCode::CREATED, Json(json!(device))))
}

async fn workstream_mobile(
    State(state): State<Shared>,
    AxPath(wid): AxPath<String>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let wid = crate::projects::parse_workstream_id(&wid)?;
    Ok(Json(json!(
        mobile_development::project_facts(state.engine.inner(), wid).await?
    )))
}

async fn workstream_run_command(
    State(state): State<Shared>,
    AxPath(wid): AxPath<String>,
    Query(q): Query<RunCommandQuery>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let wid = crate::projects::parse_workstream_id(&wid)?;
    Ok(Json(json!(
        mobile_development::run_command(state.engine.inner(), wid, &q.device).await?
    )))
}
