/**
 * A form that is read, not edited.
 *
 * Whoever knows a form cannot be edited now — the workflow inspector, while
 * a goal runs the workflow — wraps it in this, and goes on handing every
 * control the `disabled` it always did. Inside, the kit's text controls are
 * read rather than disabled (`readOnlyModel.textControlState`): full ink, in
 * the tab order, selectable, and changing nothing. Everything else stays
 * disabled. Off, or absent, nothing differs.
 */

import { createContext, useContext, type ReactNode } from "react";

const Scope = createContext(false);

export function ReadOnlyScope({ on, children }: { on: boolean; children: ReactNode }) {
  return <Scope.Provider value={on}>{children}</Scope.Provider>;
}

/** Whether a read-only scope stands around the caller. */
export function useReadOnlyScope(): boolean {
  return useContext(Scope);
}
