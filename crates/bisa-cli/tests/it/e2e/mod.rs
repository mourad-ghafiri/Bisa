//! The journeys: the platform from end to end, through the binary a person
//! runs — the real `bisa`, the real node over its socket, the real MCP server
//! — with no window and no browser. Each starts a daemon over a sealed
//! workspace ([`sealed`]), does what a person does with the command line,
//! lets scripted agents do what agents do, and reads the result back from
//! the verbs and from the files.
//!
//! A journey asserts the promise a feature makes to a person, never how the
//! code keeps it: what the inbox asks, what a run came to, what is on disk
//! after the daemon is gone. One journey a file, named after what it proves.

mod sealed;

mod a_branch_goes_out;
mod a_channel_and_what_is_said_in_it;
mod a_conversation_about_a_checkout;
mod a_folder_served_and_a_browser_asked;
mod a_harness_in_a_terminal;
mod a_node_that_dies_with_its_parent;
mod a_platform_reached_through_a_connector;
mod a_workspace_inside_a_repository;
mod a_workspace_that_came_back_broken;
mod addons_drawings_and_notes;
mod connectors_from_the_command_line;
mod copilot_grok_and_gemini;
mod crash_in_a_step;
mod events_and_gateways;
mod every_step_kind;
mod files_and_search;
mod from_capture_to_done;
mod git_in_a_checkout;
mod goals;
mod goals_at_their_edges;
mod models_and_effort;
mod muse_code_through_its_host;
mod one_node_per_workspace;
mod opencode_two_through_the_acp_door;
mod projects_and_workstreams;
mod pull_requests_through_a_scripted_gh;
mod pulse_and_inbox;
mod runs_in_the_workspace;
mod settings_security_and_the_log;
mod signals_and_listeners_from_the_command_line;
mod templates_installed_and_run;
mod the_decision_making_agent;
mod the_last_mile;
mod the_nodes_wire;
mod the_platforms_tools;
mod the_rest_of_the_command_line;
mod the_roster_and_its_library;
mod the_setup_gate;
mod two_nodes_and_a_relay;
mod two_verbs_against_one_daemon;
mod words_from_the_command_line;
mod workflow_verbs_and_offline_steps;
