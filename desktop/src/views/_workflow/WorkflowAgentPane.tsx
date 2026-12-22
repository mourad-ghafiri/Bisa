/**
 * The Workflow Designer's Agent pane (03-workflows §The designer; 13 —
 * Conversations §Origins): the conversations about this workflow, in the
 * right panel beside the canvas. A conversation with origin `workflow` runs
 * its turns in the Workflow Agent's scratch, is framed as being about this
 * workflow — its inputs, its steps and its flows — and is that agent's own:
 * a message that names nobody reaches it, whatever `agents.default` says
 * (`ScopeFacts::owner_agent`; the pill and the `@`-picker mirror it through
 * `addressModel.defaultAddresseeIn`). It reads the workflow with
 * `get_workflow`, validates and **saves** it at the revision it read
 * (`save_workflow`); the canvas beside the pane adopts the new revision, or
 * offers the conflict banner when the person was mid-edit. A turn that
 * cannot run says why in the conversation (13 § A turn that fails says so).
 *
 * Painted as every owner's surface is (`ConversationSurface`), from
 * `useConversationSurface` with the screen's own selection, remembered: the
 * pick is `?conversation=` and the unfolded list `?conversations=1`, so a
 * link lands on a conversation — and the pick is kept for the workflow
 * (`conversationPickStore.ts`), so every door back to the designer, which
 * opens a bare `#/workflows/<id>`, comes back to the conversation the person
 * left.
 */

import type { Workflow } from "../../types";
import { ICON } from "../../ui";
import { ConversationSurface } from "../_studio/ConversationSurface";
import { useConversationSurface } from "../_studio/useConversationSurface";
import { agentPaneHint } from "./designerPanelModel.mjs";

export function WorkflowAgentPane({ workflow, frozen = false }: { workflow: Workflow; /** A goal is running the workflow: the designer is read-only, and the pane says so. */ frozen?: boolean }) {
  const c = useConversationSurface({ owner: { kind: "workflow", id: workflow.id } }, "remembered");
  return (
    <ConversationSurface
      surface={c}
      icon={<ICON.workflow size={14} aria-hidden />}
      subject={workflow.name}
      hint={agentPaneHint(frozen)}
    />
  );
}
