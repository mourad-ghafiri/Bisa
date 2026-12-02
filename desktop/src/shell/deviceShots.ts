/**
 * A device's screen, captured (ide/19) — the mobile cousin of
 * `browserShots.ts`. The node takes it (`POST /mobile-development/devices/{id}/screenshot`)
 * and stores it as an attachment with a named copy; this file copies it to
 * the clipboard, saves it where the person chooses, or attaches it to the
 * Agent panel as a `capture` chip of the whole screen. A copy goes through
 * the kit's one door to the clipboard (`ui/clipboard.ts`), as a tab's shot
 * does: the picture arrives seconds after the click that asked for it, and
 * the webview's own clipboard takes nothing that late.
 */

import { api, saveArtifactCopy } from "../api";
import type { MobileDevelopmentShot } from "../types";
import { copyImage } from "../ui/clipboard";
import { attachContext } from "../views/_workbench/agentPaneStore";
import { captureChip } from "../views/_workbench/captureModel.mjs";
import { t } from "../i18n/l10n.mjs";

/** Capture the screen now — stored by the node, answered as an attachment and its named copy's path. */
export function takeDeviceShot(id: string): Promise<MobileDevelopmentShot> {
  return api.mobileDevelopmentScreenshot(id);
}

function bytesOf(shot: MobileDevelopmentShot): Promise<Uint8Array> {
  return api.attachmentBytes(shot.attachment.sha256);
}

/** Put the capture on the clipboard as a picture; `false` when the clipboard refused it — the caller says which. */
export async function copyDeviceShot(shot: MobileDevelopmentShot): Promise<boolean> {
  return copyImage(await bytesOf(shot));
}

/** Save the capture where the person chooses, from its named copy. Answers the path, or `null` when dismissed. */
export function saveDeviceShot(shot: MobileDevelopmentShot): Promise<string | null> {
  return saveArtifactCopy(shot.path, shot.attachment.name, () => bytesOf(shot), "image/png");
}

/** Attach the whole screen to the Agent panel of a scope, for the person to write about there. */
export function attachDeviceShot(shot: MobileDevelopmentShot, device: string, label: string, scope: string): void {
  attachContext(captureChip(device, label, shot.attachment, null, t("shell-device-shots-screen-now")), scope);
}
