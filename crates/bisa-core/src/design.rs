//! What every agent is told about the UI/UX Design skill (06 — Agents and
//! teams § Skills), in one place: the id of the skill a workspace holds its
//! agents to, the sentence a session reads when it does — naming the device
//! beside the browser only where the mobile tools would answer the session
//! —, and the hint the `bisa` MCP server's instructions carry whatever the
//! workspace says. The policy itself (`design.agents`) is the engine's to
//! read, and so is whether the mobile tools would answer; the words are here
//! because the engine and the MCP server both depend on this crate and on
//! nothing of each other.

/// The catalog skill a workspace holds its agents to for what a person sees
/// or does on a screen (`design.agents`).
pub const DESIGN_SKILL: &str = "ui-ux-design";

/// The sentence, with where the result is looked at: one text, two places.
macro_rules! design_note {
    ($place:literal) => {
        concat!(
            "UI/UX: this workspace follows the UI/UX Design skill whenever work changes what a \
person sees or does on a screen — read it with skill_read (the skill is ui-ux-design) before \
that work, and its reference sections as the skill says; then look at the result ",
            $place,
            " the way the skill does, never from the code alone."
        )
    };
}

/// The sentence a session reads when the workspace follows the skill and
/// this agent does not carry it: read it with the tool before the work.
pub const DESIGN_NOTE: &str = design_note!("in the embedded browser");

/// The same, where the mobile tools would answer the session: a mobile app
/// is looked at on a device, as a page is in the browser. Said nowhere else
/// — a session is never sent to tools that would refuse it.
pub const DESIGN_NOTE_ON_DEVICE: &str = design_note!(
    "in the embedded browser — or on a device, through the mobile tools, when the work is a \
mobile app —"
);

/// The sentence for one session: `device` is whether the mobile tools would
/// answer it, which the engine knows.
pub fn design_note(device: bool) -> &'static str {
    if device {
        DESIGN_NOTE_ON_DEVICE
    } else {
        DESIGN_NOTE
    }
}

/// The same, for a harness with no platform tools to read the skill with:
/// the whole skill is appended to the prompt under its own heading. The
/// skill names tools — the browser's, a device's — and this session has
/// none of them, so it is told so, and sent to the skill's own word for it.
pub const DESIGN_NOTE_APPENDED: &str = "UI/UX: this workspace follows the UI/UX Design skill \
whenever work changes what a person sees or does on a screen — it is appended to this prompt \
under its own heading; follow it before that work. This session has none of the platform's \
tools, so where the skill names one — the embedded browser's, a device's — do as it says under \
When a tool refuses: judge from the source and say that the rendered check did not run.";

/// The hint the MCP server's instructions carry whatever the workspace
/// says: the tool exists; the prompt says whether the skill is followed.
pub const DESIGN_HINT: &str = "Skills: skill_read reads an installed skill by id — its body and \
the names of its reference sections, or one section — the on-demand half of a skill your prompt \
carries by name; a workspace that follows the UI/UX Design skill for what a person sees or does \
on a screen says so in your prompt (Settings › Capabilities › Design).";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_note_names_the_tool_and_the_skill_and_the_appended_one_says_where_it_is() {
        assert!(DESIGN_NOTE.contains("skill_read"));
        assert!(DESIGN_NOTE.contains(DESIGN_SKILL));
        assert!(
            DESIGN_NOTE.contains("embedded browser"),
            "the skill's evidence is the page, not the code"
        );
        assert!(
            !DESIGN_NOTE_APPENDED.contains("skill_read"),
            "a harness with no tools is not told to use one"
        );
        assert!(DESIGN_NOTE_APPENDED.contains("appended to this prompt"));
        assert!(
            DESIGN_NOTE_APPENDED.contains("none of the platform's tools")
                && DESIGN_NOTE_APPENDED.contains("When a tool refuses")
                && !DESIGN_NOTE_APPENDED.contains("look at the result in"),
            "… nor sent to a browser or a device it cannot reach"
        );
        assert!(
            DESIGN_HINT.contains("skill_read")
                && DESIGN_HINT.contains("Settings › Capabilities › Design")
        );
        for note in [
            DESIGN_NOTE,
            DESIGN_NOTE_ON_DEVICE,
            DESIGN_NOTE_APPENDED,
            DESIGN_HINT,
        ] {
            assert!(!note.contains('\n'), "one paragraph each");
        }
    }

    /// One sentence in two places: the device is named beside the browser,
    /// never instead of it, and only in the one the engine picks where the
    /// mobile tools would answer.
    #[test]
    fn the_device_is_named_beside_the_browser_and_only_in_its_own_sentence() {
        assert_eq!(design_note(false), DESIGN_NOTE);
        assert_eq!(design_note(true), DESIGN_NOTE_ON_DEVICE);
        assert!(
            !DESIGN_NOTE.contains("device") && !DESIGN_NOTE.contains("mobile"),
            "{DESIGN_NOTE}"
        );
        for said in [
            "skill_read",
            DESIGN_SKILL,
            "embedded browser",
            "on a device",
            "mobile tools",
        ] {
            assert!(DESIGN_NOTE_ON_DEVICE.contains(said), "{said}");
        }
        assert!(
            !DESIGN_NOTE_ON_DEVICE.contains("mobile_development_"),
            "the tools are the mobile note's to name, where it is said"
        );
        let (head, tail) = DESIGN_NOTE.split_once("in the embedded browser").unwrap();
        assert!(
            DESIGN_NOTE_ON_DEVICE.starts_with(head) && DESIGN_NOTE_ON_DEVICE.ends_with(tail),
            "the same sentence around the place"
        );
    }
}
