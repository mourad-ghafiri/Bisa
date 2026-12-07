/**
 * A file drawn as it is (ide/03 §Rendered documents): a PDF page by page, a
 * picture, a recording with controls, a spreadsheet as a grid, a Word
 * document as prose, a deck as an outline — the kinds `fileDocModel` says
 * have no editor behind them. Chosen by the workbench from the path alone,
 * so a PDF is never asked of the editor's text route and never sniffed.
 *
 * One read of the bytes (`useFileBytes`, a blob URL revoked on leave)
 * through the seam the editor reads through (`docBackend`'s `raw`): a file
 * under the root from the node, with the bearer header, read again when the
 * watcher says it moved; a **loose file** — anywhere on this machine, §Loose
 * files — from the shell, read when its tab is shown, since no watcher
 * follows one. The body is the one renderer per kind the artifact viewer
 * draws (`KindView`). The toolbar is the editor's grammar: the path as
 * crumbs (`crumbsOf`) — a root's folders reveal in Files; a loose file's
 * start at the root of the disk and its folders are path text, since no
 * Files panel holds them; the name copies the path, whichever the source —
 * the kind's word and glyph, the size, the fact the renderer learns, and
 * *Reveal in Finder*. A file above its reader's cap says so and reveals. A
 * read that failed is asked again by the watcher for a root's file, and by
 * the person (*Retry*) for a loose one, which nothing watches.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useEngineEvents } from "../../bus";
import { useReloadOnReconnect } from "../../ui/useReloadOnReconnect";
import type { WorkbenchScope } from "../../routeModel.mjs";
import { Button, Chip, EmptyState, ErrorNote, FindBar, ICON, KindView, Spinner, cn, copyText, emptyFind, kindWords, revealLabel, stepIndex, textOf, useDomFind, useFileBytes, useKeptScroll, bytesWords } from "../../ui";
import type { Find } from "../../ui";
import { DOC_FIND } from "../../shell/shortcuts";
import { useArtifactLibraries } from "../../shell/artifactSettings";
import { backendFor } from "./docBackend";
import { keepScroll, scrollOf } from "./docViewStore";
import { crumbsOf } from "./editorModel.mjs";
import type { DocSource } from "./editorModel.mjs";
import { editorKey } from "./editorRegistry";
import { takeKeyboard } from "./docFocus";
import { artifactKindOf, docKindOf, tooLargeWords } from "./fileDocModel.mjs";
import { rootKey, tabId } from "./workbenchModel.mjs";
import { mimeOfName } from "../../ui/artifact/artifactModel.mjs";
import { t } from "../../i18n/l10n.mjs";

export function RenderedFileDoc({
  scope,
  id,
  source,
  onRevealInFiles,
  onReveal,
  className,
}: {
  /** The workbench's root: a document here is a tab of it, and a run has no workbench. */
  scope: WorkbenchScope;
  id: string;
  /** The file drawn: one at a path under the root, or a loose one by its absolute path. */
  source: Extract<DocSource, { kind: "file" | "loose" }>;
  /** A breadcrumb was clicked: show that folder in Files — a root file's alone. */
  onRevealInFiles?: (path: string) => void;
  /** Show the file in the OS file manager, by the path its source names. */
  onReveal?: (path: string) => void;
  className?: string;
}) {
  const path = source.path;
  // Keyed on what the source *is* — its tab id — never on the object (ide/03):
  // a parent that hands a fresh `{kind, path}` per render costs no re-read.
  const sourceId = tabId(source);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const backend = useMemo(() => backendFor(source, scope, id), [sourceId, scope, id]);
  /** Under the root: the node's file, watched. A loose file is the shell's, and nothing watches it. */
  const inRoot = backend.inRoot;
  const kind = artifactKindOf(docKindOf(path));
  const name = path.split("/").pop() ?? path;
  const mime = mimeOfName(name);
  // The watcher: the file changed under this document — read it again.
  const [version, setVersion] = useState(0);
  useEngineEvents((e) => {
    const p = e.payload;
    // The watcher is a root's: no frame speaks of a loose file, a rescan included.
    if (!inRoot || p.type !== "file_changed" || p.scope !== scope || p.id !== id) return;
    if (p.kind === "rescan" || p.path === path) setVersion((v) => v + 1);
  });
  // What changed on disk while the node was away was said by no frame — of a root's file; the node never held a loose one.
  useReloadOnReconnect(() => {
    if (inRoot) setVersion((v) => v + 1);
  });
  // A pane draws one tab at a time: where the person was in the rendering —
  // a sheet's rows and columns, a PDF's page — is the tab's, kept across the
  // unmount (`ui/useKeptScroll`, `docViewStore.ts`). The same key names the read.
  const viewKey = editorKey(rootKey(scope, id), sourceId);
  const bytes = useFileBytes(backend.raw, viewKey, mime, version);
  const libraries = useArtifactLibraries();
  const [facts, setFacts] = useState<string | null>(null);
  // Find over a rendering of bytes: a sheet searches its rows, a document its
  // prose; a pdf, a picture or a recording has no text to find in. Nothing
  // here is replaced — the bytes are not a buffer.
  const findable = kind === "sheet" || kind === "document";
  const docRoot = useRef<HTMLDivElement>(null);
  const bodyBox = useRef<HTMLDivElement>(null);
  useKeptScroll(docRoot, { read: (name) => scrollOf(viewKey, name), write: (name, place) => keepScroll(viewKey, name, place) }, viewKey);
  const [find, setFind] = useState<Find | null>(null);
  const [findIndex, setFindIndex] = useState(-1);
  const [sheetFound, setSheetFound] = useState<number | null>(null);
  const domFound = useDomFind(bodyBox, kind === "document" ? find : null, findIndex, version);
  const findCount = kind === "sheet" ? sheetFound : domFound.count;
  useEffect(() => {
    setFindIndex((i) => (findCount && findCount > 0 ? (i >= 0 && i < findCount ? i : 0) : -1));
  }, [findCount, find?.query, find?.regex, find?.caseSensitive]);
  useEffect(() => {
    if (!findable) return;
    const onFind = (e: Event) => {
      const root = docRoot.current;
      if (!root || !root.contains(document.activeElement)) return;
      if ((e as CustomEvent<{ replace: boolean }>).detail?.replace) return;
      setFind((f) => f ?? emptyFind());
    };
    window.addEventListener(DOC_FIND, onFind);
    return () => window.removeEventListener(DOC_FIND, onFind);
  }, [findable]);
  // A rendering with text to find in takes the keyboard when it is shown —
  // never from a field, a shell or the Files tree (`docFocus.takeKeyboard`).
  useEffect(() => {
    if (findable) takeKeyboard(bodyBox.current);
  }, [findable]);
  const words = kindWords(kind);
  const Glyph = (ICON as Record<string, typeof ICON.file>)[words.glyph] ?? ICON.file;
  const reveal = useMemo(() => revealLabel(navigator.userAgent), []);
  const text = useMemo(() => (bytes.state === "ready" && (kind === "html" || kind === "svg") ? textOf(bytes.bytes) : null), [bytes, kind]);

  const revealVerb = onReveal ? (
    <Button size="sm" variant="ghost" onClick={() => onReveal(path)}>
      <ICON.reveal size={12} aria-hidden />
      {reveal}
    </Button>
  ) : null;

  let body;
  if (bytes.state === "loading") {
    body = (
      <div className="p-3">
        <Spinner label={t("workbench-rendered-file-doc-opening", { name })} />
      </div>
    );
  } else if (bytes.state === "too_large") {
    body = <EmptyState icon={Glyph} title={t("workbench-rendered-file-doc-too-large-render-here")} hint={tooLargeWords(bytes.size, bytes.limit)} action={revealVerb} />;
  } else if (bytes.state === "failed") {
    body = (
      <div className="p-3">
        {/* A root's file is read again when the watcher or the node says so; nothing says so of a loose one — the person does. */}
        <ErrorNote error={bytes.error} retry={inRoot ? undefined : () => setVersion((v) => v + 1)} />
      </div>
    );
  } else {
    body = (
      <KindView
        kind={kind}
        name={name}
        title={name}
        mime={mime}
        size={bytes.size}
        bytes={{ bytes: bytes.bytes, url: bytes.url }}
        text={text}
        libraries={libraries}
        onFacts={setFacts}
        openWith={revealVerb}
        find={find}
        findIndex={findIndex}
        onFound={setSheetFound}
      />
    );
  }

  return (
    <div ref={docRoot} data-document className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-hairline px-3 py-1 text-2xs">
        <nav aria-label={t("workbench-editor-doc-path")} className="flex min-w-0 items-center gap-0.5 truncate font-mono text-text-dim">
          {crumbsOf(source).map((crumb, i) => (
            <span key={crumb.path} className="flex min-w-0 items-center gap-0.5">
              {i > 0 && <ICON.collapsed size={10} aria-hidden className="shrink-0 text-text-dim/60" />}
              {crumb.dir && !inRoot ? (
                // A folder outside every root has no Files panel to be shown in: the path, said — nothing to press.
                <span title={t("workbench-editor-doc-machine-under-no-project")} className="min-w-0 truncate px-0.5">
                  {crumb.label}
                </span>
              ) : (
                // A root's folder reveals itself in Files; the name copies the path — absolute for a loose file — and Reveal stands in the toolbar.
                <button
                  type="button"
                  title={crumb.dir ? t("workbench-editor-doc-reveal-files", { crumb: crumb.path }) : t("workbench-editor-doc-copy-path")}
                  onClick={() => (crumb.dir ? onRevealInFiles?.(crumb.path) : void copyText(path))}
                  className={cn("anim min-w-0 truncate rounded px-0.5 hover:bg-surface-2 hover:text-text", !crumb.dir && "text-text")}
                >
                  {crumb.label}
                </button>
              )}
            </span>
          ))}
        </nav>
        <Chip tone="quiet" icon={Glyph}>
          {words.label}
        </Chip>
        {bytes.state === "ready" && <span className="tnum text-text-dim">{bytesWords(bytes.size)}</span>}
        {facts && <span className="tnum text-text-dim">{facts}</span>}
        <span className="flex-1" />
        {find && findable && (
          <FindBar
            find={find}
            onChange={setFind}
            index={findIndex}
            count={findCount}
            onStep={(dir) => setFindIndex((i) => stepIndex(i, findCount ?? 0, dir))}
            onClose={() => {
              setFind(null);
              setFindIndex(-1);
              setSheetFound(null);
              // The found occurrence stays selected; then the bar hands the
              // keyboard back, so the next find chord reaches the document.
              domFound.select();
              takeKeyboard(bodyBox.current);
            }}
            label={t("workbench-editor-doc-find-rendering")}
          />
        )}
        {revealVerb}
      </div>
      <div ref={bodyBox} className="min-h-0 flex-1 outline-none" data-rendered-doc={findable ? "" : undefined} tabIndex={findable ? -1 : undefined}>
        {body}
      </div>
    </div>
  );
}
