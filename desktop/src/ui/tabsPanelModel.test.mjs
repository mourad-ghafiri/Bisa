/**
 * What ties a tab strip to the panel its caller draws. Run with
 * `node --test desktop/src/ui/tabsPanelModel.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tabId, tabPanelProps } from "./tabsPanelModel.mjs";

test("a strip given its panel's id names each tab after it, and the panel is named by the tab that is on", () => {
  assert.equal(tabId("pulse-feed", "goals"), "pulse-feed-tab-goals");
  assert.deepEqual(tabPanelProps("pulse-feed", "goals"), { id: "pulse-feed", role: "tabpanel", "aria-labelledby": "pulse-feed-tab-goals" });
});

test("the kit's strip points at a panel only when its caller draws one, wears its ring inside the strip that clips it, and seats its underline whole", () => {
  const strip = readFileSync(new URL("./Tabs.tsx", import.meta.url), "utf8");
  assert.ok(strip.includes('{...(panel ? { id: tabId(panel, t.id), "aria-controls": panel } : { "aria-controls": undefined })}'), "no reference to an element that is not there");
  assert.ok(strip.includes('data-strip-tab=""') && !strip.includes("outline-none"), "the ring is the app's one ring, never switched off by a class that could not");
  assert.ok(strip.includes('"absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-text"') && !strip.includes("-bottom-px"), "the underline stands inside the strip's clip: two pixels, on the hairline");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\[data-strip-tab\]:focus-visible \{\s*outline-offset: -2px;\s*\}/, "a tab stands its strip's whole height: the ring is drawn inside it");
  const pulse = readFileSync(new URL("../views/Pulse.tsx", import.meta.url), "utf8");
  assert.ok(pulse.includes("panel={PANEL}") && pulse.includes("{...(stands ? tabPanelProps(PANEL, concept) : {})}"), "the Pulse's feed is its tabs' panel");
});
