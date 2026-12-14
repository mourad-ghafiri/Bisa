//! Where git stops looking: a [`Bound`] against real repositories.
//!
//! **Every repository here is made by the test inside a `tempfile` directory
//! and dies with it** — the one "above", standing where a home directory
//! under version control or a checkout that holds a workspace would stand,
//! included. Each test bounds a folder of its own, so the tests can share
//! the process's one list.

use std::path::Path;
use std::process::Command;

use bisa_vcs::{git, Bound, VcsError};

/// Raw git, for what the crate does not expose and for reading what it did
/// independently of it — never through the crate's own handle, so a bound
/// held by the test does not shape the answer.
fn raw_git(dir: &Path, args: &[&str]) -> Option<String> {
    let out = Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(args)
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env_remove("GIT_CEILING_DIRECTORIES")
        .output()
        .expect("spawn git");
    out.status
        .success()
        .then(|| String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// A repository "above": `outer/`, with `outer/data/` standing where a
/// workspace's folder would and `outer/packages/app/` beside it.
struct Above {
    _dir: tempfile::TempDir,
    outer: std::path::PathBuf,
    data: std::path::PathBuf,
}

fn above() -> Above {
    let dir = tempfile::tempdir().unwrap();
    let outer = dir.path().canonicalize().unwrap().join("outer");
    let data = outer.join("data");
    std::fs::create_dir_all(data.join("notes/deep")).unwrap();
    std::fs::create_dir_all(data.join("drawings")).unwrap();
    std::fs::create_dir_all(outer.join("packages/app")).unwrap();
    raw_git(&outer, &["init", "--quiet"]).expect("the repository above");
    Above {
        _dir: dir,
        outer,
        data,
    }
}

#[test]
fn a_folder_beneath_a_bound_is_not_part_of_the_repository_above_it() {
    let a = above();
    let notes = a.data.join("notes");
    assert!(
        git::is_repo(&notes),
        "git's own answer, unbounded: the first `.git` above answers"
    );

    let bound = Bound::at(&a.data).unwrap();
    assert!(!git::is_repo(&notes));
    assert!(!git::is_repo(&notes.join("deep")), "at any depth");
    assert!(
        matches!(git::default_branch(&notes), Err(VcsError::NotARepository(p)) if p == notes),
        "and a call that needs one says so, by name"
    );

    // What is made there is its own, and the one above hears nothing of it.
    git::init(&notes).unwrap();
    assert!(notes.join(".git").is_dir());
    assert_eq!(git::repo_root(&notes.join("deep")).unwrap(), notes);
    git::set_local_identity(&notes, "Ada", "ada@example.com").unwrap();
    assert_eq!(
        raw_git(&notes, &["config", "--local", "--get", "user.name"]).as_deref(),
        Some("Ada")
    );
    assert_eq!(
        raw_git(&a.outer, &["config", "--local", "--get", "user.name"]),
        None,
        "the repository above was not written to"
    );

    let drawings = a.data.join("drawings");
    assert!(!git::is_repo(&drawings));
    drop(bound);
    assert!(git::is_repo(&drawings), "the bound lifts with its holder");
}

#[test]
fn a_folder_outside_the_bound_is_read_as_git_reads_it() {
    let a = above();
    let app = a.outer.join("packages/app");
    let _bound = Bound::at(&a.data).unwrap();
    assert!(
        git::is_repo(&app),
        "a folder a person points at, inside a larger repository, is inside it"
    );
    assert_eq!(git::repo_root(&app).unwrap(), a.outer);
    assert!(git::is_repo(&a.outer));
}

#[test]
fn a_repository_at_the_bounds_own_folder_is_not_the_one_of_what_is_beneath() {
    let a = above();
    raw_git(&a.data, &["init", "--quiet"]).expect("a repository at the bound itself");
    let _bound = Bound::at(&a.data).unwrap();
    assert!(!git::is_repo(&a.data.join("notes")));
    assert!(
        git::is_repo(&a.data),
        "git never excludes the folder it is run in"
    );
}

#[test]
fn a_repository_and_its_worktree_beneath_a_bound_are_found_from_any_depth() {
    let a = above();
    let tree = a.data.join("projects/shelf/tree");
    let side = a.data.join("projects/shelf/workstreams/side");
    std::fs::create_dir_all(tree.join("src/deep")).unwrap();
    let _bound = Bound::at(&a.data).unwrap();

    git::init(&tree).unwrap();
    raw_git(
        &tree,
        &[
            "-c",
            "user.name=Ada",
            "-c",
            "user.email=ada@example.com",
            "commit",
            "--quiet",
            "--allow-empty",
            "-m",
            "base",
        ],
    )
    .expect("a first commit");
    assert_eq!(git::repo_root(&tree.join("src/deep")).unwrap(), tree);

    git::worktree_add(&tree, &side, "side", "HEAD").unwrap();
    std::fs::create_dir_all(side.join("src")).unwrap();
    assert_eq!(git::repo_root(&side.join("src")).unwrap(), side);
    assert_eq!(
        raw_git(&a.outer, &["worktree", "list", "--porcelain"])
            .unwrap()
            .lines()
            .filter(|l| l.starts_with("worktree "))
            .count(),
        1,
        "the repository above gained no worktree"
    );
    assert_eq!(
        raw_git(&a.outer, &["branch", "--list", "side"]).as_deref(),
        Some(""),
        "and no branch"
    );
}

#[test]
fn a_bound_whose_folder_is_gone_leaves_the_others_standing() {
    let a = above();
    let gone = tempfile::tempdir().unwrap();
    let _stale = Bound::at(gone.path()).unwrap();
    drop(gone);
    let _bound = Bound::at(&a.data).unwrap();
    assert!(!git::is_repo(&a.data.join("notes")));
    assert!(git::is_repo(&a.outer.join("packages/app")));
}
