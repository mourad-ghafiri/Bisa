/**
 * One agent, picked from a plain `Select` — no search, no grouping, no
 * teams: the agents a checkout's conversation can reach (`useAgentChoice`,
 * the same choices every addressing surface on a checkout offers — the
 * project's default agent among them, by its name), the one last used
 * first. An agent the workspace no longer has is still shown, named by its
 * id, so a remembered choice never turns into a silent swap.
 */

import { Select } from "../../ui";
import { useAgentChoice } from "./AgentPicker";
import { t } from "../../i18n/l10n.mjs";

export function AgentSelect({
  value,
  onChange,
  disabled,
  pid = null,
  label = t("work-review-step-agent"),
  className = "min-w-0 flex-1",
}: {
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  /** The project, for its `agents.default`: offered by name even when it is a core agent no mention list holds. */
  pid?: string | null;
  label?: string;
  /** The control's width: the row's whole width by default, narrower on a header. */
  className?: string;
}) {
  const { choices } = useAgentChoice(pid, value || null);
  const known = choices.some((a) => a.id === value);
  return (
    <Select aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={className}>
      {!known && value && <option value={value}>{t("work-agent-select-not-workspace", { value })}</option>}
      {choices.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
          {a.harness ? ` · ${a.harness}` : ""}
        </option>
      ))}
    </Select>
  );
}
