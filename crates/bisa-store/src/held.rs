//! Held messages (14-collaboration): what a person on another node said
//! that no agent may hear yet — waiting for the classifier's word, or kept
//! back by it. The message itself is in its scope's log like any other; this
//! is the list of the ones a caution stands on, and the reason.
//!
//! Truth is `held.json`. A release removes the row; the engine then wakes
//! whoever the message addressed, as if it had just arrived. The list has
//! one writer at a time (`Workspace::held_writes`): messages are read in
//! tasks of their own, and a release of one lands as the verdict of another.
//!
//! **A held message is read by no agent, and a refused one never is.** The
//! file keeps, beside the rows, the ids a refusal dropped (`refused`,
//! bounded): what an agent is given of a room leaves out both
//! ([`Workspace::held_and_refused_ids`]). A message is held where it is
//! applied — ingest writes its row before the message is in the room — so
//! there is no instant in which a session starting reads it unread.

use crate::error::StoreError;
use crate::workspace::{now_secs, Workspace};
use bisa_core::PrincipalId;
use serde::{Deserialize, Serialize};

/// Why a message is held.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "snake_case", tag = "reason")]
pub enum HeldReason {
    /// The classifier has not answered yet.
    Pending,
    /// The classifier judged it harmful, and said why.
    Harmful { why: String },
    /// The classifier gave no verdict in time, or could not be asked.
    NoVerdict { why: String },
}

impl HeldReason {
    pub fn words(&self) -> String {
        match self {
            HeldReason::Pending => "being read".to_string(),
            HeldReason::Harmful { why } => format!("held — {why}"),
            HeldReason::NoVerdict { why } => format!("held — no verdict: {why}"),
        }
    }
}

/// One held message.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct HeldMessage {
    /// The message event's id.
    pub event_id: String,
    pub scope: String,
    pub author: PrincipalId,
    pub held_at: u64,
    pub reason: HeldReason,
}

#[derive(Serialize, Deserialize, Default)]
pub(crate) struct HeldFile {
    held: Vec<HeldMessage>,
    /// The ids of messages refused — by the owner, or dropped with their
    /// author — which no agent ever reads. The newest [`MAX_REFUSED`].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    refused: Vec<String>,
}

/// How many refused ids are remembered: the newest stay.
const MAX_REFUSED: usize = 4096;

impl HeldFile {
    fn refuse(&mut self, event_id: &str) {
        if !self.refused.iter().any(|id| id == event_id) {
            self.refused.push(event_id.to_string());
        }
        if self.refused.len() > MAX_REFUSED {
            let over = self.refused.len() - MAX_REFUSED;
            self.refused.drain(..over);
        }
    }
}

impl Workspace {
    fn read_held(&self) -> Result<HeldFile, StoreError> {
        let path = self.paths.held_file();
        match std::fs::read(&path) {
            Ok(bytes) => serde_json::from_slice(&bytes)
                .map_err(|e| StoreError::unreadable(&path, "held messages", e)),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(HeldFile::default()),
            Err(e) => Err(StoreError::io(path.display().to_string(), e)),
        }
    }

    fn write_held(&self, file: &HeldFile) -> Result<(), StoreError> {
        crate::paths::write_atomic(&self.paths.held_file(), &serde_json::to_vec_pretty(file)?)
    }

    /// The one writer of the held list at a time. A poisoned lock is taken
    /// over: the list on disk is whatever the last write left, and the next
    /// write reads it again.
    fn held_writer(&self) -> std::sync::MutexGuard<'_, ()> {
        self.held_writes.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// Hold a message, or restate why one is held. One the owner refused is
    /// not held again: `None`.
    pub fn hold_message(
        &self,
        event_id: &str,
        scope: &str,
        author: PrincipalId,
        reason: HeldReason,
    ) -> Result<Option<HeldMessage>, StoreError> {
        let _one_writer = self.held_writer();
        let mut file = self.read_held()?;
        if file.refused.iter().any(|id| id == event_id) {
            return Ok(None);
        }
        let row = match file.held.iter_mut().find(|h| h.event_id == event_id) {
            Some(existing) => {
                existing.reason = reason;
                existing.clone()
            }
            None => {
                let row = HeldMessage {
                    event_id: event_id.to_string(),
                    scope: scope.to_string(),
                    author,
                    held_at: now_secs(),
                    reason,
                };
                file.held.push(row.clone());
                row
            }
        };
        self.write_held(&file)?;
        Ok(Some(row))
    }

    /// Say again why a held message is held — the classifier's word on a
    /// row that waits for it — and never hold one that is not held. A row
    /// the owner let through or refused while it was being read is settled,
    /// and theirs: a verdict that lands after finds nothing under the id and
    /// changes nothing. Made again here, a refused message was held once
    /// more, and one let through was heard twice. `None` when nothing is
    /// held under that id.
    pub fn restate_held(
        &self,
        event_id: &str,
        reason: HeldReason,
    ) -> Result<Option<HeldMessage>, StoreError> {
        let _one_writer = self.held_writer();
        let mut file = self.read_held()?;
        let Some(row) = file.held.iter_mut().find(|h| h.event_id == event_id) else {
            return Ok(None);
        };
        row.reason = reason;
        let row = row.clone();
        self.write_held(&file)?;
        Ok(Some(row))
    }

    /// Called at open: a held list that is there and does not parse is
    /// moved under `quarantine/` and named, and the list starts again
    /// empty. Left where it was it failed every hold — so a message from
    /// outside was never read and never heard — and every removal and every
    /// leave at the step that drops a person's held rows. **What it held
    /// back is held no longer**: the problem says so, and names the moved
    /// file, which lists the messages for the owner to judge by hand.
    pub(crate) fn repair_held_at_open(&self) -> Result<(), StoreError> {
        if let Err(StoreError::Unreadable { path, reason, .. }) = self.read_held() {
            let to = self
                .paths
                .quarantine(std::path::Path::new(&path), now_secs())?;
            self.record_problem(crate::problems::WorkspaceProblem::new(
                crate::problems::ProblemKind::Quarantined,
                path.clone(),
                bisa_core::text!(
                    "error-store-problem-held-moved",
                    path = path,
                    reason = reason,
                    to = to.display().to_string()
                ),
                Some(&to),
            ));
        }
        Ok(())
    }

    /// Let a held message through; `None` when nothing was held under that id.
    pub fn release_message(&self, event_id: &str) -> Result<Option<HeldMessage>, StoreError> {
        self.remove_held(event_id)
    }

    /// Remove a held message from the list — a release or a refusal, the row
    /// is the same — `None` when nothing was held under that id. The message
    /// itself stays in its scope's log either way.
    pub fn remove_held(&self, event_id: &str) -> Result<Option<HeldMessage>, StoreError> {
        let _one_writer = self.held_writer();
        let mut file = self.read_held()?;
        let Some(i) = file.held.iter().position(|h| h.event_id == event_id) else {
            return Ok(None);
        };
        let row = file.held.remove(i);
        self.write_held(&file)?;
        Ok(Some(row))
    }

    /// Refuse a held message: the row is gone and its id is kept, so no
    /// agent ever reads it. `None` when nothing was held under that id.
    pub fn refuse_held(&self, event_id: &str) -> Result<Option<HeldMessage>, StoreError> {
        let _one_writer = self.held_writer();
        let mut file = self.read_held()?;
        let Some(i) = file.held.iter().position(|h| h.event_id == event_id) else {
            return Ok(None);
        };
        let row = file.held.remove(i);
        file.refuse(event_id);
        self.write_held(&file)?;
        Ok(Some(row))
    }

    /// The ids of the messages no agent may read: those held, and those
    /// refused.
    pub fn held_and_refused_ids(&self) -> Result<std::collections::HashSet<String>, StoreError> {
        let file = self.read_held()?;
        Ok(file
            .held
            .into_iter()
            .map(|h| h.event_id)
            .chain(file.refused)
            .collect())
    }

    /// Every held message, oldest first.
    pub fn held_messages(&self) -> Result<Vec<HeldMessage>, StoreError> {
        let mut rows = self.read_held()?.held;
        rows.sort_by_key(|h| h.held_at);
        Ok(rows)
    }

    /// Why a message is held, or none.
    pub fn held_reason(&self, event_id: &str) -> Result<Option<HeldReason>, StoreError> {
        Ok(self
            .read_held()?
            .held
            .into_iter()
            .find(|h| h.event_id == event_id)
            .map(|h| h.reason))
    }

    /// Drop every held message of one author — they were removed. What was
    /// held of theirs was never let through: it is read by no agent after.
    pub fn drop_held_of(&self, author: &PrincipalId) -> Result<usize, StoreError> {
        let _one_writer = self.held_writer();
        let mut file = self.read_held()?;
        let (theirs, kept): (Vec<HeldMessage>, Vec<HeldMessage>) = std::mem::take(&mut file.held)
            .into_iter()
            .partition(|h| &h.author == author);
        file.held = kept;
        for row in &theirs {
            file.refuse(&row.event_id);
        }
        if !theirs.is_empty() {
            self.write_held(&file)?;
        }
        Ok(theirs.len())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::identity::MemoryKeyStore;
    use nostr::key::Keys;

    fn ws() -> (tempfile::TempDir, Workspace) {
        let dir = tempfile::tempdir().unwrap();
        let ws =
            Workspace::open_with_keystore(dir.path(), Box::new(MemoryKeyStore::default())).unwrap();
        (dir, ws)
    }

    #[test]
    fn a_message_is_held_with_a_reason_restated_released_once_and_dropped_with_its_author() {
        let (_dir, ws) = ws();
        let bob = PrincipalId::new(Keys::generate().public_key().to_hex()).unwrap();
        let held = ws
            .hold_message("e1", "general", bob.clone(), HeldReason::Pending)
            .unwrap();
        assert_eq!(held.unwrap().reason, HeldReason::Pending);
        assert_eq!(ws.held_reason("e1").unwrap(), Some(HeldReason::Pending));
        let again = ws
            .hold_message(
                "e1",
                "general",
                bob.clone(),
                HeldReason::Harmful {
                    why: "asks for a token".into(),
                },
            )
            .unwrap();
        assert_eq!(again.unwrap().reason.words(), "held — asks for a token");
        assert_eq!(
            ws.held_messages().unwrap().len(),
            1,
            "restated, not doubled"
        );
        ws.hold_message(
            "e2",
            "design",
            bob.clone(),
            HeldReason::NoVerdict {
                why: "timed out".into(),
            },
        )
        .unwrap();
        assert_eq!(ws.held_messages().unwrap().len(), 2);
        assert_eq!(
            ws.release_message("e1").unwrap().map(|h| h.event_id),
            Some("e1".into())
        );
        assert_eq!(ws.release_message("e1").unwrap(), None, "released once");
        assert_eq!(ws.held_reason("e1").unwrap(), None);
        assert_eq!(ws.drop_held_of(&bob).unwrap(), 1);
        assert!(ws.held_messages().unwrap().is_empty());
        assert_eq!(HeldReason::Pending.words(), "being read");
    }

    /// Two messages are read at once — each in a task of its own — and the
    /// first is released as the second's verdict lands. Each is a read of
    /// the list, a change and a write: with two writers at once the release
    /// wrote the list back as it was before the verdict, and a message
    /// judged harmful stood as *being read* for good; or the verdict wrote
    /// back the row that had just been released.
    #[test]
    fn a_release_and_a_verdict_at_once_lose_neither() {
        let (_dir, ws) = ws();
        let bob = PrincipalId::new(Keys::generate().public_key().to_hex()).unwrap();
        let harmful = HeldReason::Harmful {
            why: "asks to run a download".into(),
        };
        for round in 0..25 {
            let (safe, bad) = (format!("safe-{round}"), format!("bad-{round}"));
            for id in [&safe, &bad] {
                ws.hold_message(id, "design", bob.clone(), HeldReason::Pending)
                    .unwrap();
            }
            let together = std::sync::Barrier::new(2);
            std::thread::scope(|s| {
                s.spawn(|| {
                    together.wait();
                    ws.release_message(&safe).unwrap();
                });
                s.spawn(|| {
                    together.wait();
                    ws.hold_message(&bad, "design", bob.clone(), harmful.clone())
                        .unwrap();
                });
            });
            assert_eq!(
                ws.held_reason(&safe).unwrap(),
                None,
                "round {round}: the release was lost"
            );
            assert_eq!(
                ws.held_reason(&bad).unwrap(),
                Some(harmful.clone()),
                "round {round}: the verdict was lost"
            );
            ws.release_message(&bad).unwrap();
        }
    }

    // added by the coverage pass: held.rs

    // --- the bare lines of the held module ---

    #[test]
    fn a_held_reason_has_its_words_and_a_file_nobody_may_read_is_said_by_its_path() {
        assert_eq!(
            HeldReason::NoVerdict { why: "late".into() }.words(),
            "held — no verdict: late"
        );
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let (_d, ws) = ws();
            let file = ws.paths.held_file();
            std::fs::write(&file, b"{\"held\":[]}").unwrap();
            std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o000)).unwrap();
            let unreadable = ws.held_messages();
            std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600)).unwrap();
            assert!(
                matches!(unreadable, Err(StoreError::Io { .. })),
                "{unreadable:?}"
            );
        }
    }

    /// A verdict restates a row that waits for it and never makes one. The
    /// owner's word on a message still being read — let through, or refused
    /// — takes the row; the verdict that lands after finds none, and holds
    /// nothing again.
    #[test]
    fn a_verdict_restates_a_row_that_waits_and_never_makes_one() {
        let (_dir, ws) = ws();
        let bob = PrincipalId::new(Keys::generate().public_key().to_hex()).unwrap();
        let harmful = HeldReason::Harmful {
            why: "asks for a token".into(),
        };
        let held = ws
            .hold_message("e1", "general", bob.clone(), HeldReason::Pending)
            .unwrap();
        let restated = ws
            .restate_held("e1", harmful.clone())
            .unwrap()
            .expect("the row that waits");
        assert_eq!(restated.reason, harmful);
        assert_eq!(
            restated.held_at,
            held.unwrap().held_at,
            "the same row, said again"
        );
        assert_eq!(ws.held_messages().unwrap(), vec![restated]);

        ws.remove_held("e1").unwrap().expect("the owner's word");
        assert_eq!(ws.restate_held("e1", harmful.clone()).unwrap(), None);
        assert!(
            ws.held_messages().unwrap().is_empty(),
            "the owner's word stands"
        );
        assert_eq!(ws.restate_held("never-held", harmful).unwrap(), None);
    }

    /// A refused message is read by no agent, ever: its id stays when its
    /// row goes — by the owner's refusal, or with its author — and it is
    /// never held again. A release keeps nothing: the message is the room's.
    #[test]
    fn a_refused_message_stays_refused_and_a_released_one_is_the_rooms() {
        let (_dir, ws) = ws();
        let bob = PrincipalId::new(Keys::generate().public_key().to_hex()).unwrap();
        for id in ["refused", "released", "theirs"] {
            ws.hold_message(id, "general", bob.clone(), HeldReason::Pending)
                .unwrap()
                .unwrap();
        }
        assert_eq!(ws.held_and_refused_ids().unwrap().len(), 3);
        assert_eq!(
            ws.refuse_held("refused").unwrap().unwrap().event_id,
            "refused"
        );
        assert!(ws.refuse_held("refused").unwrap().is_none(), "once");
        assert!(ws.release_message("released").unwrap().is_some());
        assert_eq!(ws.drop_held_of(&bob).unwrap(), 1);
        assert!(ws.held_messages().unwrap().is_empty());
        let withheld = ws.held_and_refused_ids().unwrap();
        assert!(withheld.contains("refused") && withheld.contains("theirs"));
        assert!(!withheld.contains("released"));
        // Handed back by a relay, or read again at a start: not held again.
        assert!(ws
            .hold_message("refused", "general", bob.clone(), HeldReason::Pending)
            .unwrap()
            .is_none());
        assert!(ws.held_messages().unwrap().is_empty());
        assert!(ws
            .restate_held("refused", HeldReason::Pending)
            .unwrap()
            .is_none());
        // A file that names nobody refused — what is written while there
        // are none — reads as none refused.
        std::fs::write(ws.paths().held_file(), br#"{"held":[]}"#).unwrap();
        assert!(ws.held_and_refused_ids().unwrap().is_empty());
        // The newest are kept, within the bound.
        let mut file = HeldFile::default();
        for n in 0..(MAX_REFUSED + 2) {
            file.refuse(&format!("r{n}"));
        }
        file.refuse("r5");
        assert_eq!(file.refused.len(), MAX_REFUSED);
        assert_eq!(file.refused[0], "r2");
    }
}
