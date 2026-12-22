/**
 * The first doors of an empty workspace, as the desktop wires them: one
 * primary on a screen, a door that says where it leads, an introduction that
 * stands only where it belongs, and a group of controls that has a name.
 * Source guards over the screens; the facts they draw are their models'.
 *
 * Run with `node --test desktop/src/scenarios/firstDoors.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("an empty Projects screen has one door: the centre's; the rail keeps its title", () => {
  const rail = read("views/_workbench/ProjectRail.tsx");
  // The centre beside it says what a project is and wears the one primary; the rail said it again with a door of its own.
  // Which empty the rail shows is its model's (`railEmpty`): with no project at all, the title and nothing else.
  assert.ok(rail.includes("const empty = railEmpty({ total: ws.projects.length, filter, tab });"), "the rail asks its model which empty this is");
  assert.ok(
    read("views/_workbench/projectRailModel.mjs").includes('if (total === 0) return { kind: "none", title: tr("workbench-project-rail-no-projects-yet"), hint: null, door: null };'),
    "the title alone: its door is the centre's",
  );
  const landing = read("views/_workbench/CenterLanding.tsx");
  assert.ok(landing.includes('<Button size="sm" variant="primary" onClick={onNewProject}>'), "the centre's door is the primary");
  assert.ok(landing.includes('t("workbench-project-rail-import-folder-clone-repository-start")'), "and the rail's one sentence — import, clone or start — is said there");
});

test("a screen whose band carries the primary create keeps it the only one over an empty list", () => {
  // The One Band Rule: the screen's one primary create action stands last in the band, always. An empty
  // state under it that wore the accent too made two primaries on a screen with nothing else on it.
  const workflows = read("views/Workflows.tsx");
  assert.ok(workflows.includes('<Button onClick={() => set({ view: "templates", status: "all" })}>{tr("screens-workflows-browse-templates")}</Button>'), "Browse templates is a default button under the band's New workflow");
  const messages = read("views/Messages.tsx");
  assert.ok(messages.includes('action={<Button onClick={onNew}>{t("screens-messages-new-message")}</Button>}'), "and so is the empty Messages' door");
  assert.equal(workflows.split('variant="primary"').length - 1, 1, "Workflows: one primary, the band's");
  assert.equal(messages.split('variant="primary"').length - 1, 2, "Messages: the band's, and the New message dialog's own");
  const channels = read("views/Channels.tsx");
  assert.ok(channels.includes('action={<Button onClick={onNew}>{t("screens-channels-new-channel")}</Button>}'), "and the empty Channels' door");
});

test("People does not spend the accent on a door the note above it says is blocked", () => {
  const people = read("views/_settings/PeoplePanel.tsx");
  assert.equal(people.split("variant={inviteVariant(wireOff)}").length - 1, 2, "the list's Invite and the empty list's follow the relays");
});

test("an empty Connectors panel leads with the catalog, and keeps the door to write one's own", () => {
  const panel = read("views/_settings/ConnectorsPanel.tsx");
  assert.ok(panel.includes('<Button variant="primary" onClick={() => navigate({ name: "settings" }, settingsSearch("catalog-connector"))}>'), "the primary opens the catalog's connectors: forty-nine built-ins had no door here");
  assert.ok(panel.includes('t("settings-connectors-panel-browse-catalog")'));
  assert.ok(panel.includes('<Button onClick={() => setAdding(true)}>'), "Add connector — a definition of one's own — stays, as a default button");
});

test("the catalog's introduction is a note, on the screens it is about", () => {
  const panel = read("views/_settings/CatalogPanel.tsx");
  assert.ok(panel.includes("const STAFF_KINDS: readonly CatalogKind[] = [\"agent\", \"team\"];"), "it speaks of who works here: agents and teams");
  assert.ok(panel.includes("{nothingInstalled && STAFF_KINDS.includes(kind) && <FirstRun entries={entries} />}"), "the Workflows catalog no longer opens with the agents' words");
  assert.ok(panel.includes('<strong className="block font-medium">'), "the note's title stands on its own line, never run into its sentence");
  assert.ok(panel.includes("<Note>") && !panel.includes("<Card>\n      <p className=\"text-xs font-medium\">{t(\"settings-catalog-panel-nobody-works-here-yet\")}"), "a neutral note, not a boxed card with no door");
  assert.ok(panel.includes('aria-label={t("settings-catalog-panel-install-named", { name: e.name })}'), "each Install names what it installs: thirty buttons called Install are one name thirty times");
});

test("a labelled group of controls is a group with a name, and the tag box is not named by its example", () => {
  const labelled = read("ui/Labelled.tsx");
  assert.ok(labelled.includes('role="group"') && labelled.includes("aria-labelledby={id}") && labelled.includes("<span id={id}"), "the caption names the group it stands over");
  assert.ok(labelled.includes("aria-describedby={described || undefined}"), "and its hint and its error describe it");
  const tags = read("ui/Tags.tsx");
  assert.ok(tags.includes('aria-label={tr("ui-tags-input-label")}'), "the tag input has a name of its own; the placeholder is an example");
});
