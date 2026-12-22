/**
 * A form that is read, not edited — a workflow a goal is running, a step
 * that has already started — and how a text control stands inside one.
 *
 * Plain `.mjs` with a `.d.mts` beside it: the rule is decided here, where
 * `node --test` can reach it; `ReadOnlyScope` carries the fact and the kit's
 * text controls (`Field.tsx`) only draw what this says.
 *
 * The rule: inside a read-only scope a text control its caller **disabled**
 * is **read** instead. A disabled field takes no focus, no selection and no
 * copy, a clipped one cannot be scrolled from the keyboard, and it is drawn
 * at part ink — all wrong for a page whose whole job, in that state, is to
 * be read. Read, it keeps its ink and its place in the tab order and changes
 * nothing. A choice — a select, a switch, a checkbox, a button — has no such
 * state and stays disabled.
 */

/**
 * How a text control stands.
 *
 * `silent` is the scope's own doing: the caller disabled the control and so
 * never expected its editing handlers — a commit on blur, on Enter — to
 * run; read, it must not wake them. A control the caller itself made
 * read-only keeps its handlers: they are the caller's to answer for.
 * @param {{disabled?: boolean, readOnly?: boolean} | null} [asked] what the caller set
 * @param {boolean} [scoped] whether a read-only scope stands around the control
 * @returns {{disabled: boolean, readOnly: boolean, silent: boolean}}
 */
export function textControlState(asked, scoped = false) {
  const disabled = Boolean(asked?.disabled);
  const readOnly = Boolean(asked?.readOnly);
  if (scoped && disabled) return { disabled: false, readOnly: true, silent: true };
  return { disabled, readOnly, silent: false };
}
