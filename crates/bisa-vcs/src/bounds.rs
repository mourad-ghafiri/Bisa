//! Where git stops looking.
//!
//! git finds the repository a folder belongs to by walking up from it: the
//! first `.git` it meets answers, whoever that repository belongs to. For a
//! folder the platform makes — a managed project's tree, the notes' folder,
//! the drawings' — that walk has to end at the workspace's own folder. A
//! workspace kept inside somebody's repository (a home directory under
//! version control, a checkout that holds a scratch workspace) would
//! otherwise have every new project *adopt* that repository — its config
//! written, branches and worktrees added to it — rather than be given one of
//! its own.
//!
//! A [`Bound`] is that end, said to git in git's own terms: while one is
//! held, every `git` this process runs carries the folder in
//! `GIT_CEILING_DIRECTORIES`, and from a folder beneath it git looks no
//! further up than the folders beneath it. Three things follow from how git
//! reads the list, and `tests/it/bounds.rs` holds each:
//!
//! - A folder **beneath** the bound that holds its own `.git` is a repository
//!   as ever, from any depth inside it — a worktree included.
//! - A folder **outside** the bound is not touched by it: a folder a person
//!   adopted, wherever it stands, is read as git reads it.
//! - The bound's **own** folder is never the repository of what is beneath it.
//!
//! Process-wide, like [`crate::repo_lock`]'s slots: the free functions of
//! [`crate::git`] share one handle, and a rule that held for some handles
//! only would be no rule. A folder held more than once — by an engine, and by
//! the process that hosts it — is written once, and stays written until the
//! last holder lets go.

use std::ffi::{OsStr, OsString};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

/// The variable git reads the list from.
pub(crate) const CEILING_ENV: &str = "GIT_CEILING_DIRECTORIES";

/// A folder git is kept under for as long as this is held.
#[derive(Debug)]
pub struct Bound {
    root: PathBuf,
}

/// A folder that cannot be a [`Bound`]: git reads the list as one string,
/// one folder after another, and offers no way to write a path that holds
/// the character between them — or one that is not absolute.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error(
    "git cannot be kept under {}: the list git reads cannot name this path",
    .0.display()
)]
pub struct Unbounded(pub PathBuf);

fn held() -> &'static Mutex<Vec<PathBuf>> {
    static HELD: OnceLock<Mutex<Vec<PathBuf>>> = OnceLock::new();
    HELD.get_or_init(|| Mutex::new(Vec::new()))
}

impl Bound {
    /// Keep git under `root` until the bound drops. The folder is filed
    /// under its real path — the one git compares against — and need not
    /// exist yet.
    pub fn at(root: &Path) -> Result<Self, Unbounded> {
        let root = crate::repo_lock::key_of(
            &std::path::absolute(root).unwrap_or_else(|_| root.to_path_buf()),
        );
        if !root.is_absolute() || std::env::join_paths([&root]).is_err() {
            return Err(Unbounded(root));
        }
        held()
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .push(root.clone());
        Ok(Self { root })
    }

    /// The folder, as git is told it.
    pub fn root(&self) -> &Path {
        &self.root
    }
}

impl Drop for Bound {
    fn drop(&mut self) {
        let mut held = held().lock().unwrap_or_else(|e| e.into_inner());
        if let Some(at) = held.iter().position(|root| *root == self.root) {
            held.swap_remove(at);
        }
    }
}

/// What every `git` child is handed in [`CEILING_ENV`]: the folders held,
/// then whatever the process itself was started with — a person's own list
/// is theirs and is kept. `None` while nothing is held: the child inherits
/// the variable as it stands.
pub(crate) fn ceilings() -> Option<OsString> {
    let held = held().lock().unwrap_or_else(|e| e.into_inner()).clone();
    list(&held, std::env::var_os(CEILING_ENV).as_deref())
}

/// The list itself: each held folder once, in the order first held, before
/// the inherited entries. Ours come first on purpose — git stops resolving
/// links at an empty entry, and a list a person wrote may hold one.
fn list(held: &[PathBuf], inherited: Option<&OsStr>) -> Option<OsString> {
    let mut ours: Vec<PathBuf> = Vec::new();
    for root in held {
        if !ours.contains(root) {
            ours.push(root.clone());
        }
    }
    if ours.is_empty() {
        return None;
    }
    let all = ours
        .iter()
        .cloned()
        .chain(inherited.into_iter().flat_map(std::env::split_paths));
    std::env::join_paths(all)
        .or_else(|_| std::env::join_paths(&ours))
        .ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn paths(list: &OsStr) -> Vec<PathBuf> {
        std::env::split_paths(list).collect()
    }

    #[test]
    fn nothing_held_hands_git_nothing_of_ours() {
        assert_eq!(list(&[], None), None);
        assert_eq!(
            list(&[], Some(OsStr::new("/theirs"))),
            None,
            "the child inherits a person's own list as it stands"
        );
    }

    #[test]
    fn a_folder_held_twice_is_written_once_and_a_persons_own_list_follows_ours() {
        let held = [
            PathBuf::from("/data"),
            PathBuf::from("/other"),
            PathBuf::from("/data"),
        ];
        assert_eq!(
            paths(&list(&held, None).unwrap()),
            [PathBuf::from("/data"), PathBuf::from("/other")]
        );
        assert_eq!(
            paths(&list(&held, Some(OsStr::new("/theirs::/fast"))).unwrap()),
            [
                PathBuf::from("/data"),
                PathBuf::from("/other"),
                PathBuf::from("/theirs"),
                PathBuf::from(""),
                PathBuf::from("/fast"),
            ],
            "ours first, theirs whole — the empty entry that tells git to stop resolving links included"
        );
    }

    #[test]
    fn a_bound_is_in_the_list_while_it_is_held_and_out_of_it_after() {
        let dir = tempfile::tempdir().unwrap();
        let real = dir.path().canonicalize().unwrap();
        let listed = || {
            ceilings()
                .map(|l| paths(&l).contains(&real))
                .unwrap_or(false)
        };
        assert!(!listed());
        let first = Bound::at(dir.path()).unwrap();
        assert_eq!(first.root(), real, "filed under the real path");
        let second = Bound::at(dir.path()).unwrap();
        assert!(listed());
        drop(first);
        assert!(listed(), "held until the last holder lets go");
        drop(second);
        assert!(!listed());
    }

    #[test]
    fn a_folder_that_does_not_exist_yet_is_filed_under_its_real_parent() {
        let dir = tempfile::tempdir().unwrap();
        let bound = Bound::at(&dir.path().join("later")).unwrap();
        assert_eq!(
            bound.root(),
            dir.path().canonicalize().unwrap().join("later")
        );
    }

    #[test]
    fn a_path_the_list_cannot_name_is_refused_and_nothing_is_held() {
        let dir = tempfile::tempdir().unwrap();
        let odd = dir.path().join(
            std::env::join_paths(["a", "b"])
                .unwrap()
                .to_string_lossy()
                .as_ref(),
        );
        let refused = Bound::at(&odd).unwrap_err();
        assert!(
            refused.to_string().contains("cannot name this path"),
            "{refused}"
        );
        assert!(!ceilings()
            .map(|l| l.to_string_lossy().contains("a:b"))
            .unwrap_or(false));
        assert_eq!(
            Bound::at(Path::new("")).unwrap_err(),
            Unbounded(PathBuf::new()),
            "no path at all is no folder"
        );
    }
}
