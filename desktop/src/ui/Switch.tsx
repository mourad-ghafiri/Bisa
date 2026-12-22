/**
 * A setting that takes effect immediately.
 *
 * That is the whole difference from {@link Checkbox}: a switch is a state you
 * are changing now, a checkbox is a value you are entering and will submit.
 * Using a switch for something that only applies when the dialog is saved
 * tells the reader the change already happened.
 */

import * as S from "@radix-ui/react-switch";
import { useId, type ReactNode } from "react";
import { cn } from "./cn";

export function Switch({
  checked,
  onChange,
  label,
  hint,
  hideLabel = false,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The switch's name — always given, even when the row beside it already shows it. */
  label: string;
  /** What the switch governs, under its name; an element when the words are not plain prose (a pattern, set in mono). */
  hint?: ReactNode;
  /**
   * Keep the name for assistive technology but draw none: for a switch at
   * the end of a row whose own words already say what it turns on.
   */
  hideLabel?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <S.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={hintId}
        className={cn(
          "anim mt-0.5 h-4 w-7 shrink-0 rounded-full border border-border outline-none",
          // Off: secondary ink for the edge and the thumb, on a clear track — the pair the theme holds at
          // 4.5:1 on a card and on the page. The border token on surface-2 was under 2:1, the thumb under 1.4:1.
          "data-[state=unchecked]:border-text-dim data-[state=unchecked]:bg-transparent data-[state=unchecked]:hover:border-text",
          "data-[state=checked]:border-accent data-[state=checked]:bg-accent",
          "disabled:pointer-events-none disabled:opacity-45",
        )}
      >
        <S.Thumb className="anim block h-3 w-3 rounded-full shadow-sm data-[state=checked]:translate-x-3.5 data-[state=checked]:bg-surface data-[state=unchecked]:translate-x-0.5 data-[state=unchecked]:bg-text-dim" />
      </S.Root>
      <div className={cn("min-w-0 text-xs", hideLabel && "sr-only")}>
        <label htmlFor={id}>{label}</label>
        {hint && (
          <span id={hintId} className="mt-0.5 block text-2xs text-text-dim">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
