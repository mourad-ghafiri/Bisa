/**
 * A workstream id nothing answers to — a link somebody followed to a
 * checkout that was closed, or that never was. The IDE draws no root for
 * it: no name made from the id's tail, no landing verbs, no folder that "is
 * created the first time something writes into it". One note says so, with
 * the door back to the projects, the way Agents and Teams say it.
 *
 * A place the person had been on never gets here: the gone-place hook
 * leaves it for the list with one line (`shell/useGonePlace.ts`).
 */

import { navigate } from "../../router";
import { Button, Card } from "../../ui";
import { t } from "../../i18n/l10n.mjs";
import { rich } from "../../i18n/rich";

export function RootGone({ id }: { id: string }) {
  return (
    <div className="p-6">
      <Card>
        <p className="text-xs font-medium">{t("screens-workbench-workstream-not-here")}</p>
        <p className="mt-1 text-2xs text-text-dim">{rich("screens-workbench-nothing-answers-to-id", { id: <code className="font-mono">{id}</code> })}</p>
        <div className="mt-2">
          <Button size="sm" onClick={() => navigate({ name: "projects" })}>
            {t("screens-workbench-go-to-projects")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
