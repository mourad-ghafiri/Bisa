//! Loose files (ide/03 §Loose files): a file anywhere on this machine — dropped
//! from the file manager or picked in the open dialog — read and saved back by
//! its absolute path, under no project, goal or group.
//!
//! **A machine capability, so it is the shell's** (ide/01): the node may hold
//! any capability whose blast radius is the workspace, and a file at an
//! arbitrary path is the machine's. The node keeps its three scopes and never
//! learns an absolute path; the webview names one here, as it always has for
//! *Reveal*. The shell writes as the person would with any editor — nothing
//! here is narrower than their account, and nothing is wider.
//!
//! **The same rules the node's editor route keeps**, byte for byte, so one
//! document behaves one way whichever side reads it: a NUL byte or invalid
//! UTF-8 is binary and carries no text; above [`REFUSE_BYTES`] the read is
//! refused with the size; above [`EDITABLE_BYTES`] it opens read-only; the
//! `hash` is sha256 of the bytes served, and a save is **compare-and-swap,
//! never last-write-wins** — no hash creates and refuses an existing path, a
//! hash that no longer matches is a conflict carrying the current text, and
//! the write is atomic (a temp file beside the target, renamed over it).
//!
//! No watcher and no language server follow a loose file: those are a root's.
//!
//! **A look before an offer** (ide/17 §The handler): [`look`] says what a path
//! on this machine *is* — a file, a folder, something else, not there —
//! without opening it, with `~` read from the person's home, so a path a
//! terminal printed is offered only the acts that will work: a folder is
//! revealed and never handed to the editor, a path that is not there is said
//! as that. It reads no content, and it tells the webview nothing
//! [`read_loose`] would not: the same machine capability, the same hand.
//!
//! **The bytes for a renderer** (ide/03 §Rendered documents): a picture, a
//! PDF, a recording outside every root is drawn as a root's is, so
//! [`read_loose_raw`] hands the file's bytes as they are — never text, never
//! sniffed — under the node's own bound for a rendering
//! ([`RENDER_REFUSE_BYTES`], its `RAW_REFUSE_BYTES`): the stat's word first,
//! so a file past the bound costs no read, then a read that stops one byte
//! past it, so nothing larger is ever held. A regular file only: a pipe or a
//! device has no end to wait for. The refusals are [`read_loose`]'s, tagged
//! the same way.

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

/// Editable to here, read-only to the refusal — the node's `ide.rs` numbers.
pub const EDITABLE_BYTES: u64 = 2 * 1024 * 1024;
pub const REFUSE_BYTES: u64 = 20 * 1024 * 1024;

/// A rendering's bound — the node's `RAW_REFUSE_BYTES` (`engine::ide::files`),
/// above which `GET /ide/raw` answers 413.
pub const RENDER_REFUSE_BYTES: u64 = 256 * 1024 * 1024;

/// One file for the editor, in the shape `GET /ide/file` answers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct LooseFile {
    /// The canonical absolute path — what a save names.
    pub path: String,
    pub name: String,
    pub size: u64,
    pub binary: bool,
    pub truncated: bool,
    /// Within the editable size; above it the editor opens read-only.
    pub editable: bool,
    /// The text, when the file is text and within the cap.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    /// sha256 of the served bytes — the `base_hash` a save must carry.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hash: Option<String>,
}

/// A save that landed, in the shape `PUT /ide/file` answers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct LooseWritten {
    pub path: String,
    pub hash: String,
    pub created: bool,
}

/// Why a read or a write did not happen. Tagged, so the webview raises the
/// same errors the node's routes would: a conflict with the current text
/// (409), a file that is not there (404), a file past the bound with its
/// size and the bound (413 — the editor says both and offers *Reveal*),
/// anything else refused (400).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum LooseError {
    Missing {
        message: String,
    },
    Refused {
        message: String,
    },
    TooLarge {
        message: String,
        size: u64,
        limit: u64,
    },
    Conflict {
        message: String,
        current_hash: String,
        current_text: String,
    },
}

impl LooseError {
    fn refused(message: impl Into<String>) -> Self {
        LooseError::Refused {
            message: message.into(),
        }
    }
}

/// sha256 hex of some bytes — the node's `content_hash`, so a hash from one
/// side is a hash on the other.
pub fn content_hash(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

/// The absolute path a caller named, or the refusal. Relative paths are
/// refused rather than resolved: the shell has no working directory a person
/// could mean.
fn absolute(path: &str) -> Result<PathBuf, LooseError> {
    let given = Path::new(path);
    if path.trim().is_empty() {
        return Err(LooseError::refused("a path is needed"));
    }
    if !given.is_absolute() {
        return Err(LooseError::refused(format!(
            "{path} is not an absolute path"
        )));
    }
    Ok(given.to_path_buf())
}

/// Where the file a caller named really is, and what its metadata says — or
/// the refusal every read starts with: a relative path, one that is not
/// there, one that cannot be reached, a folder.
fn file_at(path: &str) -> Result<(PathBuf, std::fs::Metadata), LooseError> {
    let given = absolute(path)?;
    let canonical = given.canonicalize().map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            LooseError::Missing {
                message: format!("no such file: {path}"),
            }
        } else {
            LooseError::refused(format!("cannot read {path}: {e}"))
        }
    })?;
    let meta = std::fs::metadata(&canonical)
        .map_err(|e| LooseError::refused(format!("cannot read {path}: {e}")))?;
    if meta.is_dir() {
        return Err(LooseError::refused(format!(
            "{path} is a folder, not a file"
        )));
    }
    Ok((canonical, meta))
}

/// Read one file for the editor.
pub fn read_loose(path: &str) -> Result<LooseFile, LooseError> {
    let (canonical, meta) = file_at(path)?;
    let size = meta.len();
    if size > REFUSE_BYTES {
        return Err(LooseError::TooLarge {
            message: format!("{path} is {size} bytes; the editor stops at {REFUSE_BYTES}"),
            size,
            limit: REFUSE_BYTES,
        });
    }
    let name = canonical
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let mut buf = Vec::new();
    // One byte past the cap is how we learn we hit it — the stat's length lies
    // for anything the kernel synthesizes.
    std::fs::File::open(&canonical)
        .map_err(|e| LooseError::refused(format!("cannot read {path}: {e}")))?
        .take(REFUSE_BYTES + 1)
        .read_to_end(&mut buf)
        .map_err(|e| LooseError::refused(format!("cannot read {path}: {e}")))?;
    let mut truncated = buf.len() as u64 > REFUSE_BYTES;
    buf.truncate(REFUSE_BYTES as usize);
    let size = size.max(buf.len() as u64);
    let shown = canonical.to_string_lossy().into_owned();
    let binary = LooseFile {
        path: shown.clone(),
        name: name.clone(),
        size,
        binary: true,
        truncated: false,
        editable: false,
        text: None,
        hash: None,
    };
    // A NUL byte is the one tell that costs nothing and is never wrong about text.
    if buf.contains(&0) {
        return Ok(binary);
    }
    let text = match std::str::from_utf8(&buf) {
        Ok(s) => s.to_owned(),
        // `error_len: None` means the bytes end mid-character: text, cut short.
        Err(e) if e.error_len().is_none() => {
            truncated = true;
            String::from_utf8_lossy(&buf[..e.valid_up_to()]).into_owned()
        }
        Err(_) => return Ok(binary),
    };
    let hash = if truncated {
        None
    } else {
        Some(content_hash(&buf))
    };
    Ok(LooseFile {
        path: shown,
        name,
        size,
        binary: false,
        truncated,
        editable: !truncated && size <= EDITABLE_BYTES,
        text: Some(text),
        hash,
    })
}

/// Every byte of `reader`, or `None` when it holds more than `limit`. One
/// byte past the bound is how that is learnt — the stat's length lies for
/// anything the kernel synthesizes, and a file may grow between the stat and
/// the read — so nothing past the bound is ever held. `expected` is the room
/// made up front, never more than the bound.
fn read_within(reader: impl Read, limit: u64, expected: u64) -> std::io::Result<Option<Vec<u8>>> {
    let mut buf = Vec::with_capacity(expected.min(limit) as usize);
    reader.take(limit.saturating_add(1)).read_to_end(&mut buf)?;
    Ok((buf.len() as u64 <= limit).then_some(buf))
}

/// The size a refusal says: the stat's — unless the read ran past a stat
/// that was within the bound, and then one thing was learnt: more than the
/// bound.
fn size_past(stat: u64, limit: u64) -> u64 {
    stat.max(limit.saturating_add(1))
}

/// One file's bytes as they are, at most `limit` of them.
fn read_raw_within(path: &str, limit: u64) -> Result<Vec<u8>, LooseError> {
    let (canonical, meta) = file_at(path)?;
    // What a renderer draws is a regular file: a pipe or a device has no end to wait for.
    if !meta.is_file() {
        return Err(LooseError::refused(format!("{path} is not a regular file")));
    }
    let size = meta.len();
    // The stat's word first: a file past the bound costs no read.
    let within = if size > limit {
        None
    } else {
        let file = std::fs::File::open(&canonical)
            .map_err(|e| LooseError::refused(format!("cannot read {path}: {e}")))?;
        read_within(file, limit, size)
            .map_err(|e| LooseError::refused(format!("cannot read {path}: {e}")))?
    };
    within.ok_or_else(|| {
        let size = size_past(size, limit);
        LooseError::TooLarge {
            message: format!("{path} is {size} bytes; a rendering stops at {limit}"),
            size,
            limit,
        }
    })
}

/// Read one file's bytes for a renderer — a picture, a PDF, a recording —
/// under the node's bound for one ([`RENDER_REFUSE_BYTES`]).
pub fn read_loose_raw(path: &str) -> Result<Vec<u8>, LooseError> {
    read_raw_within(path, RENDER_REFUSE_BYTES)
}

/// What a path on this machine is, as far as its metadata says.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PathKind {
    /// A regular file — or a link to one: what the editor reads.
    File,
    /// A directory — or a link to one: revealed, never opened as a document.
    Folder,
    /// There, and neither: a socket, a device — or something this account
    /// is not allowed to look at.
    Other,
    /// Not there, or not a path the shell can read from: a relative one, a
    /// `~` with no home to read it from.
    Missing,
}

/// One path looked at: the absolute path it names — `~` read from the home —
/// and what is there. A path the shell could not make absolute comes back as
/// it was given, [`PathKind::Missing`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Looked {
    pub path: String,
    pub kind: PathKind,
}

/// How many paths one call looks at: a click's few readings, never a scan.
pub const LOOK_AT_MOST: usize = 16;

/// The absolute path some words name, with `~` and `~/…` read from `home`;
/// `None` for a relative path — the shell has no working directory a person
/// could mean — or a `~` with no home to read it from.
fn expanded(path: &str, home: Option<&Path>) -> Option<PathBuf> {
    if path == "~" {
        return home.map(Path::to_path_buf);
    }
    if let Some(rest) = path.strip_prefix("~/") {
        // Never an absolute tail: `~//etc` is under the home, not `/etc`.
        return home.map(|h| h.join(rest.trim_start_matches('/')));
    }
    let given = Path::new(path);
    given.is_absolute().then(|| given.to_path_buf())
}

/// Look at one path: what it is, and the absolute path it names. Nothing is
/// opened and nothing is read; a link is followed, as a read would follow it.
pub fn look(path: &str, home: Option<&Path>) -> Looked {
    let Some(full) = expanded(path, home) else {
        return Looked {
            path: path.to_string(),
            kind: PathKind::Missing,
        };
    };
    let kind = match std::fs::metadata(&full) {
        Ok(meta) if meta.is_file() => PathKind::File,
        Ok(meta) if meta.is_dir() => PathKind::Folder,
        Ok(_) => PathKind::Other,
        // Something may be there; this account cannot say what.
        Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied => PathKind::Other,
        Err(_) => PathKind::Missing,
    };
    Looked {
        path: full.to_string_lossy().into_owned(),
        kind,
    }
}

static WRITE_SEQ: AtomicU64 = AtomicU64::new(0);

/// Write bytes beside the target and rename over it, so a reader never sees
/// half a save. The temp file goes with a failure.
fn write_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let name = path
        .file_name()
        .ok_or_else(|| std::io::Error::other("a path with no file name"))?;
    let mut tmp_name = name.to_os_string();
    tmp_name.push(format!(
        ".tmp.{}.{}",
        std::process::id(),
        WRITE_SEQ.fetch_add(1, Ordering::Relaxed)
    ));
    let tmp = path.with_file_name(tmp_name);
    let result = (|| {
        let mut f = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        std::fs::rename(&tmp, path)
    })();
    if result.is_err() {
        // The temp file the failed save left: removed, and said when it
        // could not be — never silently left behind.
        // LCOV_EXCL_START a temp file that cannot be removed; disk
        if let Err(e) = std::fs::remove_file(&tmp) {
            if e.kind() != std::io::ErrorKind::NotFound {
                tracing::debug!("a temp file was left behind at {}: {e}", tmp.display());
            }
        }
        // LCOV_EXCL_STOP
    }
    result
}

/// Save `text` at `path`, guarded by the hash of what was read — the node's
/// `write_file` rule, verbatim: `base_hash: None` creates and refuses an
/// existing path; `Some` refuses unless the file's current bytes hash to it.
pub fn write_loose(
    path: &str,
    text: &str,
    base_hash: Option<&str>,
) -> Result<LooseWritten, LooseError> {
    let given = absolute(path)?;
    let Some(name) = given.file_name().map(|n| n.to_os_string()) else {
        return Err(LooseError::refused(format!("{path} names no file")));
    };
    // The folder must be there already: a save dialog only offers such paths,
    // and a drop came from one. Canonical, so a symlinked folder is written
    // where it really is and the answer names that place.
    let parent = given
        .parent()
        .ok_or_else(|| LooseError::refused(format!("{path} has no folder")))?
        .canonicalize()
        .map_err(|e| LooseError::refused(format!("cannot save {path}: its folder: {e}")))?;
    let target = parent.join(&name);
    if target.is_dir() {
        return Err(LooseError::refused(format!("{path} is a folder")));
    }
    let existing = match std::fs::read(&target) {
        Ok(bytes) => Some(bytes),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => None,
        Err(e) => return Err(LooseError::refused(format!("cannot save {path}: {e}"))),
    };
    let shown = target.to_string_lossy().into_owned();
    match (base_hash, &existing) {
        (None, Some(_)) => {
            return Err(LooseError::refused(format!(
                "{shown} already exists; send the base_hash of what you read to overwrite it"
            )))
        }
        (Some(base), Some(bytes)) => {
            let current_hash = content_hash(bytes);
            if current_hash != base {
                return Err(LooseError::Conflict {
                    message: format!("{shown} changed since you read it"),
                    current_hash,
                    current_text: String::from_utf8_lossy(bytes).into_owned(),
                });
            }
        }
        (Some(_), None) => {
            return Err(LooseError::Conflict {
                message: format!("{shown} is no longer there"),
                current_hash: String::new(),
                current_text: String::new(),
            })
        }
        (None, None) => {}
    }
    write_atomic(&target, text.as_bytes())
        .map_err(|e| LooseError::refused(format!("cannot save {shown}: {e}")))?;
    Ok(LooseWritten {
        path: shown,
        hash: content_hash(text.as_bytes()),
        created: existing.is_none(),
    })
}

/// `read_loose`, as the webview calls it.
#[tauri::command]
pub fn read_loose_file(path: String) -> Result<LooseFile, LooseError> {
    read_loose(&path)
}

/// `write_loose`, as the webview calls it.
#[tauri::command]
pub fn write_loose_file(
    path: String,
    text: String,
    base_hash: Option<String>,
) -> Result<LooseWritten, LooseError> {
    write_loose(&path, &text, base_hash.as_deref())
}

/// `read_loose_raw`, as the webview calls it: the bytes as a raw reply, never
/// JSON, and read off the main thread (`async` on a plain function runs it on
/// the runtime's pool) — a recording may be a quarter of a gigabyte.
#[tauri::command(async)] // LCOV_EXCL_LINE: the macro's own wrapper is counted on this line and runs under the app's invoke alone; the function is tested below
pub fn read_loose_raw_file(path: String) -> Result<tauri::ipc::Response, LooseError> {
    read_loose_raw(&path).map(tauri::ipc::Response::new)
}

/// [`look`] at a click's few paths, as the webview calls it: each answered in
/// the order given, at most [`LOOK_AT_MOST`] of them, `~` read from the
/// person's home.
#[tauri::command]
pub fn look_at_paths(paths: Vec<String>) -> Vec<Looked> {
    let home = dirs::home_dir();
    paths
        .iter()
        .take(LOOK_AT_MOST)
        .map(|path| look(path, home.as_deref()))
        .collect()
}

// LCOV_EXCL_START the system's drag pasteboard; out by decision
/// The files the drag that just ended carried, by absolute path.
///
/// The window keeps HTML5 drops (`dragDropEnabled: false` — the composer's
/// attachments and the workflow palette depend on the DOM seeing them), and
/// the DOM's `File` has bytes and no path. On macOS the drag pasteboard still
/// holds the dropped file URLs when the DOM's `drop` fires, so the webview
/// asks here and pairs the names (`dropModel.pathsForDrop`). Elsewhere the
/// answer is empty and the workbench points at *Open file…*.
#[tauri::command]
pub fn dropped_paths() -> Vec<String> {
    drag_pasteboard_paths()
}
// LCOV_EXCL_STOP

// LCOV_EXCL_START the system's drag pasteboard; out by decision
#[cfg(target_os = "macos")]
fn drag_pasteboard_paths() -> Vec<String> {
    use objc2::msg_send;
    use objc2::rc::Retained;
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::{NSArray, NSString, NSURL};

    let Some(cls) = AnyClass::get(c"NSPasteboard") else {
        return Vec::new();
    };
    // `NSPasteboardNameDrag`: the pasteboard every drag writes to.
    let name = NSString::from_str("Apple CFPasteboard drag");
    let board: Option<Retained<AnyObject>> = unsafe { msg_send![cls, pasteboardWithName: &*name] };
    let Some(board) = board else {
        return Vec::new();
    };
    let items: Option<Retained<NSArray<AnyObject>>> =
        unsafe { msg_send![&*board, pasteboardItems] };
    let Some(items) = items else {
        return Vec::new();
    };
    let file_url = NSString::from_str("public.file-url");
    let mut out = Vec::new();
    for item in items.iter() {
        let url: Option<Retained<NSString>> =
            unsafe { msg_send![&*item, stringForType: &*file_url] };
        let Some(url) = url else { continue };
        // `NSURL` decodes the file URL — percent escapes, `file://localhost/`.
        let Some(parsed) = NSURL::URLWithString(&url) else {
            continue;
        };
        if let Some(path) = parsed.path() {
            out.push(path.to_string());
        }
    }
    out
}
// LCOV_EXCL_STOP

#[cfg(not(target_os = "macos"))]
fn drag_pasteboard_paths() -> Vec<String> {
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir() -> tempfile::TempDir {
        tempfile::tempdir().unwrap()
    }

    #[test]
    fn a_read_carries_the_text_its_hash_and_the_canonical_path() {
        let d = dir();
        let p = d.path().join("notes.txt");
        std::fs::write(&p, "hello\n").unwrap();
        let f = read_loose(p.to_str().unwrap()).unwrap();
        assert_eq!(f.text.as_deref(), Some("hello\n"));
        assert_eq!(f.hash.as_deref(), Some(content_hash(b"hello\n").as_str()));
        assert_eq!(f.name, "notes.txt");
        assert!(f.editable && !f.binary && !f.truncated);
        assert_eq!(f.size, 6);
        assert_eq!(f.path, p.canonicalize().unwrap().to_string_lossy());
    }

    #[test]
    fn a_relative_path_a_folder_and_a_missing_file_are_each_refused_by_name() {
        let d = dir();
        assert!(matches!(
            read_loose("notes.txt"),
            Err(LooseError::Refused { .. })
        ));
        assert!(matches!(read_loose(""), Err(LooseError::Refused { .. })));
        assert!(
            matches!(read_loose(d.path().to_str().unwrap()), Err(LooseError::Refused { message }) if message.contains("folder"))
        );
        let gone = d.path().join("gone.txt");
        assert!(matches!(
            read_loose(gone.to_str().unwrap()),
            Err(LooseError::Missing { .. })
        ));
    }

    #[test]
    fn a_binary_file_carries_no_text_and_no_hash_and_a_large_one_opens_read_only() {
        let d = dir();
        let bin = d.path().join("a.bin");
        std::fs::write(&bin, b"ab\0cd").unwrap();
        let f = read_loose(bin.to_str().unwrap()).unwrap();
        assert!(f.binary && !f.editable && f.text.is_none() && f.hash.is_none());
        // Real text, one byte over the line — a `set_len` hole would be NUL
        // bytes, which the reader rightly calls binary.
        let big = d.path().join("big.txt");
        std::fs::write(&big, vec![b'a'; EDITABLE_BYTES as usize + 1]).unwrap();
        let f = read_loose(big.to_str().unwrap()).unwrap();
        assert!(!f.binary && !f.truncated, "text, and all of it read");
        assert!(
            !f.editable,
            "above the editable size the editor is read-only"
        );
        assert!(f.hash.is_some(), "still a hash: the bytes were all read");
    }

    /// A file past the bound is refused with its size and the bound, tagged,
    /// so the editor says both and offers *Reveal* — as it does for the
    /// node's own 413. A `set_len` past the bound makes a sparse file that
    /// costs no disk.
    #[test]
    fn a_file_past_the_bound_is_refused_with_its_size_and_the_bound() {
        let d = dir();
        let huge = d.path().join("huge.txt");
        let file = std::fs::File::create(&huge).unwrap();
        file.set_len(REFUSE_BYTES + 7).unwrap();
        drop(file);
        let refused = read_loose(huge.to_str().unwrap()).expect_err("past the bound");
        match &refused {
            LooseError::TooLarge {
                message,
                size,
                limit,
            } => {
                assert_eq!(*size, REFUSE_BYTES + 7);
                assert_eq!(*limit, REFUSE_BYTES);
                assert!(message.contains("huge.txt"), "{message}");
            }
            other => panic!("{other:?}"),
        }
        let json = serde_json::to_value(&refused).unwrap();
        assert_eq!(json["kind"], "too_large");
        assert_eq!(json["limit"], REFUSE_BYTES);
    }

    #[test]
    fn a_save_is_compare_and_swap_and_a_conflict_carries_the_current_text() {
        let d = dir();
        let p = d.path().join("a.txt");
        let path = p.to_str().unwrap();
        let w = write_loose(path, "one", None).unwrap();
        assert!(w.created);
        assert_eq!(std::fs::read_to_string(&p).unwrap(), "one");
        // A create over an existing file is refused, never a clobber.
        assert!(
            matches!(write_loose(path, "x", None), Err(LooseError::Refused { message }) if message.contains("already exists"))
        );
        // The right hash writes; the same file read back carries the new hash.
        let w2 = write_loose(path, "two", Some(&w.hash)).unwrap();
        assert!(!w2.created);
        assert_eq!(
            read_loose(path).unwrap().hash.as_deref(),
            Some(w2.hash.as_str())
        );
        // A stale hash is a conflict with what is there now.
        match write_loose(path, "three", Some(&w.hash)) {
            Err(LooseError::Conflict {
                current_hash,
                current_text,
                ..
            }) => {
                assert_eq!(current_text, "two");
                assert_eq!(current_hash, w2.hash);
            }
            other => panic!("{other:?}"),
        }
        assert_eq!(std::fs::read_to_string(&p).unwrap(), "two", "nothing moved");
        // A hash for a file that is gone is a conflict too — not a create.
        std::fs::remove_file(&p).unwrap();
        assert!(matches!(
            write_loose(path, "four", Some(&w2.hash)),
            Err(LooseError::Conflict { .. })
        ));
        assert!(!p.exists());
    }

    #[test]
    fn a_save_needs_its_folder_and_leaves_no_temp_file_behind() {
        let d = dir();
        let nowhere = d.path().join("missing").join("a.txt");
        assert!(matches!(
            write_loose(nowhere.to_str().unwrap(), "x", None),
            Err(LooseError::Refused { .. })
        ));
        let p = d.path().join("b.txt");
        write_loose(p.to_str().unwrap(), "x", None).unwrap();
        let names: Vec<String> = std::fs::read_dir(d.path())
            .unwrap()
            .flatten()
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .collect();
        assert_eq!(names, vec!["b.txt".to_string()]);
        assert!(
            matches!(
                write_loose(d.path().to_str().unwrap(), "x", None),
                Err(LooseError::Refused { .. })
            ),
            "a folder is not a file to save"
        );
    }

    /// A look says what a path is without reading it: a file, a folder,
    /// something else, not there — a link followed, a trailing slash kept.
    #[test]
    fn a_look_says_a_file_a_folder_something_else_or_not_there() {
        use std::os::unix::fs::PermissionsExt as _;
        let d = dir();
        let file = d.path().join("notes.txt");
        std::fs::write(&file, "hello").unwrap();
        let folder = d.path().join("docs");
        std::fs::create_dir(&folder).unwrap();
        let shown = |p: &Path| p.to_string_lossy().into_owned();
        assert_eq!(
            look(&shown(&file), None),
            Looked {
                path: shown(&file),
                kind: PathKind::File
            }
        );
        assert_eq!(look(&shown(&folder), None).kind, PathKind::Folder);
        let slashed = format!("{}/", folder.display());
        assert_eq!(
            look(&slashed, None),
            Looked {
                path: slashed.clone(),
                kind: PathKind::Folder
            },
            "the path is the one that was named"
        );
        // A link is what it points at; one that points at nothing is not there.
        let link = d.path().join("link.txt");
        std::os::unix::fs::symlink(&file, &link).unwrap();
        assert_eq!(look(&shown(&link), None).kind, PathKind::File);
        let dangling = d.path().join("dangling");
        std::os::unix::fs::symlink(d.path().join("gone"), &dangling).unwrap();
        assert_eq!(look(&shown(&dangling), None).kind, PathKind::Missing);
        // Not there, and a path through a file, are both nothing to open or reveal.
        assert_eq!(
            look(&shown(&d.path().join("gone.txt")), None).kind,
            PathKind::Missing
        );
        assert_eq!(
            look(&format!("{}/child", file.display()), None).kind,
            PathKind::Missing
        );
        // There, and neither a file nor a folder.
        let socket = d.path().join("s.sock");
        let _listener = std::os::unix::net::UnixListener::bind(&socket).unwrap();
        assert_eq!(look(&shown(&socket), None).kind, PathKind::Other);
        // Behind a folder this account may not enter: something may be there.
        let locked = d.path().join("locked");
        std::fs::create_dir(&locked).unwrap();
        std::fs::write(locked.join("inner.txt"), "x").unwrap();
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o000)).unwrap();
        let behind = look(&shown(&locked.join("inner.txt")), None).kind;
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(behind, PathKind::Other);
        // Nothing was written, and nothing was read into the answer.
        assert_eq!(std::fs::read_to_string(&file).unwrap(), "hello");
        let json = serde_json::to_value(look(&shown(&file), None)).unwrap();
        assert_eq!(
            json,
            serde_json::json!({ "path": shown(&file), "kind": "file" })
        );
        assert_eq!(serde_json::to_value(PathKind::Folder).unwrap(), "folder");
        assert_eq!(serde_json::to_value(PathKind::Other).unwrap(), "other");
        assert_eq!(serde_json::to_value(PathKind::Missing).unwrap(), "missing");
    }

    /// `~` is the home handed in — the webview has none — and the answer
    /// names the absolute path, so an open and a reveal both use it. A
    /// relative path is never resolved, and a `~` with no home is not there.
    #[test]
    fn a_look_reads_the_tilde_from_home_and_never_resolves_a_relative_path() {
        let d = dir();
        let home = d.path().join("home");
        std::fs::create_dir_all(home.join("Documents")).unwrap();
        let todo = home.join("Documents").join("todo.md");
        std::fs::write(&todo, "- one").unwrap();
        assert_eq!(
            look("~/Documents/todo.md", Some(&home)),
            Looked {
                path: todo.to_string_lossy().into_owned(),
                kind: PathKind::File
            }
        );
        assert_eq!(
            look("~", Some(&home)),
            Looked {
                path: home.to_string_lossy().into_owned(),
                kind: PathKind::Folder
            }
        );
        assert_eq!(look("~/Documents", Some(&home)).kind, PathKind::Folder);
        assert_eq!(look("~/gone.md", Some(&home)).kind, PathKind::Missing);
        // A doubled slash stays under the home: never the root's `Documents`.
        assert_eq!(
            look("~//Documents/todo.md", Some(&home)).path,
            todo.to_string_lossy()
        );
        // No home to read it from: said as it was given, not there.
        assert_eq!(
            look("~/Documents/todo.md", None),
            Looked {
                path: "~/Documents/todo.md".into(),
                kind: PathKind::Missing
            }
        );
        assert_eq!(look("~", None).kind, PathKind::Missing);
        // Another account's home, a relative path, no path at all: none is resolved.
        for words in ["~someone/notes.txt", "Documents/todo.md", "./todo.md", ""] {
            assert_eq!(
                look(words, Some(&home)),
                Looked {
                    path: words.into(),
                    kind: PathKind::Missing
                },
                "{words:?}"
            );
        }
    }

    /// The command answers in the order asked, a bounded number of paths.
    #[test]
    fn the_look_command_answers_in_order_and_is_bounded() {
        let d = dir();
        let file = d.path().join("a.txt");
        std::fs::write(&file, "x").unwrap();
        let folder = d.path().to_string_lossy().into_owned();
        let named = file.to_string_lossy().into_owned();
        let answered = look_at_paths(vec![named.clone(), folder.clone(), "nowhere.txt".into()]);
        assert_eq!(
            answered,
            vec![
                Looked {
                    path: named.clone(),
                    kind: PathKind::File
                },
                Looked {
                    path: folder,
                    kind: PathKind::Folder
                },
                Looked {
                    path: "nowhere.txt".into(),
                    kind: PathKind::Missing
                },
            ]
        );
        assert!(look_at_paths(Vec::new()).is_empty());
        let many = look_at_paths(vec![named; LOOK_AT_MOST + 5]);
        assert_eq!(many.len(), LOOK_AT_MOST, "a click's readings, never a scan");
    }

    /// A renderer's bytes are the file as it is: the NUL and the bytes that
    /// are no text which the editor's read calls binary and withholds, an
    /// empty file as no bytes, a link followed to what it names.
    #[test]
    fn a_renderers_read_is_every_byte_as_it_is() {
        let d = dir();
        let png = d.path().join("shot.png");
        let bytes = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR\xff\xfe".to_vec();
        std::fs::write(&png, &bytes).unwrap();
        assert_eq!(read_loose_raw(png.to_str().unwrap()).unwrap(), bytes);
        let as_text = read_loose(png.to_str().unwrap()).unwrap();
        assert!(
            as_text.binary && as_text.text.is_none(),
            "the editor's read withholds them"
        );
        let empty = d.path().join("empty.pdf");
        std::fs::write(&empty, b"").unwrap();
        assert!(read_loose_raw(empty.to_str().unwrap()).unwrap().is_empty());
        let link = d.path().join("link.png");
        std::os::unix::fs::symlink(&png, &link).unwrap();
        assert_eq!(read_loose_raw(link.to_str().unwrap()).unwrap(), bytes);
    }

    /// What the editor's read refuses, a renderer's read refuses in the same
    /// words — a relative path, no path, a folder, a file that is not there —
    /// and two things more: what is there and is no regular file, since a
    /// pipe has no end to wait for, and a file this account cannot open.
    #[test]
    fn a_renderers_read_refuses_what_is_no_file_it_can_read() {
        use std::os::unix::fs::PermissionsExt as _;
        let d = dir();
        for (path, words) in [
            ("shot.png", "not an absolute path"),
            ("", "a path is needed"),
            (d.path().to_str().unwrap(), "is a folder, not a file"),
        ] {
            let refused = read_loose_raw(path).unwrap_err();
            assert!(
                matches!(&refused, LooseError::Refused { message } if message.contains(words)),
                "{path}: {refused:?}"
            );
            assert_eq!(
                read_loose(path).unwrap_err(),
                refused,
                "the editor's own words"
            );
        }
        let gone = d.path().join("gone.png");
        assert_eq!(
            read_loose_raw(gone.to_str().unwrap()).unwrap_err(),
            read_loose(gone.to_str().unwrap()).unwrap_err()
        );
        assert!(matches!(
            read_loose_raw(gone.to_str().unwrap()),
            Err(LooseError::Missing { .. })
        ));
        let socket = d.path().join("live.sock");
        let _listener = std::os::unix::net::UnixListener::bind(&socket).unwrap();
        let refused = read_loose_raw(socket.to_str().unwrap()).unwrap_err();
        assert!(
            matches!(&refused, LooseError::Refused { message } if message.contains("not a regular file")),
            "{refused:?}"
        );
        let locked = d.path().join("locked.png");
        std::fs::write(&locked, b"\x89PNG").unwrap();
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o000)).unwrap();
        let unreadable = read_loose_raw(locked.to_str().unwrap());
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o644)).unwrap();
        assert!(
            matches!(&unreadable, Err(LooseError::Refused { message }) if message.contains("cannot read")),
            "{unreadable:?}"
        );
    }

    /// A file past a rendering's bound is refused with its size and the
    /// bound, tagged as the editor's refusal is, so the document says both
    /// and offers *Reveal* — and by the stat alone: the file here cannot be
    /// opened at all, and the answer is still its size. The bound is the
    /// node's number for the same route. A `set_len` past it makes a sparse
    /// file that costs no disk.
    #[test]
    fn a_renderers_read_past_the_bound_is_refused_by_the_stat_alone() {
        use std::os::unix::fs::PermissionsExt as _;
        assert_eq!(RENDER_REFUSE_BYTES, 256 * 1024 * 1024);
        let d = dir();
        let huge = d.path().join("huge.mov");
        let file = std::fs::File::create(&huge).unwrap();
        file.set_len(RENDER_REFUSE_BYTES + 7).unwrap();
        drop(file);
        std::fs::set_permissions(&huge, std::fs::Permissions::from_mode(0o000)).unwrap();
        let refused = read_loose_raw(huge.to_str().unwrap());
        std::fs::set_permissions(&huge, std::fs::Permissions::from_mode(0o644)).unwrap();
        let refused = refused.expect_err("past the bound");
        match &refused {
            LooseError::TooLarge {
                message,
                size,
                limit,
            } => {
                assert_eq!(*size, RENDER_REFUSE_BYTES + 7);
                assert_eq!(*limit, RENDER_REFUSE_BYTES);
                assert!(
                    message.contains("huge.mov") && message.contains("a rendering stops at"),
                    "{message}"
                );
            }
            other => panic!("{other:?}"),
        }
        let json = serde_json::to_value(&refused).unwrap();
        assert_eq!(json["kind"], "too_large");
        assert_eq!(json["size"], RENDER_REFUSE_BYTES + 7);
        assert_eq!(json["limit"], RENDER_REFUSE_BYTES);
    }

    /// The bound is exact, and it holds when the stat was wrong: a file of
    /// exactly the bound is read whole and one byte more is refused; a
    /// source that holds more than it said — or never ends — is read to one
    /// byte past the bound and no further, and said as more than the bound;
    /// a read that fails is the failure.
    #[test]
    fn the_bound_is_exact_and_holds_when_the_stat_was_wrong() {
        let d = dir();
        let five = d.path().join("five.bin");
        std::fs::write(&five, b"ab\0de").unwrap();
        let path = five.to_str().unwrap();
        assert_eq!(read_raw_within(path, 5).unwrap(), b"ab\0de");
        assert_eq!(
            read_raw_within(path, 4).unwrap_err(),
            LooseError::TooLarge {
                message: format!("{path} is 5 bytes; a rendering stops at 4"),
                size: 5,
                limit: 4,
            }
        );
        assert_eq!(
            read_within(&b"abcde"[..], 5, 5).unwrap(),
            Some(b"abcde".to_vec())
        );
        assert_eq!(
            read_within(&b"abcdef"[..], 5, 0).unwrap(),
            None,
            "one byte past what the stat said"
        );
        assert_eq!(
            read_within(std::io::repeat(7), 16, u64::MAX).unwrap(),
            None,
            "an endless source is read to the bound and no further"
        );
        assert_eq!(
            read_within(&b""[..], 0, 0).unwrap(),
            Some(Vec::new()),
            "nothing is within any bound"
        );
        struct Unplugged;
        impl Read for Unplugged {
            fn read(&mut self, _: &mut [u8]) -> std::io::Result<usize> {
                Err(std::io::Error::other("unplugged"))
            }
        }
        assert_eq!(
            read_within(Unplugged, 8, 0).unwrap_err().to_string(),
            "unplugged"
        );
        // What a refusal says of a size: the stat's when it was past the
        // bound, and one byte more than the bound when the read found out.
        assert_eq!(size_past(300, 256), 300);
        assert_eq!(size_past(10, 256), 257);
        assert_eq!(size_past(256, 256), 257);
        assert_eq!(size_past(u64::MAX, u64::MAX), u64::MAX);
    }

    /// The command is the function, and its answer is the bytes themselves —
    /// a raw reply, never a JSON array of numbers.
    #[test]
    fn the_raw_command_answers_the_bytes_themselves() {
        use tauri::ipc::{InvokeResponseBody, IpcResponse as _};
        let d = dir();
        let pdf = d.path().join("a.pdf");
        std::fs::write(&pdf, b"%PDF-1.7\n\xe2\xe3\0").unwrap();
        let reply =
            read_loose_raw_file(pdf.display().to_string()).expect("a file within the bound");
        let InvokeResponseBody::Raw(sent) = reply.body().unwrap() else {
            panic!("a raw reply");
        };
        assert_eq!(sent, b"%PDF-1.7\n\xe2\xe3\0");
        assert!(matches!(
            read_loose_raw_file(d.path().join("gone.pdf").display().to_string()),
            Err(LooseError::Missing { .. })
        ));
    }

    #[test]
    fn the_hash_is_the_nodes_sha256_hex() {
        assert_eq!(
            content_hash(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    /// Text that ends mid-character is text cut short, with no hash and
    /// not editable; bytes that are no text are binary; a path through a
    /// file, a path naming no file, and a file that cannot be read are
    /// each refused in words; the commands are the functions.
    #[test]
    fn text_cut_short_bytes_that_are_no_text_and_three_refusals() {
        use std::os::unix::fs::PermissionsExt as _;
        let d = dir();
        let cut = d.path().join("cut.txt");
        std::fs::write(&cut, b"caf\xC3").unwrap();
        let f = read_loose(cut.to_str().unwrap()).unwrap();
        assert!(f.truncated && !f.binary && f.hash.is_none() && !f.editable);
        assert_eq!(f.text.as_deref(), Some("caf"));
        let odd = d.path().join("odd.txt");
        std::fs::write(&odd, b"ab\xFFcd").unwrap();
        assert!(read_loose(odd.to_str().unwrap()).unwrap().binary);
        let through = format!("{}/child", odd.display());
        let refused = read_loose(&through).unwrap_err();
        assert!(
            matches!(&refused, LooseError::Refused { message } if message.contains("cannot read")),
            "{refused:?}"
        );
        assert!(
            read_loose_file(cut.display().to_string())
                .unwrap()
                .truncated
        );
        let written = write_loose_file(
            d.path().join("new.txt").display().to_string(),
            "x".into(),
            None,
        )
        .unwrap();
        assert!(written.created);
        let no_file = write_loose("/", "x", None).unwrap_err();
        assert!(
            matches!(&no_file, LooseError::Refused { message } if message.contains("names no file")),
            "{no_file:?}"
        );
        let locked = d.path().join("locked.txt");
        std::fs::write(&locked, "one").unwrap();
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o000)).unwrap();
        let unreadable = write_loose(locked.to_str().unwrap(), "two", Some("h")).unwrap_err();
        std::fs::set_permissions(&locked, std::fs::Permissions::from_mode(0o644)).unwrap();
        assert!(
            matches!(&unreadable, LooseError::Refused { message } if message.contains("cannot save")),
            "{unreadable:?}"
        );
    }
}
