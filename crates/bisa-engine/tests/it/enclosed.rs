//! A workspace kept inside somebody's repository — a home directory under
//! version control, a checkout that holds a scratch workspace.
//!
//! What the platform makes under its own folder is its own: a new project,
//! the notes' folder and the drawings' each get a repository of their own,
//! and the one above is left exactly as it was — its config, its branches,
//! its worktrees. A folder a person adopts is the other case, and keeps
//! git's own answer.
//!
//! **Every repository here is made by the test inside a `tempfile` directory
//! and dies with it**, the one above included.

use crate::common;
use bisa_core::{OwnerScope, ProjectRoot, Vcs, WorkstreamSource};
use bisa_engine::folder_git::Folder;
use bisa_engine::{drawings, notes, projects, Engine, EngineError};
use bisa_harness::mock::MockAdapter;
use bisa_store::{MemoryKeyStore, NewDrawing, NewNote, NewProject, Workspace};
use std::path::{Path, PathBuf};
use std::process::Command;

/// Raw git, for making the repository above and for reading it back — never
/// through the engine's handle, so nothing the engine holds shapes the answer.
fn raw_git(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git")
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

fn read_above(outer: &Path) -> Above {
    Above {
        config: raw_git(outer, &["config", "--local", "--list"]),
        branches: raw_git(outer, &["branch", "--list"]),
        worktrees: raw_git(outer, &["worktree", "list", "--porcelain"]),
        head: raw_git(outer, &["rev-parse", "HEAD"]),
    }
}

/// `outer/` is somebody's repository, one commit on `trunk`, with their own
/// identity in its config; the workspace stands at `outer/home/.bisa`.
struct Enclosed {
    _dir: tempfile::TempDir,
    outer: PathBuf,
    engine: Engine,
    before: Above,
}

fn enclosed() -> Enclosed {
    let dir = tempfile::tempdir().unwrap();
    let outer = dir.path().canonicalize().unwrap().join("outer");
    let home = outer.join("home/.bisa");
    std::fs::create_dir_all(&home).unwrap();
    std::fs::create_dir_all(outer.join("packages/app")).unwrap();
    raw_git(&outer, &["init", "--quiet", "--initial-branch", "trunk"]);
    raw_git(&outer, &["config", "user.name", "Outer Person"]);
    raw_git(&outer, &["config", "user.email", "outer@example.invalid"]);
    std::fs::write(outer.join("README.md"), "theirs\n").unwrap();
    raw_git(&outer, &["add", "README.md"]);
    raw_git(&outer, &["commit", "--quiet", "-m", "theirs"]);
    let before = read_above(&outer);

    let ws = Workspace::open_with_keystore(&home, Box::new(MemoryKeyStore::default())).unwrap();
    let engine = Engine::start(
        ws,
        common::catalog_with(vec![MockAdapter::default()]),
        common::design_off_config(),
    )
    .unwrap();
    Enclosed {
        _dir: dir,
        outer,
        engine,
        before,
    }
}

fn new_project(slug: &str, source: projects::ProjectSource) -> projects::NewProjectRequest {
    projects::NewProjectRequest {
        new: NewProject::managed(slug).unwrap(),
        source,
        git_config: vec![
            ("user.name".into(), "A Hand".into()),
            ("user.email".into(), "hand@example.test".into()),
        ],
    }
}

#[tokio::test]
async fn a_new_project_is_a_repository_of_its_own_and_the_one_above_is_left_as_it_was() {
    let e = enclosed();
    let inner = e.engine.inner();

    let made = projects::create(inner, new_project("shelf", projects::ProjectSource::New))
        .await
        .expect("create");
    let root = e.engine.workspace().project_root_path(&made.project);
    assert!(root.join(".git").is_dir(), "its own repository");
    assert_eq!(bisa_vcs::git::repo_root(&root).unwrap(), root);
    assert!(made.project.vcs.is_git());
    assert_eq!(
        raw_git(&root, &["config", "--local", "--get", "user.name"]),
        "A Hand",
        "who commits is written in the project's own config"
    );

    // A commit, then a workstream on a new branch: the branch and the
    // worktree are the project's.
    std::fs::write(root.join("README.md"), "ours\n").unwrap();
    bisa_vcs::git::add_all(&root).unwrap();
    bisa_vcs::git::commit(&root, "base", false).unwrap();
    let opened = projects::open_workstream_for(
        inner,
        &made.project,
        projects::WorkstreamRequest {
            goal: None,
            work_item: None,
            label: "oil".into(),
            agent: None,
            source: WorkstreamSource::NewBranch {
                name: Some("feature/oil".into()),
                start: None,
            },
            base: None,
        },
    )
    .await
    .expect("open");
    assert_eq!(opened.workstream.branch(), Some("feature/oil"));
    assert_eq!(
        raw_git(&root, &["branch", "--list", "feature/oil"]),
        "+ feature/oil",
        "the branch is the project's, checked out in its worktree"
    );
    assert_eq!(
        bisa_vcs::git::repo_root(&opened.cwd).unwrap(),
        opened.cwd,
        "the worktree hangs off the project's repository"
    );

    assert_eq!(read_above(&e.outer), e.before);
    e.engine.shutdown().await;
}

#[tokio::test]
async fn the_notes_and_the_drawings_get_repositories_of_their_own() {
    for folder in [Folder::Notes, Folder::Drawings] {
        let e = enclosed();
        let inner = e.engine.inner();
        let root = folder.root(e.engine.workspace().paths());
        // The folder is already there, with no repository of its own — as
        // it is when a record was first written with no engine running, or
        // the folder came back from a backup. Asked there, an unbounded git
        // answers with the repository above.
        std::fs::create_dir_all(&root).unwrap();
        let repo = match folder {
            Folder::Notes => {
                notes::create(
                    inner,
                    NewNote {
                        scope: OwnerScope::Workspace,
                        title: "First".into(),
                        body: "words\n".into(),
                    },
                )
                .unwrap();
                &inner.notes_git
            }
            Folder::Drawings => {
                drawings::create(
                    inner,
                    NewDrawing {
                        scope: OwnerScope::Workspace,
                        title: "First".into(),
                        scene: None,
                    },
                )
                .unwrap();
                &inner.drawings_git
            }
        };
        assert_eq!(
            raw_git(&root, &["rev-parse", "--show-toplevel"]),
            root.display().to_string(),
            "{folder:?}: the first record made the folder's own repository"
        );

        // Nobody is set to commit: the pair in the repository above is not
        // this folder's to borrow.
        match repo.commit(inner, "Records").await {
            Err(EngineError::RepoIdentityUnset { what }) => assert_eq!(what, folder.word()),
            other => panic!("{folder:?}: {other:?}"),
        }
        repo.set_identity(inner, "Ada", "ada@example.com")
            .await
            .unwrap();
        let commit = repo.commit(inner, "Add the first record").await.unwrap();
        assert_eq!(commit.subject, "Add the first record");
        assert_eq!(
            raw_git(&root, &["log", "-1", "--format=%s|%an"]),
            "Add the first record|Ada",
            "{folder:?}: recorded in the folder's own history"
        );

        assert_eq!(read_above(&e.outer), e.before, "{folder:?}");
        e.engine.shutdown().await;
    }
}

#[tokio::test]
async fn an_imported_tree_with_no_repository_is_recorded_as_having_none() {
    let e = enclosed();
    let inner = e.engine.inner();
    let source = tempfile::tempdir().unwrap();
    std::fs::write(source.path().join("notes.txt"), "plain\n").unwrap();

    let made = projects::create(
        inner,
        projects::NewProjectRequest {
            git_config: Vec::new(),
            ..new_project(
                "plain",
                projects::ProjectSource::Import {
                    source: source.path().to_path_buf(),
                },
            )
        },
    )
    .await
    .expect("import");
    let root = e.engine.workspace().project_root_path(&made.project);
    assert!(root.join("notes.txt").is_file());
    assert!(
        matches!(made.project.vcs, Vcs::None),
        "the repository above is not this project's: {:?}",
        made.project.vcs
    );
    assert!(
        !bisa_vcs::git::is_repo(&root),
        "and git, run in its tree, finds none"
    );

    assert_eq!(read_above(&e.outer), e.before);
    e.engine.shutdown().await;
}

#[tokio::test]
async fn a_folder_a_person_adopts_keeps_gits_own_answer() {
    let e = enclosed();
    let inner = e.engine.inner();
    let theirs = e.outer.join("packages/app");

    let made = projects::create(
        inner,
        projects::NewProjectRequest {
            new: NewProject {
                root: ProjectRoot::External {
                    path: theirs.display().to_string(),
                },
                ..NewProject::managed("app").unwrap()
            },
            source: projects::ProjectSource::Adopt,
            git_config: Vec::new(),
        },
    )
    .await
    .expect("adopt");
    match &made.project.vcs {
        Vcs::Git { default_branch, .. } => assert_eq!(
            default_branch, "trunk",
            "a folder inside a larger repository is inside it — they chose it"
        ),
        other => panic!("{other:?}"),
    }
    assert!(!theirs.join(".git").exists(), "adopt writes nothing");

    assert_eq!(read_above(&e.outer), e.before);
    e.engine.shutdown().await;
}
