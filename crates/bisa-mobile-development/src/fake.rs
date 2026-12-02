//! A scripted [`MobileDevelopmentTools`] for tests: a toolchain and devices handed in,
//! a screenshot's bytes handed in, any call made to fail or to take its time
//! by name, every call recorded. No program is spawned and nothing of the
//! person's is read.
//!
//! It behaves as the real tools do where a caller could tell the difference:
//! an emulator that boots answers under an `adb` serial and goes back to its
//! image's name when it is shut down; a device that is not up has no screen
//! to capture; a phone is neither booted nor shut down from here, and its
//! look is not set from here; only iOS has a window to bring forward; a
//! listing is in a picker's order.

use std::collections::BTreeMap;
use std::sync::Mutex;
use std::time::Duration;

use crate::{
    Device, DeviceKind, DeviceState, Hints, ImageFormat, Listing, ListingProblem, Look,
    MobileDevelopmentError, MobileDevelopmentResult, MobileDevelopmentTools, Platform, Refusal,
    Toolchain,
};

#[derive(Debug, Default)]
pub struct FakeMobileDevelopment {
    toolchain: Mutex<Toolchain>,
    devices: Mutex<Vec<Device>>,
    screenshot: Mutex<Vec<u8>>,
    failing: Mutex<BTreeMap<String, MobileDevelopmentError>>,
    slow: Mutex<BTreeMap<String, Duration>>,
    calls: Mutex<Vec<String>>,
    looks: Mutex<BTreeMap<String, Look>>,
}

/// A PNG of the given size — the signature and an IHDR, which is all a
/// reader of dimensions or a sniffer of types looks at.
pub fn png_fixture(width: u32, height: u32) -> Vec<u8> {
    let mut png = b"\x89PNG\r\n\x1a\n".to_vec();
    png.extend_from_slice(&13u32.to_be_bytes());
    png.extend_from_slice(b"IHDR");
    png.extend_from_slice(&width.to_be_bytes());
    png.extend_from_slice(&height.to_be_bytes());
    png.extend_from_slice(&[8, 6, 0, 0, 0]);
    png.extend_from_slice(&[0, 0, 0, 0]);
    png
}

/// A simulator as a test scripts one.
pub fn simulator(id: &str, name: &str, state: DeviceState) -> Device {
    Device {
        id: id.into(),
        name: name.into(),
        platform: Platform::Ios,
        kind: DeviceKind::Simulator,
        state,
        os: Some("iOS 18.2".into()),
        image: None,
    }
}

/// An emulator as a test scripts one: its image is its name as `adb`
/// spells one (`Pixel 8` runs the image `Pixel_8`).
pub fn emulator(id: &str, name: &str, state: DeviceState) -> Device {
    Device {
        id: id.into(),
        name: name.into(),
        platform: Platform::Android,
        kind: DeviceKind::Emulator,
        state,
        os: None,
        image: Some(name.replace(' ', "_")),
    }
}

/// A phone plugged in, as a test scripts one.
pub fn phone(id: &str, name: &str, state: DeviceState) -> Device {
    Device {
        id: id.into(),
        name: name.into(),
        platform: Platform::Android,
        kind: DeviceKind::Physical,
        state,
        os: None,
        image: None,
    }
}

impl FakeMobileDevelopment {
    pub fn new() -> Self {
        Self {
            screenshot: Mutex::new(png_fixture(1170, 2532)),
            ..Self::default()
        }
    }

    pub fn with_toolchain(self, toolchain: Toolchain) -> Self {
        *self.toolchain.lock().unwrap_or_else(|e| e.into_inner()) = toolchain;
        self
    }

    pub fn with_devices(self, devices: Vec<Device>) -> Self {
        *self.devices.lock().unwrap_or_else(|e| e.into_inner()) = devices;
        self
    }

    pub fn with_screenshot(self, bytes: Vec<u8>) -> Self {
        *self.screenshot.lock().unwrap_or_else(|e| e.into_inner()) = bytes;
        self
    }

    /// Make one call — `devices`, `boot`, `shutdown`, `show`,
    /// `create_simulator`, `screenshot`, `set_look` — answer this error. One platform's
    /// listing alone fails as `listing ios` or `listing android`: the other
    /// platform's devices are still answered, with the problem beside them.
    pub fn failing(self, op: &str, error: MobileDevelopmentError) -> Self {
        self.fail(op, error);
        self
    }

    /// [`Self::failing`], on a fake a test already shares.
    pub fn fail(&self, op: &str, error: MobileDevelopmentError) {
        self.failing
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(op.to_string(), error);
    }

    /// Make a call that failed answer again.
    pub fn mend(&self, op: &str) {
        self.failing
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(op);
    }

    /// Make one call — `toolchain`, `listing` — take this long, as a
    /// machine's own tools do.
    pub fn slow(self, op: &str, takes: Duration) -> Self {
        self.slow
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(op.to_string(), takes);
        self
    }

    /// Replace the toolchain a later examination answers.
    pub fn set_toolchain(&self, toolchain: Toolchain) {
        *self.toolchain.lock().unwrap_or_else(|e| e.into_inner()) = toolchain;
    }

    fn take_time(&self, op: &str) {
        let takes = self
            .slow
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(op)
            .copied();
        if let Some(takes) = takes {
            std::thread::sleep(takes);
        }
    }

    /// The look a device was given, part by part as the calls set it —
    /// nothing for a device nobody set a look on.
    pub fn look_of(&self, id: &str) -> Look {
        self.looks
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(id)
            .copied()
            .unwrap_or_default()
    }

    /// Every call made, as `op` or `op <device id>`, in order.
    pub fn calls(&self) -> Vec<String> {
        self.calls.lock().unwrap_or_else(|e| e.into_inner()).clone()
    }

    fn note(&self, call: String) {
        self.calls
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .push(call);
    }

    fn fail_if(&self, op: &str) -> MobileDevelopmentResult<()> {
        match self
            .failing
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(op)
        {
            Some(e) => Err(e.clone()),
            None => Ok(()),
        }
    }

    /// Move one device and answer it as it now stands. An emulator changes
    /// its id with its state, as `adb` and the emulator's own listing name
    /// it: a serial while it runs, its image's name once it is down.
    fn moved(&self, id: &str, state: DeviceState) -> MobileDevelopmentResult<Device> {
        let mut devices = self.devices.lock().unwrap_or_else(|e| e.into_inner());
        let serial = format!(
            "emulator-{}",
            5554 + 2 * devices
                .iter()
                .filter(|d| d.id.starts_with("emulator-"))
                .count()
        );
        let d = devices
            .iter_mut()
            .find(|d| d.id == id)
            .ok_or_else(|| MobileDevelopmentError::NoSuchDevice(id.to_string()))?;
        if d.kind == DeviceKind::Emulator && d.state.is_up() != state.is_up() {
            d.id = match (&d.image, state.is_up()) {
                (_, true) => serial,
                (Some(image), false) => image.clone(),
                (None, false) => d.id.clone(),
            };
        }
        d.state = state;
        Ok(d.clone())
    }
}

impl MobileDevelopmentTools for FakeMobileDevelopment {
    fn flutter_path(&self, _hints: &Hints) -> Option<std::path::PathBuf> {
        self.note("flutter_path".into());
        self.toolchain
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .flutter
            .path
            .as_deref()
            .map(std::path::PathBuf::from)
    }

    fn toolchain(&self, _hints: &Hints) -> Toolchain {
        self.note("toolchain".into());
        self.take_time("toolchain");
        self.toolchain
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }

    fn devices(&self, _hints: &Hints) -> MobileDevelopmentResult<Vec<Device>> {
        self.note("devices".into());
        self.fail_if("devices")?;
        let mut listed = self
            .devices
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone();
        crate::sort_for_a_picker(&mut listed);
        Ok(listed)
    }

    /// The devices of the platforms asked, each platform on its own: one
    /// that fails is a problem beside the other's devices. The call is
    /// recorded as `listing`, or `listing <platform>` when one was asked.
    fn listing(&self, _hints: &Hints, only: Option<Platform>) -> Listing {
        self.note(match only {
            Some(platform) => format!("listing {}", platform.as_str()),
            None => "listing".into(),
        });
        self.take_time("listing");
        let mut listing = Listing::default();
        for platform in [Platform::Ios, Platform::Android] {
            if only.is_some_and(|o| o != platform) {
                continue;
            }
            let asked = self
                .fail_if("devices")
                .and_then(|()| self.fail_if(&format!("listing {}", platform.as_str())));
            match asked {
                Ok(()) => listing.devices.extend(
                    self.devices
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .iter()
                        .filter(|d| d.platform == platform)
                        .cloned(),
                ),
                Err(error) => listing.problems.push(ListingProblem { platform, error }),
            }
        }
        crate::sort_for_a_picker(&mut listing.devices);
        listing
    }

    fn boot(&self, _hints: &Hints, device: &Device) -> MobileDevelopmentResult<Device> {
        self.note(format!("boot {}", device.id));
        self.fail_if("boot")?;
        let up = match device.kind {
            DeviceKind::Simulator => DeviceState::Booted,
            DeviceKind::Emulator => DeviceState::Running,
            DeviceKind::Physical => {
                return Err(MobileDevelopmentError::Unsupported(
                    Refusal::NotBootedHere {
                        name: device.name.clone(),
                        kind: device.kind,
                    },
                ))
            }
        };
        if device.kind == DeviceKind::Emulator && device.state == DeviceState::Offline {
            return Err(MobileDevelopmentError::Unsupported(Refusal::NotAnswering {
                name: device.name.clone(),
                state: device.state,
            }));
        }
        self.moved(&device.id, up)
    }

    fn shutdown(&self, _hints: &Hints, device: &Device) -> MobileDevelopmentResult<Device> {
        self.note(format!("shutdown {}", device.id));
        self.fail_if("shutdown")?;
        if device.kind == DeviceKind::Physical {
            return Err(MobileDevelopmentError::Unsupported(
                Refusal::NotShutDownHere {
                    name: device.name.clone(),
                    kind: device.kind,
                },
            ));
        }
        self.moved(&device.id, DeviceState::Shutdown)
    }

    fn show(&self, _hints: &Hints, device: &Device) -> MobileDevelopmentResult<()> {
        self.note(format!("show {}", device.id));
        self.fail_if("show")?;
        match device.platform {
            Platform::Ios => Ok(()),
            Platform::Android => Err(MobileDevelopmentError::Unsupported(Refusal::NoWindowToShow)),
        }
    }

    fn create_simulator(
        &self,
        _hints: &Hints,
        name: &str,
        devicetype: &str,
        runtime: &str,
    ) -> MobileDevelopmentResult<String> {
        self.note(format!("create_simulator {name} {devicetype} {runtime}"));
        self.fail_if("create_simulator")?;
        let mut devices = self.devices.lock().unwrap_or_else(|e| e.into_inner());
        let id = format!("SIM-{}", devices.len() + 1);
        devices.push(Device {
            id: id.clone(),
            name: name.to_string(),
            platform: Platform::Ios,
            kind: DeviceKind::Simulator,
            state: DeviceState::Shutdown,
            os: Some(
                runtime
                    .rsplit('.')
                    .next()
                    .unwrap_or(runtime)
                    .replace("iOS-", "iOS ")
                    .replace('-', "."),
            ),
            image: None,
        });
        Ok(id)
    }

    fn screenshot(
        &self,
        _hints: &Hints,
        device: &Device,
        format: ImageFormat,
    ) -> MobileDevelopmentResult<Vec<u8>> {
        self.note(format!("screenshot {} {}", device.id, format.as_str()));
        self.fail_if("screenshot")?;
        if !device.state.is_up() {
            return Err(MobileDevelopmentError::Unsupported(
                Refusal::NothingOnScreen {
                    name: device.name.clone(),
                    state: device.state,
                },
            ));
        }
        Ok(self
            .screenshot
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone())
    }

    /// Recorded as `set_look <id>` with each part asked (`scheme=dark`,
    /// `text_size=largest`); a part left out leaves what the device had.
    fn set_look(
        &self,
        _hints: &Hints,
        device: &Device,
        look: &Look,
    ) -> MobileDevelopmentResult<()> {
        let mut call = format!("set_look {}", device.id);
        if let Some(scheme) = look.scheme {
            call.push_str(&format!(" scheme={}", scheme.as_str()));
        }
        if let Some(size) = look.text_size {
            call.push_str(&format!(" text_size={}", size.as_str()));
        }
        self.note(call);
        self.fail_if("set_look")?;
        if let Some(refusal) = crate::look_refusal(device) {
            return Err(MobileDevelopmentError::Unsupported(refusal));
        }
        let mut looks = self.looks.lock().unwrap_or_else(|e| e.into_inner());
        let has = looks.entry(device.id.clone()).or_default();
        has.scheme = look.scheme.or(has.scheme);
        has.text_size = look.text_size.or(has.text_size);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_fake_records_every_call_and_moves_a_device_it_boots() {
        let fake = FakeMobileDevelopment::new().with_devices(vec![simulator(
            "A",
            "iPhone 16",
            DeviceState::Shutdown,
        )]);
        let hints = Hints::default();
        let a = fake.devices(&hints).unwrap().remove(0);
        assert!(
            matches!(
                fake.screenshot(&hints, &a, ImageFormat::Png),
                Err(MobileDevelopmentError::Unsupported(
                    Refusal::NothingOnScreen {
                        state: DeviceState::Shutdown,
                        ..
                    }
                ))
            ),
            "a device that is not up has no screen"
        );
        let a = fake.boot(&hints, &a).unwrap();
        assert_eq!((a.id.as_str(), a.state), ("A", DeviceState::Booted));
        assert_eq!(fake.devices(&hints).unwrap()[0].state, DeviceState::Booted);
        assert_eq!(
            fake.calls(),
            vec!["devices", "screenshot A png", "boot A", "devices"]
        );
        assert_eq!(
            fake.boot(&hints, &simulator("Z", "Ghost", DeviceState::Shutdown)),
            Err(MobileDevelopmentError::NoSuchDevice("Z".into()))
        );
        let failing = FakeMobileDevelopment::new().failing(
            "screenshot",
            MobileDevelopmentError::NotInstalled("xcrun".into()),
        );
        assert_eq!(
            failing.screenshot(&hints, &a, ImageFormat::Png),
            Err(MobileDevelopmentError::NotInstalled("xcrun".into()))
        );
        assert_eq!(crate::png_size(&png_fixture(3, 4)), Some((3, 4)));
    }

    #[test]
    fn an_emulator_boots_to_running_a_phone_is_not_booted_from_here_and_a_shutdown_lands() {
        let fake = FakeMobileDevelopment::new().with_devices(vec![
            emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
            phone("serial-1", "Phone", DeviceState::Running),
            emulator("emulator-5554", "Pixel 7", DeviceState::Offline),
        ]);
        let hints = Hints::default();
        let listed = fake.devices(&hints).unwrap();
        assert_eq!(
            listed.iter().map(|d| d.id.as_str()).collect::<Vec<_>>(),
            ["serial-1", "emulator-5554", "Pixel_8"],
            "what is up first, then by name"
        );
        let (phone, offline, image) = (&listed[0], &listed[1], &listed[2]);
        // Up, an emulator is its serial; its image says which one it is.
        let up = fake.boot(&hints, image).unwrap();
        assert_eq!(
            (up.id.as_str(), up.state, up.image.as_deref()),
            ("emulator-5556", DeviceState::Running, Some("Pixel_8"))
        );
        assert!(fake
            .devices(&hints)
            .unwrap()
            .iter()
            .all(|d| d.id != "Pixel_8"));
        assert!(matches!(
            fake.boot(&hints, phone),
            Err(MobileDevelopmentError::Unsupported(Refusal::NotBootedHere {
                ref name,
                kind: DeviceKind::Physical
            })) if name == &phone.name
        ));
        assert!(matches!(
            fake.boot(&hints, offline),
            Err(MobileDevelopmentError::Unsupported(Refusal::NotAnswering {
                state: DeviceState::Offline,
                ..
            }))
        ));
        assert!(matches!(
            fake.shutdown(&hints, phone),
            Err(MobileDevelopmentError::Unsupported(
                Refusal::NotShutDownHere { .. }
            ))
        ));
        // Down, it is its image again.
        let down = fake.shutdown(&hints, &up).unwrap();
        assert_eq!(
            (down.id.as_str(), down.state),
            ("Pixel_8", DeviceState::Shutdown)
        );
        assert!(matches!(
            fake.show(&hints, &down),
            Err(MobileDevelopmentError::Unsupported(_))
        ));
        fake.show(&hints, &simulator("A", "iPhone 16", DeviceState::Booted))
            .unwrap();
        // An emulator nobody knows the image of keeps its serial when down.
        let unnamed = FakeMobileDevelopment::new().with_devices(vec![Device {
            image: None,
            ..emulator("emulator-5554", "sdk gphone64", DeviceState::Running)
        }]);
        let listed = unnamed.devices(&hints).unwrap();
        assert_eq!(
            unnamed
                .shutdown(&hints, &listed[0])
                .map(|d| (d.id, d.state)),
            Ok(("emulator-5554".to_string(), DeviceState::Shutdown))
        );
        assert_eq!(fake.calls().last().map(String::as_str), Some("show A"));
    }

    /// A look is set part by part on a device that is up, a part left out
    /// left as it was; a phone and a device that is down are refused as the
    /// real tools refuse them, and a failure is told.
    #[test]
    fn a_look_is_kept_part_by_part_and_refused_as_the_real_tools_refuse() {
        use crate::{Scheme, TextSize};
        let fake = FakeMobileDevelopment::new();
        let hints = Hints::default();
        let up = simulator("A", "iPhone 16", DeviceState::Booted);
        assert!(fake.look_of("A").is_empty());
        let dark = Look {
            scheme: Some(Scheme::Dark),
            text_size: None,
        };
        fake.set_look(&hints, &up, &dark).unwrap();
        assert_eq!(fake.look_of("A"), dark);
        fake.set_look(
            &hints,
            &up,
            &Look {
                scheme: None,
                text_size: Some(TextSize::Largest),
            },
        )
        .unwrap();
        assert_eq!(
            fake.look_of("A"),
            Look {
                scheme: Some(Scheme::Dark),
                text_size: Some(TextSize::Largest)
            },
            "the scheme a call did not name is left as it was"
        );
        let down = emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown);
        assert!(matches!(
            fake.set_look(&hints, &down, &dark),
            Err(MobileDevelopmentError::Unsupported(Refusal::NoLookYet {
                state: DeviceState::Shutdown,
                ..
            }))
        ));
        let owned = phone("serial-1", "Phone", DeviceState::Running);
        assert!(matches!(
            fake.set_look(&hints, &owned, &dark),
            Err(MobileDevelopmentError::Unsupported(
                Refusal::LookNotSetHere {
                    kind: DeviceKind::Physical,
                    ..
                }
            ))
        ));
        assert!(fake.look_of("Pixel_8").is_empty() && fake.look_of("serial-1").is_empty());
        let gone = MobileDevelopmentError::NotInstalled("adb".into());
        fake.fail("set_look", gone.clone());
        assert_eq!(fake.set_look(&hints, &up, &Look::default()), Err(gone));
        assert_eq!(
            fake.calls(),
            [
                "set_look A scheme=dark",
                "set_look A text_size=largest",
                "set_look Pixel_8 scheme=dark",
                "set_look serial-1 scheme=dark",
                "set_look A"
            ]
        );
    }

    /// A listing asks each platform on its own: one that fails is a problem
    /// beside the other's devices, a platform nobody asked is not read, and
    /// a failure is switched on and off on a fake a test shares. A call
    /// told to take its time takes it.
    #[test]
    fn a_listing_is_per_platform_and_a_call_takes_the_time_it_is_told() {
        let fake = FakeMobileDevelopment::new()
            .with_devices(vec![
                simulator("A", "iPhone 16", DeviceState::Booted),
                emulator("Pixel_8", "Pixel 8", DeviceState::Shutdown),
            ])
            .slow("toolchain", Duration::from_millis(60));
        let hints = Hints::default();
        let both = fake.listing(&hints, None);
        assert_eq!(both.devices.len(), 2);
        assert!(both.problems.is_empty());
        let ios = fake.listing(&hints, Some(Platform::Ios));
        assert_eq!(ios.devices.len(), 1);
        assert_eq!(ios.devices[0].id, "A");
        let offline = MobileDevelopmentError::Timeout {
            what: "adb devices".into(),
            secs: 15,
        };
        fake.fail("listing android", offline.clone());
        let half = fake.listing(&hints, None);
        assert_eq!(half.devices.len(), 1, "iOS is still listed");
        assert_eq!(
            half.problems,
            [ListingProblem {
                platform: Platform::Android,
                error: offline
            }]
        );
        assert!(fake
            .listing(&hints, Some(Platform::Ios))
            .problems
            .is_empty());
        fake.mend("listing android");
        assert!(fake.listing(&hints, None).problems.is_empty());
        // Every listing failing is every platform asked failing.
        fake.fail(
            "devices",
            MobileDevelopmentError::NotInstalled("adb".into()),
        );
        assert_eq!(fake.listing(&hints, None).problems.len(), 2);
        assert_eq!(
            fake.listing(&hints, Some(Platform::Android)).problems.len(),
            1
        );
        assert_eq!(
            fake.calls(),
            [
                "listing",
                "listing ios",
                "listing",
                "listing ios",
                "listing",
                "listing",
                "listing android"
            ]
        );
        let began = std::time::Instant::now();
        fake.set_toolchain(Toolchain {
            unanswered: vec!["flutter doctor".into()],
            ..Toolchain::default()
        });
        assert!(!fake.toolchain(&hints).is_whole());
        assert!(began.elapsed() >= Duration::from_millis(60));
    }
}
