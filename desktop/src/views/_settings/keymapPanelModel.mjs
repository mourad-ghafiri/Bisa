/**
 * The Keymap panel's words: a scope's name and meaning, a preset's name, and
 * what a row's last cell offers (`KeymapPanel.tsx`).
 *
 * The panel printed a scope and a preset by their ids (`global`, `vscode`)
 * and kept the scopes' meanings in a table of its own — which the Workflow
 * Designer's scope was never added to, so its group stood with no sentence.
 * Here every scope of `keymapModel.WHENS` is answered, and a test holds it.
 */
import { t } from "../../i18n/l10n.mjs";

/** When each scope is live, beside its table. */
const SCOPE_BLURB = {
  global: () => t("settings-keymap-panel-everywhere"),
  workbench: () => t("settings-keymap-panel-project-workstream-goal-open-ide"),
  designer: () => t("settings-keymap-panel-workflow-designer-screen"),
  tabs: () => t("settings-keymap-panel-while-ide-s-tab-strip-screen"),
  files: () => t("settings-keymap-panel-files-tree-focused-narrowest-scope-wins"),
  editor: () => t("settings-keymap-panel-editor-focused"),
  document: () => t("settings-keymap-panel-editor-rendered-document-focused-find-document"),
  terminal: () => t("settings-keymap-panel-terminal-focused-chords-shell-could-mean"),
  browser: () => t("settings-keymap-panel-browser-tab-s-body-focused-ide"),
};

/**
 * A scope's name, in words, and when it is live. A scope this build does
 * not know is shown by its id with no sentence — never as another scope.
 * @param {string} when
 * @returns {{name: string, blurb: string}}
 */
export function scopeWords(when) {
  if (!Object.hasOwn(SCOPE_BLURB, when)) return { name: when, blurb: "" };
  return { name: t("settings-keymap-panel-scope-name", { when }), blurb: SCOPE_BLURB[when]() };
}

/** A preset's name, as the select offers it. */
export function presetName(preset) {
  return t("settings-keymap-panel-preset-name", { preset });
}

/**
 * What a row's last cell offers. A fixed command (`always`: the palette's
 * chords and Quit, which work from anywhere) offers nothing and says so. The
 * row that is recording offers only the way out. Every other row may record
 * — also while another does: pressing it moves the recording, so no button
 * is shut without a reason.
 * @param {{id: string, always?: boolean, chord: string | null, source: string}} binding
 * @param {string | null} recording the id of the row that is recording
 */
export function rowDoors(binding, recording) {
  const none = { fixed: false, cancel: false, record: false, unbind: false, reset: false };
  if (binding.always) return { ...none, fixed: true };
  if (recording === binding.id) return { ...none, cancel: true };
  return { ...none, record: true, unbind: Boolean(binding.chord), reset: binding.source === "override" };
}
