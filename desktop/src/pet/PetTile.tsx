/**
 * One pet as a tile: its idle frame standing in a box, its name, the pack's
 * tagline and two chips — the archetype and the mood — on the kit's `Tile`,
 * the one shape a preview-and-name choice wears (the Appearance panel's
 * theme tiles and the *New drawing* gallery are the others). `size="sm"` is
 * the footer overlay's: the preview and the name only.
 *
 * The pet stands on its first frame until the tile is the chosen one, or the
 * pointer or the focus is on it (`tileMoves`). With no pet on screen, the
 * tile the switch would bring says *Shows next*.
 *
 * A person's own pack's *Remove* sits beside the tile, never inside it, as
 * the kit's `Card` rule says.
 */

import { useState } from "react";
import type { PetDef } from "../types";
import { Chip, Tile } from "../ui";
import { originWords, tileMoves, tileStanding, tileWords } from "./petModel.mjs";
import { PetSprite } from "./PetSprite";
import { t } from "../i18n/l10n.mjs";

export function PetTile({
  pet,
  active,
  onSelect,
  size = "md",
  disabled,
  returning = false,
}: {
  pet: PetDef;
  active: boolean;
  onSelect: () => void;
  size?: "sm" | "md";
  disabled?: boolean;
  /** No pet shows, and this is the one the switch brings. */
  returning?: boolean;
}) {
  const words = tileWords(pet);
  const small = size === "sm";
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    // No box of its own: the tile stays the grid's item, and the pointer and the focus are heard for it.
    <span className="[display:contents]" onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
    <Tile
      active={active}
      onSelect={onSelect}
      disabled={disabled}
      name={pet.displayName}
      ariaLabel={t("pet-pet-tile-showing", { displayName: pet.displayName, flag: tileStanding(active, returning) })}
      previewClass={small ? "flex h-16 items-center justify-center bg-surface-2" : "flex h-28 items-center justify-center bg-surface-2"}
      blurb={small ? undefined : words.tagline}
      preview={
        <>
          {/* Idle, and held until pointed at: a row of pets all moving would be a row nobody can read. */}
          <PetSprite pet={pet.id} def={pet} state="idle" height={small ? 44 : 80} className="block" paused={!tileMoves(active, hovered || focused)} />
          {!small && (
            <span className="absolute right-1.5 top-1.5">
              <Chip tone={pet.origin === "catalog" ? "quiet" : "neutral"}>{originWords(pet.origin)}</Chip>
            </span>
          )}
        </>
      }
    >
      {(returning || (!small && words.chips.length > 0)) && (
        <span className="flex flex-wrap gap-1">
          {returning && <Chip tone="neutral">{t("pet-pet-tile-shows-next")}</Chip>}
          {!small &&
            words.chips.map((w) => (
              <Chip key={w} tone="quiet">
                {w}
              </Chip>
            ))}
        </span>
      )}
    </Tile>
    </span>
  );
}
