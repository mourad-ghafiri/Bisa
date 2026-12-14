//! A workspace kept inside somebody's repository, through the binary — a
//! home directory under version control, a checkout that holds a scratch
//! workspace: the journey's own folder is made a repository, with the
//! workspace's data folder beneath it.
//!
//! What the platform makes there is its own. A new project is a repository
//! of its own, who commits is written in *its* config, a workstream's branch
//! and worktree are *its* branch and worktree; an imported plain folder
//! stays plain, and the reads a command makes with no engine say so. The
//! repository above is read back at the end and is exactly as it was.
//!
//! Every repository is made in the journey's folder and dies with it.

use super::sealed::Sealed;
use std::path::{Path, PathBuf};

const COMMITTER: &str = "A Journey <journey@example.test>";

/// Raw git, for making the repository above and reading it back — with no
/// list of folders to stop at, so the answer is git's own.
fn git(dir: &Path, args: &[&str]) -> String {
    let out = std::process::Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(args)
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env_remove("GIT_CEILING_DIRECTORIES")
        .output()
        .expect("spawn git");
    assert!(
        out.status.success(),
        "git {args:?} in {}: {}",
        dir.display(),
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8_lossy(&out.stdout).trim().to_string()
}

/// Everything of the repository above that a project adopting it would move.
#[derive(Debug, PartialEq)]
struct Above {
    config: String,
    branches: String,
    worktrees: String,
    head: String,
}

fn read_above(above: &Path) -> Above {
    Above {
        config: git(above, &["config", "--local", "--list"]),
        branches: git(above, &["branch", "--list"]),
        worktrees: git(above, &["worktree", "list", "--porcelain"]),
        head: git(above, &["rev-parse", "HEAD"]),
    }
}

fn id_of(made: &serde_json::Value) -> String {
    made["project"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("the project: {made}"))
        .to_string()
}

fn tree_of(made: &serde_json::Value) -> PathBuf {
    PathBuf::from(made["path"].as_str().expect("its tree"))
        .canonicalize()
        .expect("the tree, on disk")
}

#[test]
fn what_the_platform_makes_is_its_own_and_the_repository_above_is_left_as_it_was() {
    let mut ws = Sealed::bare();
    let above = ws
        .data()
        .parent()
        .expect("the journey's folder")
        .canonicalize()
        .expect("on disk");
    git(&above, &["init", "--quiet", "--initial-branch", "trunk"]);
    git(&above, &["config", "user.name", "Somebody Else"]);
    git(&above, &["config", "user.email", "else@example.test"]);
    std::fs::write(above.join("README.md"), "theirs\n").expect("their file");
    git(&above, &["add", "README.md"]);
    git(&above, &["commit", "--quiet", "-m", "theirs"]);
    let before = read_above(&above);

    // With no node — the command's own engine: a new project is a
    // repository of its own, and who commits is written in its config.
    let made = ws.json(&["project", "new", "shelf", "--committer", COMMITTER]);
    let (shelf, tree) = (id_of(&made), tree_of(&made));
    assert_eq!(
        git(&tree, &["rev-parse", "--show-toplevel"]),
        tree.display().to_string(),
        "the project's tree is the top of its own repository"
    );
    assert_eq!(
        git(&tree, &["config", "--local", "--get", "user.name"]),
        "A Journey"
    );
    std::fs::write(tree.join("plan.md"), "measure twice\n").expect("a file");
    ws.ok(&[
        "project", "commit", &shelf, "-m", "the plan", "--path", "plan.md",
    ]);
    assert_eq!(
        git(&tree, &["log", "-1", "--format=%s|%an"]),
        "the plan|A Journey",
        "recorded in the project's own history"
    );

    // An imported plain folder stays plain: the repository above is not its
    // repository, and a read the command makes with no engine says so.
    let folder = ws
        .file("readme.md", "what the box holds\n")
        .parent()
        .expect("the journey's files")
        .to_path_buf();
    let imported = ws.json(&[
        "project",
        "import",
        &folder.to_string_lossy(),
        "--slug",
        "box",
        "--publish",
        "manual",
    ]);
    assert_eq!(
        imported["project"]["vcs"]["type"], "none",
        "no repository of its own, so none: {imported}"
    );
    let refused = ws.refused(&["project", "files", &id_of(&imported)]);
    assert!(
        refused.contains("is not a git repository"),
        "the repository above is never listed as the project's: {refused}"
    );

    // While a node runs: a workstream on a new branch is a branch and a
    // worktree of the project's repository.
    ws.start();
    let opened = ws.json(&["workstream", "open", &shelf, "--from", "new:feature/oil"]);
    let checkout = PathBuf::from(opened["path"].as_str().expect("its checkout"))
        .canonicalize()
        .expect("the checkout, on disk");
    assert_eq!(
        git(&tree, &["branch", "--list", "feature/oil"]),
        "+ feature/oil",
        "{opened}"
    );
    assert_eq!(
        git(&checkout, &["rev-parse", "--show-toplevel"]),
        checkout.display().to_string(),
    );
    ws.stop();

    assert_eq!(read_above(&above), before);
}
