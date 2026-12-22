/**
 * Settings › Node: the facts its controls follow (`NodePanel.tsx`).
 *
 * The panel offered Pause and Resume side by side whatever the engine was
 * doing, and a live *Restart the node* beside a sentence saying the app
 * cannot restart it. A control that is live in a state where it does
 * nothing is a question the person answers by trying. Here: one verb by
 * state, a door that says why it is shut, and the places a person comes to
 * this panel for — where the node listens, where its data and logs live.
 */

import { t } from "../../i18n/l10n.mjs";

/**
 * The engine's one verb: *Pause* while it runs, *Resume* while it is paused.
 * Until the node has said which, there is no verb to offer, and the door
 * says so; a write on its way holds the verb without a reason — the button
 * was just pressed.
 * @param {boolean | null | undefined} paused what the node last said
 * @param {boolean} busy a pause or resume on its way
 * @returns {{verb: "pause" | "resume", disabled: boolean, reason: string | null}}
 */
export function engineVerb(paused, busy) {
  if (paused === null || paused === undefined) return { verb: "pause", disabled: true, reason: t("settings-node-panel-engine-unknown") };
  return { verb: paused ? "resume" : "pause", disabled: Boolean(busy), reason: null };
}

/**
 * *Restart the node*: the shell's verb, so offered only where the app runs
 * the node as its child.
 * @param {boolean} managed whether this window is the desktop shell's
 * @returns {{disabled: boolean, reason: string | null}}
 */
export function restartDoor(managed) {
  return managed ? { disabled: false, reason: null } : { disabled: true, reason: t("settings-node-panel-sidecar-only-managed-desktop-app") };
}

/**
 * Where the node is (`GET /node`): the address it answers at — its loopback
 * URL, or its socket when it listens on no port — its data folder, its log
 * folder. A place the node did not name is not a row.
 * @param {{listen?: string | null, socket?: string | null, data_dir?: string | null, logs_dir?: string | null} | null | undefined} info
 * @returns {{key: "address" | "data" | "logs", label: string, value: string}[]}
 */
export function nodePlaces(info) {
  if (!info) return [];
  /** @type {{key: "address" | "data" | "logs", label: string, value: string}[]} */
  const rows = [
    { key: "address", label: t("settings-node-panel-address"), value: info.listen || info.socket || "" },
    { key: "data", label: t("settings-node-panel-data-folder"), value: info.data_dir || "" },
    { key: "logs", label: t("settings-node-panel-log-folder"), value: info.logs_dir || "" },
  ];
  return rows.filter((row) => row.value);
}
