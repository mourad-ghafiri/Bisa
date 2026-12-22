/**
 * The words of the footer's Pet read-out and the Pet panel — what the switch
 * says, what the size means, whether the pet was moved — so the two never
 * disagree. Plain `.mjs`, so `node --test` reads it.
 */

import { defaultPet, petHeight } from "../pet/petModel.mjs";
import { t } from "../i18n/l10n.mjs";

/** The read-out's tooltip and the overlay's title line. */
export function titleWords(active, pets) {
  if (!active) return t("shell-pet-overlay-pet-put-away");
  const name = pets.find((p) => p.id === active)?.displayName ?? t("shell-pet-overlay-a-pet");
  return t("shell-pet-overlay-pet", { name });
}

/**
 * The pet the switch brings while none shows: the store's own choice
 * (`defaultPet` — the last one shown, else the default), as the pet itself,
 * so the switch can name it and its tile can be marked. None while a pet
 * shows, and none when there is no pet at all.
 * @template {{ id: string, displayName: string, origin?: string }} P
 * @param {string | null | undefined} active @param {readonly P[]} pets @param {string | null | undefined} last
 * @returns {P | null}
 */
export function returningPet(active, pets, last) {
  if (active) return null;
  const id = defaultPet(pets, last);
  return pets.find((p) => p.id === id) ?? null;
}

/**
 * The switch's label and its hint, by whether a pet shows — off, the hint
 * names the pet that turning it on shows.
 * @param {string | null | undefined} active @param {string | null} [comes] that pet's name
 */
export function switchWords(active, comes) {
  const label = t("shell-pet-overlay-show-pet");
  if (active) return { label, hint: t("shell-pet-overlay-put-away-footer-keeps-way-back") };
  return { label, hint: comes ? t("shell-pet-overlay-off-moonrice-comes-when-pet-chosen", { name: comes }) : t("shell-pet-overlay-off-no-pet") };
}

/** What the size slider says beside its value. */
export function sizeWords(size) {
  return t("shell-pet-overlay-px-tall", { px: petHeight(size) });
}

/** Whether the pet was dragged from its corner, in a sentence. */
export function positionWords(moved) {
  return moved ? t("shell-pet-overlay-dragged-from-corner") : t("shell-pet-overlay-corner");
}
