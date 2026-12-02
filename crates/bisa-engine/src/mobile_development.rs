//! Mobile development on this machine (ide/19): the workspace's word on
//! whether this node develops for phones and for which platforms
//! ([`Access`], from the `mobile_development.*` settings), the toolchain probed through
//! the tools the node was started with (`EngineConfig::mobile_development`, `None` in
//! every test fixture), the devices listed, booted and captured, and the
//! one `flutter run` line a terminal runs.
//!
//! The shape is the browser bridge's without the bridge: nothing waits on a
//! desktop, because a simulator and `adb` are on this machine and the node
//! asks them itself — so an agent's `mobile_development_screenshot` works with no window
//! open, as a headless tab does. A capture is stored the way a browser
//! screenshot is: an attachment, answered as the path of its named copy.
//!
//! Who may ask is checked at the op: the tool list is a menu, not a permission.
//!
//! The machine is asked sparingly. One examination runs at a time and every
//! reader waits on it, each for no longer than its budget; one that left a
//! question unanswered does not stand for ten minutes. A mirror's frames
//! read the device from the listing of a moment ago, not from a listing of
//! their own. Nothing that asks a program or reads a file runs on the
//! threads the node answers requests on.

use crate::events::{EngineEvent, EnginePayload};
use crate::{EngineError, Inner};
use bisa_core::{AgentId, AttachmentRef, ProjectId, SkillId, WorkstreamId};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime};

pub use bisa_mobile_development::{
    Device, DeviceKind, DeviceState, DoctorLine, DoctorState, Hints, ImageFormat, Look,
    MobileDevelopmentError, MobileDevelopmentTools, Platform, Scheme, TextSize, Toolchain,
};

/// The catalog skill of the agent that builds the app: the first of the two
/// whose presence on an agent is the assignment
/// (`mobile_development.agents = assigned`).
pub const MOBILE_DEVELOPMENT_SKILL: &str = "flutter-development";
/// The skills that assign: the one that builds a mobile app and the one that
/// judges its screens — a design is read on the device, never from the code.
pub const ASSIGNING_SKILLS: [&str; 2] = [MOBILE_DEVELOPMENT_SKILL, bisa_core::design::DESIGN_SKILL];

/// Whether an agent's skills are the assignment — the one rule the agents'
/// door and a prompt's note both ask.
pub fn assigned_by(skills: &[SkillId]) -> bool {
    skills
        .iter()
        .any(|s| ASSIGNING_SKILLS.contains(&s.as_str()))
}
/// How long a toolchain probe stands before the next read runs it again;
/// *Check again* and any `mobile_development.*` write clear it at once.
pub const TOOLCHAIN_TTL: Duration = Duration::from_secs(600);

/// How long the machine's answers stand, and how long one is waited for.
/// The defaults are the node's; a test hands in its own.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Budgets {
    /// How long an examination that answered every question stands.
    pub toolchain_ttl: Duration,
    /// How long one that left a question unanswered stands: long enough
    /// that a screen reading it twice does not examine twice, short enough
    /// that "Flutter's doctor timed out" is not the answer for ten minutes.
    pub unanswered_ttl: Duration,
    /// The most a reader waits for an examination. Flutter's doctor alone
    /// may take a minute and a half; past this the reader is told the
    /// examination is still under way, and it goes on for the next reader.
    pub examination: Duration,
    /// How long a listing answers a mirror's frames.
    pub listing_ttl: Duration,
}

impl Default for Budgets {
    fn default() -> Self {
        Self {
            toolchain_ttl: TOOLCHAIN_TTL,
            unanswered_ttl: Duration::from_secs(30),
            examination: Duration::from_secs(180),
            listing_ttl: Duration::from_secs(2),
        }
    }
}
/// The sentences the op refuses with, by policy.
pub const OFF: &str =
    "mobile development is turned off in Settings › Capabilities › Mobile Development";
pub const NOBODY_MAY: &str =
    "mobile tools are set to nobody in Settings › Capabilities › Mobile Development";
pub const NOT_ASSIGNED: &str = "this agent carries neither the Flutter Development skill nor the UI/UX Design skill — attach one in Agents, or set mobile_development.agents to everyone in Settings › Capabilities › Mobile Development";
pub const NO_TOOLS: &str =
    "the mobile tools are not available — this node was started without them";
pub const PLATFORM_OFF: &str =
    "that device's platform is off in Settings › Capabilities › Mobile Development (mobile_development.platforms)";

/// `mobile_development.platforms`: which platforms this machine develops for.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum Platforms {
    Both,
    Ios,
    Android,
}

impl Platforms {
    pub fn allows(self, platform: Platform) -> bool {
        match self {
            Platforms::Both => true,
            Platforms::Ios => platform == Platform::Ios,
            Platforms::Android => platform == Platform::Android,
        }
    }

    /// The platforms as a sentence says them.
    pub fn words(self) -> &'static str {
        match self {
            Platforms::Both => "iOS and Android",
            Platforms::Ios => "iOS only",
            Platforms::Android => "Android only",
        }
    }

    /// The one platform a listing asks, or `None` for both: a machine that
    /// develops for iOS alone never starts `adb`.
    pub fn only(self) -> Option<Platform> {
        match self {
            Platforms::Both => None,
            Platforms::Ios => Some(Platform::Ios),
            Platforms::Android => Some(Platform::Android),
        }
    }

    /// The platform that is off, when one is.
    fn other(self) -> Option<Platform> {
        match self {
            Platforms::Both => None,
            Platforms::Ios => Some(Platform::Android),
            Platforms::Android => Some(Platform::Ios),
        }
    }
}

/// The workspace's word on mobile development, resolved for a project when
/// the asking session has one.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Access {
    pub enabled: bool,
    pub platforms: Platforms,
    pub agents: crate::browser::AgentsPolicy,
}

/// The three settings, read once per op; a value the registry cannot give
/// falls to the default the registry declares.
pub fn access(inner: &Inner, project: Option<ProjectId>) -> Access {
    let word = |key: &str| {
        inner
            .ws
            .setting(key, project)
            .ok()
            .and_then(|r| r.value.as_str().map(str::to_string))
    };
    let enabled = inner
        .ws
        .setting("mobile_development.enabled", project)
        .ok()
        .and_then(|r| r.value.as_bool())
        .unwrap_or(false);
    let platforms = match word("mobile_development.platforms").as_deref() {
        Some("ios") => Platforms::Ios,
        Some("android") => Platforms::Android,
        _ => Platforms::Both,
    };
    let agents = match word("mobile_development.agents").as_deref() {
        Some("assigned") => crate::browser::AgentsPolicy::Assigned,
        Some("nobody") => crate::browser::AgentsPolicy::Nobody,
        _ => crate::browser::AgentsPolicy::Everyone,
    };
    Access {
        enabled,
        platforms,
        agents,
    }
}

impl Access {
    /// Why an agent's request is refused, or `None` when it may go: the
    /// switch, the policy against the asking agent, then the platform of the
    /// device it names. `agent` is `None` for a session no agent could be
    /// resolved for — which is nobody's assignment, and never counted as one
    /// of the platform's own agents. `has_skill` is whether the agent carries
    /// a skill that assigns ([`assigned_by`]) — looked up by the caller,
    /// since a core agent needs no lookup at all.
    pub fn refusal(
        &self,
        agent: Option<&AgentId>,
        has_skill: impl FnOnce() -> bool,
        platform: Option<Platform>,
    ) -> Option<&'static str> {
        if !self.enabled {
            return Some(OFF);
        }
        match self.agents {
            crate::browser::AgentsPolicy::Nobody => return Some(NOBODY_MAY),
            crate::browser::AgentsPolicy::Assigned
                if !agent.is_some_and(|a| a.is_core_id() || has_skill()) =>
            {
                return Some(NOT_ASSIGNED)
            }
            _ => {}
        }
        if platform.is_some_and(|p| !self.platforms.allows(p)) {
            return Some(PLATFORM_OFF);
        }
        None
    }
}

/// Whether the mobile tools would answer a session of this agent: the node
/// has them, the switch is on and the policy admits the agent. What a prompt
/// says about the tools is said only where this holds — a session is never
/// told of tools that would refuse it.
pub fn would_answer(
    inner: &Inner,
    project: Option<ProjectId>,
    agent: Option<&AgentId>,
    skills: &[SkillId],
) -> bool {
    inner.config.mobile_development.is_some()
        && access(inner, project)
            .refusal(agent, || assigned_by(skills), None)
            .is_none()
}

/// One toolchain examination, and when it ran.
#[derive(Clone, Debug)]
struct Probe {
    toolchain: Toolchain,
    checked_at: u64,
    at: Instant,
}

/// An examination under way: every reader of the same settings waits on it.
struct Flight {
    /// The settings it examines under ([`MobileDevelopmentState::epoch`]).
    epoch: u64,
    done: tokio::sync::watch::Receiver<Option<Probe>>,
}

/// What the engine keeps between reads: the last examination, the one under
/// way, and the listing of a moment ago.
pub struct MobileDevelopmentState {
    toolchain: bisa_cache::TtlCell<Probe>,
    examining: Mutex<Option<Flight>>,
    /// Counts the `mobile_development.*` writes: an examination begun under
    /// other settings is neither joined nor kept.
    epoch: AtomicU64,
    listed: bisa_cache::TtlCell<Vec<Device>>,
}

impl std::fmt::Debug for MobileDevelopmentState {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("MobileDevelopmentState")
            .field("examined", &self.toolchain.get(TOOLCHAIN_TTL).is_some())
            .finish()
    }
}

impl Default for MobileDevelopmentState {
    fn default() -> Self {
        Self {
            toolchain: bisa_cache::TtlCell::new("mobile_development.toolchain"),
            examining: Mutex::new(None),
            epoch: AtomicU64::new(0),
            listed: bisa_cache::TtlCell::new("mobile_development.devices"),
        }
    }
}

impl MobileDevelopmentState {
    fn flight(&self) -> std::sync::MutexGuard<'_, Option<Flight>> {
        self.examining.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// The examination that stands: one that answered every question for
    /// its whole TTL, one that did not for a short while only.
    fn standing(&self, budgets: &Budgets) -> Option<Probe> {
        self.toolchain
            .get(budgets.toolchain_ttl)
            .filter(|p| p.toolchain.is_whole() || p.at.elapsed() < budgets.unanswered_ttl)
    }
}

/// The setup as Settings reads it: the switch, the platforms, what was
/// found, the paths the workspace named, and when the examination ran.
#[derive(Clone, Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentStatus {
    pub enabled: bool,
    pub platforms: Platforms,
    pub toolchain: Toolchain,
    pub hints: Hints,
    pub checked_at: u64,
}

/// A device's screen, stored: the attachment, its named copy's path, and
/// the PNG's size when the bytes said.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentShot {
    pub attachment: AttachmentRef,
    pub path: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
}

/// The devices of the platforms this machine develops for, and what could
/// not be asked: a platform whose tool failed is said beside the other's
/// devices, never read as "no devices".
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentDevices {
    pub devices: Vec<Device>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub problems: Vec<MobileDevelopmentProblem>,
}

/// One platform whose devices could not be listed: the sentence in English,
/// and the message behind it for a reader in another language.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentProblem {
    pub platform: Platform,
    pub error: String,
    pub text: bisa_core::Text,
}

/// A device and the look it was just given: the parts that were asked, as
/// they were asked — a part nobody named is not said, because it was not
/// read.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentAppearance {
    pub device: Device,
    pub look: Look,
}

/// What a checkout holds: a Flutter app, and the platform folders it has.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentProject {
    pub flutter: bool,
    pub ios: bool,
    pub android: bool,
}

/// The line a terminal runs to put the app on a device, and where.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct MobileDevelopmentRunCommand {
    pub command: String,
    pub cwd: String,
    pub device: String,
}

/// What changed, for the desktop to read again.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum MobileDevelopmentChange {
    Toolchain,
    Devices,
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// The two paths the machine named, empty strings read as nothing.
pub fn hints(inner: &Inner) -> Hints {
    let text = |key: &str| {
        inner
            .ws
            .setting(key, None)
            .ok()
            .and_then(|r| r.value.as_str().map(str::trim).map(str::to_string))
            .filter(|s| !s.is_empty())
    };
    Hints {
        flutter_path: text("mobile_development.flutter.path"),
        android_sdk: text("mobile_development.android.sdk"),
    }
}

fn tools(inner: &Inner) -> Result<Arc<dyn MobileDevelopmentTools>, EngineError> {
    inner.config.mobile_development.clone().ok_or_else(|| {
        EngineError::MobileDevelopmentUnavailable(bisa_core::text!(
            "error-engine-mobile-development-unavailable-no-tools"
        ))
    })
}

fn ensure_on(inner: &Inner, project: Option<ProjectId>) -> Result<Access, EngineError> {
    let access = access(inner, project);
    if !access.enabled {
        return Err(EngineError::Conflict(bisa_core::text!(
            "error-engine-conflict-mobile-development-off"
        )));
    }
    Ok(access)
}

fn platform_off() -> EngineError {
    EngineError::Conflict(bisa_core::text!(
        "error-engine-conflict-mobile-development-platform-off"
    ))
}

/// A task that fell over is a refusal in words, never a request left hanging.
fn fell_over(e: impl std::fmt::Display) -> EngineError {
    EngineError::Invalid(bisa_core::text!(
        "error-engine-invalid-mobile-development-task",
        e = e.to_string()
    ))
}

/// Work that asks a program or reads a disk, off the threads requests are
/// answered on.
async fn blocking<T, E>(f: impl FnOnce() -> Result<T, E> + Send + 'static) -> Result<T, EngineError>
where
    T: Send + 'static,
    E: Into<EngineError> + Send + 'static,
{
    tokio::task::spawn_blocking(f)
        .await
        .map_err(fell_over)?
        .map_err(Into::into)
}

fn announce(inner: &Inner, what: MobileDevelopmentChange) {
    inner.emit(EngineEvent::global(
        EnginePayload::MobileDevelopmentChanged { what },
    ));
}

/// The devices changed, or may have: the listing of a moment ago is
/// forgotten, and the desktop is told to read again.
fn devices_changed(inner: &Inner) {
    inner.mobile_development.listed.clear();
    announce(inner, MobileDevelopmentChange::Devices);
}

/// The setup, examined now when nothing stands or `fresh` says so, else the
/// last examination. Read whether or not mobile development is on: the
/// person reads what to install before they switch it on.
pub async fn status(
    inner: &Arc<Inner>,
    fresh: bool,
) -> Result<MobileDevelopmentStatus, EngineError> {
    let access = access(inner, None);
    let hints = hints(inner);
    let state = &inner.mobile_development;
    if fresh {
        state.toolchain.clear();
    }
    let probe = match state.standing(&inner.config.mobile_development_budgets) {
        Some(probe) => probe,
        None => examined(inner, &hints).await?,
    };
    Ok(MobileDevelopmentStatus {
        enabled: access.enabled,
        platforms: access.platforms,
        toolchain: probe.toolchain,
        hints,
        checked_at: probe.checked_at,
    })
}

/// One examination of the machine, shared: a reader that arrives while one
/// is under way waits on that one, so the machine's tools are asked once
/// however many screens and agents read at once. Each reader waits no longer
/// than the budget; the examination itself goes on, and its answer stands
/// for the next reader. An examination begun before a
/// `mobile_development.*` write is neither joined nor kept — it asked under
/// other paths.
async fn examined(inner: &Arc<Inner>, hints: &Hints) -> Result<Probe, EngineError> {
    let state = &inner.mobile_development;
    let budget = inner.config.mobile_development_budgets.examination;
    let (epoch, mut done) = {
        let mut flight = state.flight();
        let epoch = state.epoch.load(Ordering::SeqCst);
        // One under the settings of now, whose examination is still there
        // to answer: one that fell over with nobody waiting is not joined.
        let joinable = |f: &&Flight| {
            f.epoch == epoch && (f.done.has_changed().is_ok() || f.done.borrow().is_some())
        };
        match flight.as_ref().filter(joinable) {
            Some(under_way) => (epoch, under_way.done.clone()),
            None => {
                let tools = tools(inner)?;
                let (answer, done) = tokio::sync::watch::channel(None);
                *flight = Some(Flight {
                    epoch,
                    done: done.clone(),
                });
                let (inner, hints) = (Arc::clone(inner), hints.clone());
                tokio::task::spawn_blocking(move || {
                    let probe = Probe {
                        toolchain: tools.toolchain(&hints),
                        checked_at: now_secs(),
                        at: Instant::now(),
                    };
                    let state = &inner.mobile_development;
                    {
                        let mut flight = state.flight();
                        if state.epoch.load(Ordering::SeqCst) == epoch {
                            state.toolchain.set(probe.clone());
                        }
                        if flight.as_ref().is_some_and(|f| f.epoch == epoch) {
                            *flight = None;
                        }
                    }
                    announce(&inner, MobileDevelopmentChange::Toolchain);
                    answer.send(Some(probe)).ok();
                });
                (epoch, done)
            }
        }
    };
    let waited = tokio::time::timeout(budget, done.wait_for(Option::is_some)).await;
    match waited {
        // `wait_for` answers only once the examination did: the value is there.
        Ok(Ok(probe)) => probe.clone().ok_or_else(|| fell_over("no answer")),
        // The examination fell over before it answered: it is forgotten, so
        // the next reader begins one, and this one is told.
        Ok(Err(_)) => {
            let mut flight = state.flight();
            if flight.as_ref().is_some_and(|f| f.epoch == epoch) {
                *flight = None;
            }
            Err(EngineError::Invalid(bisa_core::text!(
                "error-engine-invalid-mobile-development-examination-ended"
            )))
        }
        Err(_) => Err(EngineError::MobileDevelopmentUnavailable(bisa_core::text!(
            "error-engine-mobile-development-unavailable-still-examining",
            secs = budget.as_secs().max(1)
        ))),
    }
}

/// The devices of the platforms this machine develops for, as its tools
/// list them now — a platform that is off is not asked — kept a moment for
/// a mirror's frames.
async fn listing(
    inner: &Arc<Inner>,
    access: &Access,
) -> Result<bisa_mobile_development::Listing, EngineError> {
    let tools = tools(inner)?;
    let hints = hints(inner);
    let only = access.platforms.only();
    let listing =
        blocking(move || Ok::<_, MobileDevelopmentError>(tools.listing(&hints, only))).await?;
    inner.mobile_development.listed.set(listing.devices.clone());
    Ok(listing)
}

/// The devices of the platforms this machine develops for, with what could
/// not be asked.
pub async fn devices(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
) -> Result<MobileDevelopmentDevices, EngineError> {
    let access = ensure_on(inner, project)?;
    let listing = listing(inner, &access).await?;
    Ok(MobileDevelopmentDevices {
        devices: listing.devices,
        problems: listing
            .problems
            .into_iter()
            .map(|p| {
                let text = crate::error_text::mobile_development(&p.error);
                MobileDevelopmentProblem {
                    platform: p.platform,
                    error: text.to_string(),
                    text,
                }
            })
            .collect(),
    })
}

/// One device by id, as the machine lists it now. A device nobody lists is
/// said as what it is: a platform that could not be asked answers its own
/// failure, a device of the platform that is off answers that the platform
/// is off, and only then is it "no such device".
async fn find(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<Device, EngineError> {
    let access = ensure_on(inner, project)?;
    let listing = listing(inner, &access).await?;
    if let Some(device) = listing.devices.into_iter().find(|d| d.id == id) {
        return Ok(device);
    }
    if let Some(problem) = listing.problems.into_iter().next() {
        return Err(problem.error.into());
    }
    // The platform that is off is asked only now, and only to tell "off"
    // from "absent".
    if let Some(off) = access.platforms.other() {
        let tools = tools(inner)?;
        let hints = hints(inner);
        let elsewhere =
            blocking(move || Ok::<_, MobileDevelopmentError>(tools.listing(&hints, Some(off))))
                .await?;
        if elsewhere.devices.iter().any(|d| d.id == id) {
            return Err(platform_off());
        }
    }
    Err(MobileDevelopmentError::NoSuchDevice(id.to_string()).into())
}

/// The device after a call that changed it: as the machine now lists it,
/// under the id the tools answered — an emulator's changes when it boots and
/// when it is shut down. A listing that no longer holds it (it went between
/// the call and the read) leaves the tools' own answer standing.
async fn after(
    inner: &Arc<Inner>,
    access: &Access,
    answered: Device,
) -> Result<Device, EngineError> {
    devices_changed(inner);
    Ok(listing(inner, access)
        .await?
        .devices
        .into_iter()
        .find(|d| d.id == answered.id)
        .unwrap_or(answered))
}

pub async fn boot(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<Device, EngineError> {
    let device = find(inner, project, id).await?;
    let tools = tools(inner)?;
    let hints = hints(inner);
    let booted = blocking(move || tools.boot(&hints, &device)).await?;
    after(inner, &access(inner, project), booted).await
}

pub async fn shutdown(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<Device, EngineError> {
    let device = find(inner, project, id).await?;
    let tools = tools(inner)?;
    let hints = hints(inner);
    let down = blocking(move || tools.shutdown(&hints, &device)).await?;
    after(inner, &access(inner, project), down).await
}

/// Bring the device's window forward. Nothing about the device changes, so
/// nothing is announced.
pub async fn show(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<Device, EngineError> {
    let device = find(inner, project, id).await?;
    let tools = tools(inner)?;
    let hints = hints(inner);
    let shown = device.clone();
    blocking(move || tools.show(&hints, &shown)).await?;
    Ok(device)
}

/// Give a simulator or an emulator that is up the look asked: light or
/// dark, the size of its text, or both — a part left out is left as the
/// device has it. The switch is read first, as for every call; a look that
/// names nothing is refused before the device is looked for; a phone and a
/// device that is not up are refused by the tools before any program is
/// asked. What the screen shows changed, so the
/// devices are announced — also when a tool failed, since a part set before
/// the failure stays set — and not when nothing was asked of any tool.
pub async fn set_look(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
    look: Look,
) -> Result<MobileDevelopmentAppearance, EngineError> {
    ensure_on(inner, project)?;
    if look.is_empty() {
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-look-needs-a-part"
        )));
    }
    let device = find(inner, project, id).await?;
    let tools = tools(inner)?;
    let hints = hints(inner);
    let asked = device.clone();
    let set = blocking(move || tools.set_look(&hints, &asked, &look)).await;
    let nothing_was_asked = matches!(
        set,
        Err(EngineError::MobileDevelopment(
            MobileDevelopmentError::Unsupported(_) | MobileDevelopmentError::NotInstalled(_)
        ))
    );
    if !nothing_was_asked {
        devices_changed(inner);
    }
    set?;
    Ok(MobileDevelopmentAppearance { device, look })
}

/// The prefixes Apple's identifiers begin with: a value that begins so is
/// an identifier, and is held to the ones this machine lists.
const DEVICE_TYPE_PREFIX: &str = "com.apple.CoreSimulator.SimDeviceType.";
const RUNTIME_PREFIX: &str = "com.apple.CoreSimulator.SimRuntime.";

/// A simulator names its device type and its runtime: a blank one is
/// refused before any tool is asked.
fn simulator_named(devicetype: &str, runtime: &str) -> Result<(), EngineError> {
    if devicetype.is_empty() {
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-simulator-needs-device-type"
        )));
    }
    if runtime.is_empty() {
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-simulator-needs-runtime"
        )));
    }
    Ok(())
}

/// Hold a simulator's device type and runtime to what the examination
/// lists, where that can be told without guessing: an identifier this
/// machine does not list — or a runtime it lists as unavailable — is
/// refused when the examination answered every question. A name
/// (`iPhone 16`, `iOS 18.2`) is `simctl`'s own to read, and an examination
/// that left a question unanswered refuses nothing.
fn check_simulator(known: &Toolchain, devicetype: &str, runtime: &str) -> Result<(), EngineError> {
    if !known.is_whole() {
        return Ok(());
    }
    if devicetype.starts_with(DEVICE_TYPE_PREFIX)
        && !known
            .ios_devicetypes
            .iter()
            .any(|t| t.identifier == devicetype)
    {
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-simulator-device-type-unknown",
            value = devicetype
        )));
    }
    if runtime.starts_with(RUNTIME_PREFIX) {
        match known.ios_runtimes.iter().find(|r| r.identifier == runtime) {
            None => {
                return Err(EngineError::Invalid(bisa_core::text!(
                    "error-engine-invalid-simulator-runtime-unknown",
                    value = runtime
                )))
            }
            Some(listed) if !listed.available => {
                return Err(EngineError::Invalid(bisa_core::text!(
                    "error-engine-invalid-simulator-runtime-unavailable",
                    value = runtime
                )))
            }
            Some(_) => {}
        }
    }
    Ok(())
}

/// Make a simulator and answer it as the machine now lists it.
pub async fn create_simulator(
    inner: &Arc<Inner>,
    name: &str,
    devicetype: &str,
    runtime: &str,
) -> Result<Device, EngineError> {
    let access = ensure_on(inner, None)?;
    if !access.platforms.allows(Platform::Ios) {
        return Err(platform_off());
    }
    let name = name.trim().to_string();
    if name.is_empty() {
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-simulator-needs-name"
        )));
    }
    let (devicetype, runtime) = (devicetype.trim().to_string(), runtime.trim().to_string());
    simulator_named(&devicetype, &runtime)?;
    let tools = tools(inner)?;
    // Held to the examination where one answers; one that cannot be read
    // now holds nothing back — `simctl` is asked, and says.
    if let Ok(known) = status(inner, false).await {
        check_simulator(&known.toolchain, &devicetype, &runtime)?;
    }
    let hints = hints(inner);
    let made = name.clone();
    let udid =
        blocking(move || tools.create_simulator(&hints, &made, &devicetype, &runtime)).await?;
    devices_changed(inner);
    // As the machine now lists it: a listing that failed says so, one that
    // does not hold it says "no such device" — the tools' own answer.
    find(inner, None, &udid).await
}

/// The most a frame or a screenshot weighs: 32 MiB. A device tool that
/// answers more is answering something other than a screen, and nothing that
/// size is handed to the desktop or kept as an attachment.
pub const MAX_FRAME_BYTES: usize = 32 * 1024 * 1024;

/// The device a frame is of: the one the listing of a moment ago holds,
/// else the machine is asked. A mirror asks for frames many times a
/// listing's cost; the list is read once for all of them, and again when
/// the device is not in it or a frame of it failed.
async fn find_for_frame(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<Device, EngineError> {
    let access = ensure_on(inner, project)?;
    let ttl = inner.config.mobile_development_budgets.listing_ttl;
    let known = inner
        .mobile_development
        .listed
        .get(ttl)
        .and_then(|devices| devices.into_iter().find(|d| d.id == id))
        .filter(|d| access.platforms.allows(d.platform));
    match known {
        Some(device) => Ok(device),
        None => find(inner, project, id).await,
    }
}

/// The device's screen now, as bytes for a mirror — never stored. An
/// Android screen is PNG whatever was asked.
pub async fn frame(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
    format: ImageFormat,
) -> Result<(Vec<u8>, ImageFormat), EngineError> {
    let device = find_for_frame(inner, project, id).await?;
    let format = match device.platform {
        Platform::Android => ImageFormat::Png,
        Platform::Ios => format,
    };
    let tools = tools(inner)?;
    let hints = hints(inner);
    let bytes = match blocking(move || tools.screenshot(&hints, &device, format)).await {
        Ok(bytes) => bytes,
        Err(e) => {
            // The device may not be what the listing of a moment ago said:
            // the next frame asks the machine.
            inner.mobile_development.listed.clear();
            return Err(e);
        }
    };
    if bytes.len() > MAX_FRAME_BYTES {
        tracing::warn!(target: "bisa_engine::mobile_development", device = %id, bytes = bytes.len(), "a device tool answered more than a screen; the frame is refused");
        return Err(EngineError::Invalid(bisa_core::text!(
            "error-engine-invalid-device-answered-bytes-frame-most",
            a0 = (bytes.len()).to_string(),
            max_frame_bytes = (MAX_FRAME_BYTES).to_string()
        )));
    }
    Ok((bytes, format))
}

/// The file name a capture of a device is kept under: `mobile-<id>-<ulid>.png`.
pub fn screenshot_name(device: &str) -> String {
    let device: String = device
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .take(16)
        .collect();
    format!(
        "mobile-{}-{}.png",
        if device.is_empty() { "device" } else { &device },
        ulid::Ulid::from_datetime(SystemTime::now())
    )
}

/// The device's screen, stored as an attachment and answered as the path of
/// its named copy — what an agent reads with its own tools, and what a
/// capture the person marks carries. A capture is asked of the machine as
/// it is now, never of a listing a moment old.
pub async fn screenshot(
    inner: &Arc<Inner>,
    project: Option<ProjectId>,
    id: &str,
) -> Result<MobileDevelopmentShot, EngineError> {
    inner.mobile_development.listed.clear();
    let (bytes, _) = frame(inner, project, id, ImageFormat::Png).await?;
    let (width, height) =
        bisa_mobile_development::png_size(&bytes).map_or((None, None), |(w, h)| (Some(w), Some(h)));
    // Hashing and writing megabytes is a disk's work, not a request thread's.
    let (keeper, name) = (Arc::clone(inner), screenshot_name(id));
    let (attachment, path) = blocking(move || {
        let attachment = keeper.ws.put_attachment(&bytes, &name, "image/png")?;
        let path = keeper
            .ws
            .put_attachment_named(&attachment.sha256, &attachment.name)?;
        Ok::<_, EngineError>((attachment, path))
    })
    .await?;
    Ok(MobileDevelopmentShot {
        attachment,
        path: path.display().to_string(),
        width,
        height,
    })
}

/// Where `flutter` is, for the run line: the last examination's answer when
/// one stands, else the tools' lookup — a path search, never a run.
fn flutter_program(inner: &Inner) -> Result<Option<PathBuf>, EngineError> {
    let found = inner
        .mobile_development
        .standing(&inner.config.mobile_development_budgets)
        .and_then(|probe| probe.toolchain.flutter.path);
    match found {
        Some(path) => Ok(Some(PathBuf::from(path))),
        None => Ok(tools(inner)?.flutter_path(&hints(inner))),
    }
}

/// The run line of a device, when Flutter is found here and the id can be
/// written on one: what an agent that booted a device runs next.
pub async fn run_line(inner: &Arc<Inner>, device: &str) -> Option<String> {
    let (asked, device) = (Arc::clone(inner), device.to_string());
    blocking(move || {
        let flutter = flutter_program(&asked)?.ok_or_else(|| {
            EngineError::MobileDevelopment(MobileDevelopmentError::NotInstalled("flutter".into()))
        })?;
        Ok::<_, EngineError>(bisa_mobile_development::run_command(&flutter, &device)?)
    })
    .await
    .ok()
}

/// The line a terminal runs to put this checkout's app on a device — the
/// resolved `flutter`, the device's id — and the checkout it runs in. The
/// shell that launches it names nothing of its own (ide/01).
pub async fn run_command(
    inner: &Arc<Inner>,
    wid: WorkstreamId,
    device: &str,
) -> Result<MobileDevelopmentRunCommand, EngineError> {
    let (asked, device) = (Arc::clone(inner), device.trim().to_string());
    blocking(move || {
        let (project, checkout) = crate::projects::checkout_tree_pub(&asked, wid)?;
        ensure_on(&asked, Some(project.id))?;
        if device.is_empty() {
            return Err(EngineError::Invalid(bisa_core::text!(
                "error-engine-invalid-run-names-device"
            )));
        }
        let flutter = flutter_program(&asked)?.ok_or_else(|| {
            EngineError::MobileDevelopment(MobileDevelopmentError::NotInstalled("flutter".into()))
        })?;
        Ok(MobileDevelopmentRunCommand {
            command: bisa_mobile_development::run_command(&flutter, &device)?,
            cwd: checkout.display().to_string(),
            device,
        })
    })
    .await
}

/// What a checkout holds, read from its tree: a `pubspec.yaml` naming
/// Flutter, and the platform folders beside it.
pub async fn project_facts(
    inner: &Arc<Inner>,
    wid: WorkstreamId,
) -> Result<MobileDevelopmentProject, EngineError> {
    let asked = Arc::clone(inner);
    blocking(move || {
        let (_, checkout) = crate::projects::checkout_tree_pub(&asked, wid)?;
        Ok::<_, EngineError>(facts_of_tree(&checkout))
    })
    .await
}

/// The most of a `pubspec.yaml` that is read: a megabyte, many times any
/// real one.
pub const MAX_PUBSPEC_BYTES: u64 = 1024 * 1024;

/// A checkout's `pubspec.yaml`, as text: a regular file alone — a pipe, a
/// device or a folder under that name is not read, so nothing a checkout
/// holds can keep the read waiting — and no more of it than
/// [`MAX_PUBSPEC_BYTES`]. Anything else is no pubspec.
fn pubspec(root: &Path) -> String {
    use std::io::Read as _;
    let path = root.join("pubspec.yaml");
    if !std::fs::metadata(&path).is_ok_and(|m| m.is_file()) {
        return String::new();
    }
    let mut bytes = Vec::new();
    std::fs::File::open(&path)
        .and_then(|file| file.take(MAX_PUBSPEC_BYTES).read_to_end(&mut bytes))
        .ok();
    String::from_utf8_lossy(&bytes).into_owned()
}

/// The facts of one tree — pure over a path, so a test hands in a folder.
pub fn facts_of_tree(root: &Path) -> MobileDevelopmentProject {
    let pubspec = pubspec(root);
    let flutter = pubspec
        .lines()
        .any(|l| l.trim_end() == "flutter:" || l.trim_start().starts_with("sdk: flutter"));
    MobileDevelopmentProject {
        flutter,
        ios: flutter && root.join("ios").is_dir(),
        android: flutter && root.join("android").is_dir(),
    }
}

/// The named copy of a capture's attachment, made on demand — the path an
/// agent reads; `None` when the bytes are not on this machine.
pub fn capture_path(inner: &Inner, shot: &AttachmentRef) -> Option<PathBuf> {
    inner.ws.put_attachment_named(&shot.sha256, &shot.name).ok()
}

/// A `mobile_development.*` write: what stood was read under other
/// settings — a path changed, a platform went off — so the examination and
/// the listing are forgotten, one under way is no longer joined, and the
/// desktop is told to read both again.
pub fn refresh_for(inner: &Inner, key: &str) {
    if key.starts_with("mobile_development.") {
        let state = &inner.mobile_development;
        state.epoch.fetch_add(1, Ordering::SeqCst);
        state.toolchain.clear();
        state.listed.clear();
        announce(inner, MobileDevelopmentChange::Toolchain);
        announce(inner, MobileDevelopmentChange::Devices);
    }
}

/// One line for the Workflow Agent's GOAL block when this machine develops
/// for mobile — a fact beside the mode, never a rule — from the last
/// examination alone: a wake never probes the machine. The tools are named
/// only where they would answer an agent.
pub fn brief_line(inner: &Inner) -> Option<String> {
    let access = access(inner, None);
    if !access.enabled {
        return None;
    }
    let platforms = access.platforms.words();
    if !would_answer(inner, None, Some(&AgentId::workflow()), &[]) {
        return Some(format!(
            "Mobile: on ({platforms}) — the mobile tools do not answer agents here."
        ));
    }
    match inner
        .mobile_development
        .standing(&inner.config.mobile_development_budgets)
    {
        Some(probe) => {
            let flutter = match (
                probe.toolchain.flutter.installed,
                probe.toolchain.flutter.version.as_deref(),
            ) {
                (true, Some(v)) => format!("Flutter {v}"),
                (true, None) => "Flutter".to_string(),
                (false, _) => "Flutter not installed".to_string(),
            };
            Some(format!(
                "Mobile: {platforms} · {flutter} — mobile_development_devices lists the simulators, emulators and phones here."
            ))
        }
        None => Some(format!(
            "Mobile: on ({platforms}) — mobile_development_status probes the toolchain; mobile_development_devices lists the devices."
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The agent hears the sentence in English (`refusal`); the person hears the
    /// catalog's, in their language — the two are one sentence.
    #[test]
    fn the_person_s_refusal_is_the_agent_s_sentence() {
        assert_eq!(
            bisa_core::text!("error-engine-conflict-mobile-development-off").to_string(),
            OFF
        );
        assert_eq!(
            bisa_core::text!("error-engine-conflict-mobile-development-platform-off").to_string(),
            PLATFORM_OFF
        );
        assert_eq!(
            bisa_core::text!("error-engine-mobile-development-unavailable-no-tools").to_string(),
            NO_TOOLS
        );
        assert_eq!(
            bisa_core::text!("error-engine-refused-mobile-development-nobody").to_string(),
            NOBODY_MAY
        );
        assert_eq!(
            bisa_core::text!("error-engine-refused-mobile-development-not-assigned").to_string(),
            NOT_ASSIGNED
        );
    }
    use crate::browser::AgentsPolicy;

    fn access_of(enabled: bool, platforms: Platforms, agents: AgentsPolicy) -> Access {
        Access {
            enabled,
            platforms,
            agents,
        }
    }

    #[test]
    fn access_refuses_in_order_the_switch_the_policy_then_the_platform() {
        let dev = AgentId::new("developer").unwrap();
        let (dev, general) = (Some(&dev), AgentId::general());
        let off = access_of(false, Platforms::Both, AgentsPolicy::Everyone);
        assert_eq!(off.refusal(dev, || true, None), Some(OFF));
        let nobody = access_of(true, Platforms::Both, AgentsPolicy::Nobody);
        assert_eq!(
            nobody.refusal(Some(&general), || true, None),
            Some(NOBODY_MAY)
        );
        let assigned = access_of(true, Platforms::Both, AgentsPolicy::Assigned);
        assert_eq!(assigned.refusal(dev, || false, None), Some(NOT_ASSIGNED));
        assert_eq!(assigned.refusal(dev, || true, None), None);
        assert_eq!(
            assigned.refusal(Some(&general), || false, None),
            None,
            "a core agent needs no skill"
        );
        let ios = access_of(true, Platforms::Ios, AgentsPolicy::Everyone);
        assert_eq!(
            ios.refusal(dev, || true, Some(Platform::Android)),
            Some(PLATFORM_OFF)
        );
        assert_eq!(ios.refusal(dev, || true, Some(Platform::Ios)), None);
    }

    /// Either skill assigns — the builder's or the designer's — and no other.
    #[test]
    fn the_flutter_skill_and_the_design_skill_assign_and_no_other_does() {
        let skill = |id: &str| SkillId::new(id).unwrap();
        assert!(assigned_by(&[skill(MOBILE_DEVELOPMENT_SKILL)]));
        assert!(assigned_by(&[
            skill("drawing"),
            skill(bisa_core::design::DESIGN_SKILL)
        ]));
        assert!(!assigned_by(&[skill("drawing"), skill("embedded-browser")]));
        assert!(!assigned_by(&[]));
        assert_eq!(
            ASSIGNING_SKILLS,
            ["flutter-development", "ui-ux-design"],
            "the catalog's two slugs"
        );
    }

    /// A session no agent could be resolved for is nobody's assignment: it
    /// is refused where the workspace says *assigned* — never counted as one
    /// of the platform's own agents — and admitted where it says *everyone*.
    #[test]
    fn a_session_with_no_agent_is_not_one_of_the_platforms_own() {
        let assigned = access_of(true, Platforms::Both, AgentsPolicy::Assigned);
        assert_eq!(
            assigned.refusal(None, || unreachable!("nobody to look up"), None),
            Some(NOT_ASSIGNED)
        );
        let everyone = access_of(true, Platforms::Both, AgentsPolicy::Everyone);
        assert_eq!(everyone.refusal(None, || false, None), None);
        let nobody = access_of(true, Platforms::Both, AgentsPolicy::Nobody);
        assert_eq!(nobody.refusal(None, || false, None), Some(NOBODY_MAY));
    }

    /// A simulator's parts are held to what the examination lists where
    /// that can be told: a blank one and an identifier this machine does
    /// not list are refused; a name is `simctl`'s to read; an examination
    /// that left a question unanswered holds nothing to an empty list.
    #[test]
    fn a_simulator_is_held_to_what_the_examination_lists() {
        use bisa_mobile_development::{DeviceType, IosRuntime};
        let known = Toolchain {
            ios_devicetypes: vec![DeviceType {
                identifier: "com.apple.CoreSimulator.SimDeviceType.iPhone-16".into(),
                name: "iPhone 16".into(),
            }],
            ios_runtimes: vec![
                IosRuntime {
                    identifier: "com.apple.CoreSimulator.SimRuntime.iOS-18-2".into(),
                    name: "iOS 18.2".into(),
                    version: "18.2".into(),
                    available: true,
                },
                IosRuntime {
                    identifier: "com.apple.CoreSimulator.SimRuntime.iOS-17-0".into(),
                    name: "iOS 17.0".into(),
                    version: "17.0".into(),
                    available: false,
                },
            ],
            ..Toolchain::default()
        };
        let (phone, ios) = (
            "com.apple.CoreSimulator.SimDeviceType.iPhone-16",
            "com.apple.CoreSimulator.SimRuntime.iOS-18-2",
        );
        let said = |r: Result<(), EngineError>| r.unwrap_err().to_string();
        assert!(check_simulator(&known, phone, ios).is_ok());
        assert!(
            check_simulator(&known, "iPhone 16", "iOS 18.2").is_ok(),
            "a name is simctl's own to read"
        );
        assert!(said(simulator_named("", ios)).contains("a simulator needs a device type"));
        assert!(said(simulator_named(phone, "")).contains("a simulator needs a runtime"));
        assert!(simulator_named(phone, ios).is_ok());
        let ghost = "com.apple.CoreSimulator.SimDeviceType.iPhone-99";
        assert!(said(check_simulator(&known, ghost, ios))
            .contains("iPhone-99 is not a device type this machine lists"),);
        assert!(said(check_simulator(
            &known,
            phone,
            "com.apple.CoreSimulator.SimRuntime.iOS-26-0"
        ))
        .contains("iOS-26-0 is not a runtime this machine lists"));
        assert!(said(check_simulator(
            &known,
            phone,
            "com.apple.CoreSimulator.SimRuntime.iOS-17-0"
        ))
        .contains("not available to it"));
        let unsure = Toolchain {
            unanswered: vec!["simctl list -j devicetypes".into()],
            ..Toolchain::default()
        };
        assert!(
            check_simulator(&unsure, ghost, ios).is_ok(),
            "a list nobody could read refuses nothing"
        );
    }

    /// A pubspec is a regular file of a bounded size: a folder or a pipe
    /// under that name is no pubspec and holds nothing up, and what lies
    /// past the bound is not read.
    #[test]
    fn a_pubspec_is_a_regular_file_read_up_to_its_bound() {
        let dir = tempfile::tempdir().unwrap();
        let at = dir.path().join("pubspec.yaml");
        std::fs::create_dir(&at).unwrap();
        assert!(!facts_of_tree(dir.path()).flutter, "a folder is no pubspec");
        std::fs::remove_dir(&at).unwrap();
        #[cfg(unix)]
        {
            // A pipe nobody writes to: opening it would wait for ever.
            let made = std::process::Command::new("mkfifo")
                .arg(&at)
                .status()
                .unwrap();
            assert!(made.success());
            assert!(!facts_of_tree(dir.path()).flutter, "a pipe is no pubspec");
            std::fs::remove_file(&at).unwrap();
        }
        // Past the bound, nothing is read: a `flutter:` line there says nothing.
        let mut long = vec![b'#'; MAX_PUBSPEC_BYTES as usize];
        long.extend_from_slice(b"\nflutter:\n");
        std::fs::write(&at, &long).unwrap();
        assert!(!facts_of_tree(dir.path()).flutter);
        // Bytes that are no text are read for what text they hold.
        std::fs::write(&at, b"name: x\n\xff\xfe\nflutter:\n").unwrap();
        assert!(facts_of_tree(dir.path()).flutter);
    }

    #[test]
    fn platforms_filter_devices_and_say_themselves() {
        assert!(Platforms::Both.allows(Platform::Ios) && Platforms::Both.allows(Platform::Android));
        assert!(
            Platforms::Android.allows(Platform::Android)
                && !Platforms::Android.allows(Platform::Ios)
        );
        assert_eq!(Platforms::Ios.words(), "iOS only");
        assert_eq!(
            serde_json::to_value(Platforms::Both).unwrap(),
            serde_json::json!("both")
        );
    }

    #[test]
    fn a_screenshot_name_is_a_png_named_after_the_device() {
        let name = screenshot_name("1A2B-3C4D");
        assert!(name.starts_with("mobile-1A2B3C4D-"), "{name}");
        assert!(name.ends_with(".png"));
        assert!(screenshot_name("").starts_with("mobile-device-"));
    }

    #[test]
    fn a_tree_is_a_flutter_app_by_its_pubspec_and_its_platform_folders() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(
            facts_of_tree(dir.path()),
            MobileDevelopmentProject {
                flutter: false,
                ios: false,
                android: false
            }
        );
        std::fs::write(
            dir.path().join("pubspec.yaml"),
            "name: shop\nenvironment:\n  sdk: ^3.5.0\ndependencies:\n  flutter:\n    sdk: flutter\n",
        )
        .unwrap();
        std::fs::create_dir_all(dir.path().join("ios")).unwrap();
        assert_eq!(
            facts_of_tree(dir.path()),
            MobileDevelopmentProject {
                flutter: true,
                ios: true,
                android: false
            }
        );
        std::fs::write(
            dir.path().join("pubspec.yaml"),
            "name: tool\ndependencies:\n  http: ^1.0.0\n",
        )
        .unwrap();
        assert!(
            !facts_of_tree(dir.path()).flutter,
            "a Dart package is not a Flutter app"
        );
    }
}
