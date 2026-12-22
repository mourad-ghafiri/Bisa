/**
 * The names the workspace's lists give the things a feed's rows mention
 * (`pulseModel.thingNames`), for the two screens that word those rows: the
 * Pulse and an Inbox row's notices. What is put away is still named — a row
 * about an archived goal says its name, not its id.
 */

import { useMemo } from "react";

import type { ThingNames } from "../../activityModel.mjs";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { thingNames } from "./pulseModel.mjs";

export function useThingNames(): ThingNames {
  const ws = useWorkspace();
  return useMemo(
    () => thingNames({ goals: [...ws.goals, ...ws.archivedGoals], projects: [...ws.projects, ...ws.archivedProjects] }),
    [ws.goals, ws.archivedGoals, ws.projects, ws.archivedProjects],
  );
}
