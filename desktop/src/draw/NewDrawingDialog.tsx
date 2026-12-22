/**
 * *New drawing* (19 — Drawings): one dialog instead of a menu of rows. A
 * title the template proposes and a hand may change — selected as the
 * dialog opens — and, only when the tab offers several places, *Where* the
 * drawing is filed (the place you stand on first); under them a gallery of
 * the templates, each a tile with a preview drawn from its own skeleton, its
 * name and a line on when to reach for it. *Create* makes it and opens it;
 * Enter in the title does the same.
 * The rules are `newDrawingModel.mjs`'s; the words are the catalog's.
 */

import { useEffect, useRef, useState } from "react";
import { Button, Dialog, Field, Select, TextInput, Tile } from "../ui";
import type { DrawTarget, OwnerScope } from "./drawModel.mjs";
import { canCreate, defaultTitle, firstTarget, targetKey, titleFollowsTemplate } from "./newDrawingModel.mjs";
import { MAX_DRAWING_TITLE_CHARS } from "./drawModel.mjs";
import { TEMPLATES, templateOf } from "./templates/index.mjs";
import { TemplatePreview } from "./TemplatePreview";
import { t } from "../i18n/l10n.mjs";

export function NewDrawingDialog({
  open,
  onClose,
  targets,
  onCreate,
  busy = false,
}: {
  open: boolean;
  /** A drawing is being made: Create waits, so one press makes one drawing. */
  busy?: boolean;
  onClose: () => void;
  /** Where a new drawing may be filed under the current tab, the *here* one first. */
  targets: readonly DrawTarget[];
  onCreate: (scope: OwnerScope, template: string, title: string) => void;
}) {
  const untitled = t("draw-overlay-untitled-drawing");
  const [template, setTemplate] = useState("empty");
  const [title, setTitle] = useState(untitled);
  const [where, setWhere] = useState<string>("");
  const titleBox = useRef<HTMLInputElement>(null);

  // Every **opening** starts afresh: *Empty*, its title, the place you stand
  // on. Keyed on the opening alone — `targets` is rebuilt whenever a goal, a
  // project or a channel's last message moves, and following it wiped the
  // title being typed.
  const targetsNow = useRef(targets);
  targetsNow.current = targets;
  useEffect(() => {
    if (!open) return;
    setTemplate("empty");
    setTitle(untitled);
    const first = firstTarget(targetsNow.current);
    setWhere(first ? targetKey(first.scope) : "");
  }, [open, untitled]);
  // The proposed name is selected as the dialog opens: typing replaces it, Enter keeps it. After the paint that carries the name back.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      titleBox.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const pick = (id: string) => {
    const previous = defaultTitle(templateOf(template), untitled);
    setTemplate(id);
    if (titleFollowsTemplate(title, previous)) setTitle(defaultTitle(templateOf(id), untitled));
  };
  const target = targets.find((x) => targetKey(x.scope) === where) ?? firstTarget(targets);
  const ready = canCreate(title) && target !== null && !busy;
  const submit = () => {
    if (!ready || !target) return;
    onCreate(target.scope, template, title.trim());
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("draw-overlay-new-drawing")}
      description={t("draw-new-description")}
      width="max-w-3xl"
      initialFocus={titleBox}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("draw-new-cancel")}
          </Button>
          <Button variant="primary" disabled={!ready} onClick={submit}>
            {t("draw-new-create")}
          </Button>
        </>
      }
    >
      {/* The name and the place first: the dialog opens on the name, and at a small window the gallery under it scrolls, not the field the caret is in. */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Field label={t("draw-new-name")} htmlFor="new-drawing-title">
          <TextInput
            id="new-drawing-title"
            ref={titleBox}
            value={title}
            maxLength={MAX_DRAWING_TITLE_CHARS}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }}
            className="h-8 w-full text-xs"
          />
        </Field>
        {targets.length > 1 && (
          <Field label={t("draw-new-where")} htmlFor="new-drawing-where">
            <Select id="new-drawing-where" value={where} onChange={(e) => setWhere(e.target.value)} className="h-8 w-full text-xs">
              {targets.map((x) => (
                <option key={targetKey(x.scope)} value={targetKey(x.scope)}>
                  {x.here ? t("draw-overlay-here", { t: x.label }) : x.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <div role="radiogroup" aria-label={t("draw-new-template")} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {TEMPLATES.map((tpl) => (
          <Tile
            key={tpl.id}
            role="radio"
            active={tpl.id === template}
            onSelect={() => pick(tpl.id)}
            name={tpl.label}
            blurb={tpl.blurb}
            previewClass="block h-24 bg-surface-2 p-1.5"
            preview={<TemplatePreview skeleton={tpl.skeleton} />}
          />
        ))}
      </div>
    </Dialog>
  );
}
