# Connectors

A **connector** lets a workflow step call an outside platform — send a mail, post to a channel,
search an issue tracker, read a page — through the platform's own API. Forty-nine are built in; a
custom one is a small TOML file. A connector is a *definition* and syncs with the workspace; the
**account** you add for it — your login — is this machine's alone, its secret fields in the
keystore and never in a record, a snapshot, a prompt or a route's answer. The model is
[03 — Workflows § Connectors](../architecture/03-workflows.md#connectors); the step is in
[`workflows.md`](workflows.md#connectors).

## Adding an account

**Desktop.** Settings › Capabilities › Connectors lists every connector installed here — the catalog's and yours —
with its accounts (only one of yours offers *Edit* and *Delete*; the catalog's are the platform's to refresh). *Add account* asks for a label and the connector's parameters (Jira and
Confluence want your Atlassian `site`; Trello its public app `key`), then the secret fields the
connector's scheme needs, typed once into write-only fields. Every account row wears the
**health** its last check found — a chip saying *connected (200)*, *refused (401)* or
*unreachable*, with *checked 2 min ago* in its tooltip and the platform's own sentence under a
failing row; the status is the platform's own (a 403 reads *refused (403)*), and an account that
holds no secret for its scheme is *refused* with no status and *the account holds no token;
connect it first*, since there is no way in to try. *Check* makes one request to the platform as
that account, within twenty seconds;
*Check all* does it for every account of every connector that names a check, a few at a time. The
health is the node's — kept for the engine's lifetime, read back by every window through the bus
— and is forgotten when the account's secrets are set again, a parameter is edited, it is
connected again or forgotten, or its definition changes: what a check said was about the way in
the account had then. The first account is the
default; *Make default* moves the mark; *Forget…* removes the account and every secret it held. The
rows say which fields are set and where they live — `file` under `identity/`, or `keyring` when
`BISA_KEYSTORE=keyring` — and never a value.

**CLI.**

```sh
bisa connector accounts jira
bisa connector account add jira --label work --param site=acme --secret username=@user.txt --secret password=@stdin
bisa connector account check jira <account> --timeout-secs 10
```

A secret is best read from stdin (`@stdin`, once per command) or a file (`@path`), which keeps it
out of the shell's history; a value typed on the command line (`field=VALUE`) is taken too, and the
shell keeps it. Beside a running node, `bisa connector accounts` shows each account's health as a
glyph — `✓`, `✗`, or `·` for nothing asked yet — and `--json` carries it; `account check` waits
`--timeout-secs` (1 to 60; 20 unsaid) for the platform and says *connected*, *refused* or
*unreachable* with the status and the reason.

**OAuth2** (Google, Microsoft, X, TikTok). Register your own OAuth client at the platform — nothing ships
with one — with the redirect URI `http://127.0.0.1:4478/connectors/oauth/callback` (the port is
`connectors.oauth.port`, a machine setting), enter its client id and secret on the account, then
press *Connect*: the browser opens the platform's consent page, the node listens on that loopback
port only while the connection is pending, the page says the window can be closed, and the tokens
land in the keystore. The panel reads the landing as a change to the account's row — a token now
held, tokens issued anew, the health the reconnect forgot — so *Connect again* on a connected
account lands the same way; a browser that cannot open leaves the consent link on the row to
copy; the paste box says how long a pasted code is still taken (a connection lives ten minutes)
and when it expired. Tokens refresh on their own before they expire. The consent page and the
token endpoint are hosts the scheme declares by its own URLs — nothing to add to
`security.net.allow_hosts`; the deny list is still read first. A platform that cannot send a
browser back to loopback shows a *paste the code* field instead (`bisa connector connect
<connector> <account>` prints the URL and waits for the code). A long-lived token you already hold
can always be entered as the `access_token` field directly.

**Microsoft** (Outlook Mail, Outlook Calendar, OneDrive, Microsoft Teams). The first three sign
in on the Microsoft identity platform's `common` tenant, which admits work or school accounts and
personal Microsoft accounts; Teams signs in on `organizations`, work or school accounts only. Microsoft's pages do not say what `common` answers an app registered for one directory
only; should the sign-in refuse one, a custom connector whose two URLs name the tenant is the
way. Add the redirect under *Mobile and desktop applications*:
Microsoft's portal does not take an `http://127.0.0.1` redirect in its text box and has it added
in the app manifest's `replyUrlsWithType`. A desktop app is a public client, which Microsoft says
must not use a secret — leave the account's client secret empty. The consent screen asks for
`offline_access` beside each connector's permissions, which is what brings a refresh token
([redirect URIs](https://learn.microsoft.com/en-us/entra/identity-platform/reply-url),
[auth code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)).

## The built-ins

| Connector | Auth | What to create at the platform | Operations | Reference |
|---|---|---|---|---|
| `gmail` | OAuth2 | a Google Cloud OAuth client (desktop app) with the Gmail API on, scopes `gmail.readonly` and `gmail.send` | `profile` (check), `list_messages`, `get_message`, `send_message` — the message as a base64url RFC 2822 string | [OAuth for installed apps](https://developers.google.com/identity/protocols/oauth2/native-app), [Gmail API](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) |
| `google-drive` | OAuth2 | the same client, the Drive API on, scope `drive` | `about` (check), `list_files`, `get_file`, `create_file` | [Drive API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list) |
| `google-calendar` | OAuth2 | the same client, the Calendar API on, scope `calendar` | `calendar_list` (check), `list_events`, `create_event` (`calendar` is `primary` for your own) | [Calendar API](https://developers.google.com/workspace/calendar/api/v3/reference/events/list) |
| `google-sheets` | OAuth2 | the same client, the Sheets API on, scope `spreadsheets` | `get_spreadsheet`, `read_values` (a range in A1 notation; the whole value range is the answer), `append_values`, `update_values` (both read each value as if typed unless `input` is `RAW`), `create_spreadsheet` — no check: the API has no read that takes no spreadsheet id | [Sheets API](https://developers.google.com/workspace/sheets/api/reference/rest), [values](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values) |
| `google-docs` | OAuth2 | the same client, the Docs API on, scope `documents` | `get_document`, `create_document` (blank, by its title), `append_text` (at the end of the body) — no check: the API has no read that takes no document id | [Docs API](https://developers.google.com/workspace/docs/api/reference/rest), [requests](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request) |
| `google-tasks` | OAuth2 | the same client, the Tasks API on, scope `tasks` | `task_lists` (check), `list_tasks`, `get_task`, `create_task`, `update_task` (`status` `completed` completes one; only what is set is sent) | [Tasks API](https://developers.google.com/workspace/tasks/reference/rest), [task](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks) |
| `youtube` | OAuth2 | the same client, the YouTube Data API on, scope `youtube.readonly` | `my_channel` (check), `search`, `channel`, `video` | [YouTube Data API](https://developers.google.com/youtube/v3/docs/search/list) |
| `outlook-mail` | OAuth2 (PKCE) | a Microsoft Entra app registration (see *Microsoft* above), delegated permissions `User.Read`, `Mail.Read`, `Mail.Send` | `me` (check), `list_messages` (ten unless *At most* says otherwise; an OData `filter`), `get_message`, `send_mail` (plain text, one recipient) | [auth code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow), [messages](https://learn.microsoft.com/en-us/graph/api/user-list-messages?view=graph-rest-1.0), [sendMail](https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0) |
| `outlook-calendar` | OAuth2 (PKCE) | the same registration, delegated permission `Calendars.ReadWrite` | `calendars` (check), `list_events` (the default calendar between two moments, recurring events expanded), `get_event`, `create_event` (one named time zone for both ends; nobody is invited) | [calendar view](https://learn.microsoft.com/en-us/graph/api/user-list-calendarview?view=graph-rest-1.0), [create event](https://learn.microsoft.com/en-us/graph/api/user-post-events?view=graph-rest-1.0) |
| `onedrive` | OAuth2 (PKCE) | the same registration, delegated permission `Files.ReadWrite` | `drive` (check), `list_root`, `list_children`, `get_item`, `search`, `create_folder`, `create_root_folder` (a name already taken gets a new one) — no upload and no download yet | [children](https://learn.microsoft.com/en-us/graph/api/driveitem-list-children?view=graph-rest-1.0), [search](https://learn.microsoft.com/en-us/graph/api/driveitem-search?view=graph-rest-1.0), [create folder](https://learn.microsoft.com/en-us/graph/api/driveitem-post-children?view=graph-rest-1.0) |
| `microsoft-teams` | OAuth2 (PKCE) | the same kind of registration, for work or school accounts (the `organizations` tenant — Teams answers no personal account); delegated permissions `Team.ReadBasic.All`, `Channel.ReadBasic.All`, `ChannelMessage.Read.All`, `ChannelMessage.Send`, `Chat.Read` | `joined_teams` (check), `channels`, `channel_messages` (20 unless *At most* says, 50 at most), `send_channel_message`, `reply`, `chats`, `chat_messages` — nothing is sent into a chat | [channel messages](https://learn.microsoft.com/en-us/graph/api/channel-list-messages?view=graph-rest-1.0), [send](https://learn.microsoft.com/en-us/graph/api/chatmessage-post?view=graph-rest-1.0), [chats](https://learn.microsoft.com/en-us/graph/api/chat-list?view=graph-rest-1.0) |
| `slack` | bearer | a Slack app with a bot token (`xoxb-…`) and the scopes its operations need (`chat:write`, `channels:read`, `channels:history`); an app outside the Slack Marketplace reads history under a stricter limit | `auth_test` (check), `post_message`, `list_channels`, `channel_history` — every answer must say `ok: true` | [Web API](https://docs.slack.dev/apis/web-api/), [conversations.history](https://docs.slack.dev/reference/methods/conversations.history) |
| `x` | OAuth2 (PKCE) | an X developer app with OAuth 2.0 user context, scopes `tweet.read tweet.write users.read offline.access`; the API on `api.x.com`, the consent page on `x.com` | `me` (check), `post`, `search_recent` | [OAuth 2.0](https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code), [users/me](https://docs.x.com/x-api/users/user-lookup-me) |
| `facebook-pages` | bearer | a long-lived page access token from a Meta app; the Graph API at v26.0 | `me` (check), `page_posts`, `publish_post` | [Pages API](https://developers.facebook.com/docs/pages-api/posts), [versioning](https://developers.facebook.com/docs/graph-api/guides/versioning) |
| `instagram` | bearer | a long-lived token for an Instagram professional account through a Meta app — the Instagram API *with Facebook Login*, permissions `instagram_basic` and `instagram_content_publish`; the Graph API at v26.0 | `me` (check), `media`, `create_media`, `publish_media` | [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing) |
| `tiktok` | OAuth2 (PKCE) | a TikTok developer app with `user.info.basic`, `user.info.stats` and `video.list`; TikTok's own spelling — `client_key`, comma-joined scopes, a hex challenge — is on the scheme | `user_info` (check), `video_list` — every answer must say `error.code: ok` | [Login Kit for desktop](https://developers.tiktok.com/doc/login-kit-desktop), [user info](https://developers.tiktok.com/doc/tiktok-api-v2-get-user-info) |
| `jira` | basic | an Atlassian API token; the account's `site` is the part before `.atlassian.net`; the username is your email | `myself` (check), `search` (the enhanced JQL search, `/rest/api/3/search/jql` — a bounded query; ids alone unless `fields` says what to return), `get_issue`, `create_issue`, `transition`, `comment` | [issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/) |
| `confluence` | basic | the same token and `site` | `current_user` (check), `search` (CQL, v1), `spaces` (a key's numeric id, v2), `get_page`, `create_page` (v2: a space id, a parent page or the space's home) | [REST v1](https://developer.atlassian.com/cloud/confluence/rest/v1/api-group-content/), [REST v2](https://developer.atlassian.com/cloud/confluence/rest/v2/intro/) |
| `notion` | bearer | an internal integration's secret, shared with the pages it may read; pinned to `Notion-Version: 2022-06-28`, which Notion keeps serving — a database that gained a second data source needs the newer API | `me` (check), `search`, `get_page`, `create_page`, `query_database` (every row when no filter is given) | [versioning](https://developers.notion.com/reference/versioning), [search](https://developers.notion.com/reference/post-search) |
| `obsidian` | bearer | the Local REST API community plugin's key; the vault is reached at `https://127.0.0.1:27124` with its self-signed certificate accepted (loopback only); the check reads the plugin's `authenticated` flag, since its status page answers without a key | `status` (check), `list_vault` (the root), `list_folder` (a folder, its path a `path` parameter), `read_note` (a `path`), `search` | [Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) |
| `linear` | API key in the `Authorization` header, bare | a personal API key (the `Bearer` form is OAuth's) | `viewer` (check), `issues`, `create_issue` — a GraphQL answer must carry no `errors` | [GraphQL API](https://linear.app/developers/graphql) |
| `trello` | API key in the query | your Trello app key (public, an account parameter) and a member token (the secret) | `me` (check), `boards`, `lists`, `create_card` | [authorization](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) |
| `github` | bearer | a personal access token with access to the repositories — read and write on their issues to open one or comment; pinned to `X-GitHub-Api-Version: 2022-11-28` | `user` (check), `list_issues` (pull requests are among them, each with a `pull_request` key), `get_issue`, `list_pulls`, `search_issues`, `create_issue`, `comment` | [REST API](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api?apiVersion=2022-11-28), [issues](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28) |
| `gitlab` | API key in the `PRIVATE-TOKEN` header | an access token on gitlab.com: `read_api` to read, `api` to write (a self-managed instance is a custom connector with its own host) | `user` (check), `projects`, `list_issues`, `get_issue`, `list_merge_requests`, `create_issue`, `comment_issue`, `comment_merge_request` — a project by its id or its path, `group/project` | [REST API](https://docs.gitlab.com/api/rest/), [authentication](https://docs.gitlab.com/api/rest/authentication/) |
| `bitbucket` | basic | your Atlassian account email and a Bitbucket API token scoped to repositories and pull requests | `user` (check), `repositories`, `pull_requests` (the open ones unless a state is named), `pull_request`, `comment_pull_request` — no issue tracker: its operations are not in Atlassian's published description | [API description](https://api.bitbucket.org/swagger.json), [API tokens](https://support.atlassian.com/bitbucket-cloud/docs/using-api-tokens/) |
| `sentry` | bearer | an auth token with `org:read` and `event:read`, and `event:write` to update; the account names the `region` (`us` or `de`) and the `organization` slug | `projects` (check), `issues` (the unresolved ones unless a query is given), `issue`, `issue_events`, `update_issue` (resolve, reopen, ignore, assign) | [API](https://docs.sentry.io/api/), [issues](https://docs.sentry.io/api/events/list-an-organizations-issues/) |
| `pagerduty` | API key in the `Authorization` header, as `Token token=<key>` | a REST API key; the account names the `email` of a user the writes are made as (PagerDuty's `From`) | `abilities` (check), `incidents` (the last month unless dates are given), `incident`, `oncalls`, `services`, `create_incident` (it notifies whoever is on call), `add_note` | [versioning](https://docs.pagerduty.com/developer/versioning), [create an incident](https://docs.pagerduty.com/developer/api/reference/rest/incidents/create-incident) |
| `discord` | API key in the `Authorization` header, as `Bot <token>` | a bot's token; the bot in the server and allowed to see the channel (reading message text needs Discord's privileged Message Content access configured for the app) | `me` (check), `guilds`, `channels`, `messages`, `send_message` | [API reference](https://docs.discord.com/developers/reference), [messages](https://docs.discord.com/developers/resources/message) |
| `zoom` | client credentials (Zoom's `account_credentials` grant, Basic) | a Server-to-Server OAuth app in the Zoom App Marketplace with the scopes `meeting:read:list_meetings:admin`, `meeting:read:meeting:admin`, `meeting:write:meeting:admin`; the account holds its client id and secret and names the `account_id` and the `user` (an id or an email — this kind of app never says `me`) | `list_meetings` (check; the scheduled ones, 30 unless *At most* says), `get_meeting`, `create_meeting` (a scheduled meeting; a host may create 100 a day) | [Server-to-Server OAuth](https://developers.zoom.us/docs/internal-apps/s2s-oauth/), [using the APIs](https://developers.zoom.us/docs/api/using-zoom-apis/), [meetings](https://developers.zoom.us/docs/api/meetings/) |
| `hubspot` | bearer | an access token with the CRM scopes for contacts, deals and companies (a legacy private app's is one; HubSpot creates no new legacy private apps since October 26, 2026) | `account` (check), `list_contacts`, `get_contact` (by id, or by email with `id_property`), `create_contact`, `update_contact`, `list_deals`, `get_deal`, `create_deal`, `list_companies`, `create_company` — a record is created from a JSON object of its `properties`; no search and no notes yet | [contacts](https://developers.hubspot.com/docs/api/crm/contacts), [deals](https://developers.hubspot.com/docs/api/crm/deals), [companies](https://developers.hubspot.com/docs/api/crm/companies), [limits](https://developers.hubspot.com/docs/api/usage-details) |
| `pipedrive` | API key in the `x-api-token` header | your API token (*Company settings › Personal preferences › API*); the account names the `company` domain, `acme` for `acme.pipedrive.com` | `me` (check), `list_deals`, `get_deal`, `create_deal`, `update_deal`, `list_persons`, `create_person`, `list_organizations`, `create_organization`, `search`, `add_note` (about a deal, a person or an organization) | [authentication](https://pipedrive.readme.io/docs/core-api-concepts-authentication), [requests](https://pipedrive.readme.io/docs/core-api-concepts-requests), [deals](https://developers.pipedrive.com/docs/api/v1/Deals) |
| `calendly` | bearer | a personal access token with the scopes `users:read`, `event_types:read`, `scheduled_events:read`, `scheduling_links:write` | `me` (check; it returns the URIs the others take), `event_types`, `scheduled_events`, `get_event`, `invitees`, `create_scheduling_link` (a link that books one meeting) — a user, an organization and an event type are named by their whole URI | [personal access tokens](https://developer.calendly.com/docs/authentication/how-to-authenticate-with-personal-access-tokens), [conventions](https://developer.calendly.com/api-docs/overview/api/api-conventions), [scheduled events](https://developer.calendly.com/api-docs/calendly-api/scheduled-events/list-scheduled-events) |
| `figma` | API key in the `X-Figma-Token` header | a personal access token with the scopes `current_user:read`, `file_metadata:read`, `file_content:read`, `file_comments:read`, `file_comments:write` | `me` (check), `file_meta`, `get_file` (`depth` keeps a large file small), `file_nodes`, `render_images` (addresses that expire after 30 days), `comments`, `post_comment` (a reply with `reply_to`) | [personal access tokens](https://developers.figma.com/docs/rest-api/personal-access-tokens/), [files](https://developers.figma.com/docs/rest-api/file-endpoints/), [comments](https://developers.figma.com/docs/rest-api/comments-endpoints/) |
| `airtable` | bearer | a personal access token with `schema.bases:read`, `data.records:read`, `data.records:write`, and each base it may reach added to it | `whoami` (check), `list_bases`, `tables`, `list_records` (a `view`, a filter formula), `get_record`, `create_record`, `update_record` (a PATCH: the fields not named stay) — fields are a JSON object | [authentication](https://airtable.com/developers/web/api/authentication), [list records](https://airtable.com/developers/web/api/list-records), [update](https://airtable.com/developers/web/api/update-record) |
| `asana` | bearer | a personal access token from the Asana developer console | `me` (check), `workspaces`, `projects`, `project_tasks` (`completed_since` `now` for the open ones), `get_task`, `create_task` (in a project), `update_task` (`completed` completes one), `comment` — no search: it needs a premium account | [personal access token](https://developers.asana.com/docs/personal-access-token), [create a task](https://developers.asana.com/reference/createtask), [update](https://developers.asana.com/reference/updatetask) |
| `clickup` | API key in the `Authorization` header, bare | your personal API token (`pk_…`, *Settings › Apps*) | `user` (check), `workspaces`, `spaces`, `folders`, `lists`, `folderless_lists`, `tasks` (100 a page, by `page` — ClickUp takes no page size), `get_task`, `create_task`, `update_task`, `comments`, `comment` | [authentication](https://developer.clickup.com/docs/authentication), [tasks](https://developer.clickup.com/reference/gettasks), [create a task](https://developer.clickup.com/reference/createtask) |
| `monday` | API key in the `Authorization` header, bare | your personal API token (profile picture › *Developers* › *API token*) | `me` (check), `boards`, `items` (25 unless *At most* says, 500 at most), `get_item` (with its updates), `create_item` (column values as JSON text), `set_column`, `create_update` — GraphQL, version `2026-10` named on every call | [authentication](https://developer.monday.com/api-reference/docs/authentication), [versioning](https://developer.monday.com/api-reference/docs/api-versioning), [items](https://developer.monday.com/api-reference/reference/items) |
| `todoist` | bearer | your API token (*Settings › Integrations*) | `user` (check), `projects`, `tasks`, `filter_tasks` (a Todoist filter, `today \| overdue`), `get_task`, `create_task` (a due date in plain words), `update_task`, `close_task`, `add_comment` | [API v1](https://developer.todoist.com/api/v1/), [Doist's TypeScript client](https://github.com/Doist/todoist-api-typescript), [Python client](https://github.com/Doist/todoist-api-python) |
| `intercom` | bearer | the access token of your own app (*Developer Hub › Configure › Authentication*) | `me` (check), `list_contacts`, `get_contact`, `search_contacts` (one field, operator and value), `create_contact`, `update_contact`, `add_note`, `list_conversations`, `get_conversation` (as plain text) — `Intercom-Version: 2.18` on every call; no reply in a conversation yet | [authentication](https://developers.intercom.com/docs/build-an-integration/learn-more/authentication), [contacts](https://developers.intercom.com/docs/references/rest-api/api.intercom.io/contacts/listcontacts), [rate limits](https://developers.intercom.com/docs/references/rest-api/errors/rate-limiting) |
| `stripe` | bearer | a secret key — better, a restricted key with read access and write access to customers only | `balance` (check), `customers`, `customer`, `search_customers`, `create_customer`, `update_customer`, `invoices`, `invoice`, `charges`, `charge`, `subscriptions`, `products` — **nothing moves money**; the two writes are form bodies carrying an `Idempotency-Key`; `Stripe-Version` named on every call | [authentication](https://docs.stripe.com/api/authentication), [idempotent requests](https://docs.stripe.com/api/idempotent_requests), [customers](https://docs.stripe.com/api/customers/create) |
| `zendesk` | basic | an API token (*Admin Center › Apps and integrations › APIs*); the account names the `subdomain`, its username is your email followed by `/token`, its password the token | `me` (check), `tickets`, `ticket`, `comments`, `search`, `create_ticket`, `add_comment` (an internal note unless `public` is true), `update_ticket` (status, priority) | [security and auth](https://developer.zendesk.com/api-reference/introduction/security-and-auth/), [tickets](https://developer.zendesk.com/api-reference/ticketing/tickets/tickets/), [search](https://developer.zendesk.com/api-reference/ticketing/ticket-management/search/) |
| `mailchimp` | bearer | an API key; the account names the `server` prefix (`us19`) | `ping` (check), `lists`, `members`, `member` (by email address), `add_member` (`pending` on a double opt-in audience), `update_member`, `add_note`, `campaigns`, `campaign_report` — **no campaign is sent** | [authentication](https://mailchimp.com/developer/marketing/api-concepts/authentication/), [add a member](https://mailchimp.com/developer/marketing/api/list-members/add-member-to-list/), [Mailchimp's client](https://github.com/mailchimp/mailchimp-marketing-node) |
| `sendgrid` | bearer | an API key with the permissions for what you use, and a verified sender to send from | `scopes` (check), `send_mail` (plain text, one recipient), `stats`, `bounces`, `templates`, `lists`, `upsert_contact` (queued: the answer is a job id) | [authentication](https://www.twilio.com/docs/sendgrid/api-reference/how-to-use-the-sendgrid-v3-api/authentication), [mail send](https://www.twilio.com/docs/sendgrid/api-reference/mail-send/mail-send), [contacts](https://www.twilio.com/docs/sendgrid/api-reference/contacts/add-or-update-a-contact) |
| `twilio` | basic | an API key — its SID the username, its secret the password — or the Account SID and Auth Token; the account names the `account_sid` | `messages` (check), `message`, `send_message` (one text, from a number or a messaging service; a form body), `calls`, `phone_numbers` | [requests](https://www.twilio.com/docs/usage/requests-to-twilio), [API keys](https://www.twilio.com/docs/iam/api-keys), [messages](https://www.twilio.com/docs/messaging/api/message-resource) |
| `box` | client credentials | a Box Platform App with Server authentication (Client Credentials Grant), authorized in the Admin Console; the account holds its client id and secret and names the `enterprise_id`. Calls are made as the app's service account, which sees its own content and what is shared with it | `me` (check), `folder_items` (the root, `0`, unless a folder is named), `folder`, `file`, `search`, `create_folder` (a name already taken is refused), `comments`, `comment` | [Client Credentials Grant](https://developer.box.com/guides/authentication/client-credentials/), [folder items](https://developer.box.com/reference/get-folders-id-items/), [search](https://developer.box.com/reference/get-search/) |
| `zapier` | a key in the address | a Zap whose trigger is Webhooks by Zapier's *Catch Hook* (a paid Zapier account); the account's key is the hook's address, pasted whole | `trigger` (a JSON object; a list starts the Zap once for each object) — no check: every request starts the Zap | [how webhooks work](https://help.zapier.com/hc/en-us/articles/51051555581581), [trigger Zaps from webhooks](https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks), [rate limits](https://help.zapier.com/hc/en-us/articles/29972220283789-Webhooks-by-Zapier-rate-limits) |
| `n8n` | API key in the `X-N8N-API-KEY` header | an n8n Cloud API key (the API is not on the free trial); the account names the `instance`, `acme` for `acme.app.n8n.cloud` | `list_workflows` (check), `get_workflow`, `list_executions` (by workflow and by status), `get_execution` — reads only: a workflow is started through `n8n-webhook` | [authentication](https://docs.n8n.io/api/authentication/), [pagination](https://docs.n8n.io/api/pagination/), [the API's description](https://github.com/n8n-io/n8n/tree/master/packages/cli/src/public-api/v1) |
| `n8n-webhook` | a key in the address | a published workflow that begins with a *Webhook* node, its HTTP Method `POST` and its Authentication `None`; the account names the `instance` and its key is the node's Production URL, pasted whole | `trigger` (a JSON object, which the workflow reads as the request's body) — no check: every request starts the workflow | [Webhook node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/), [its development notes](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/workflow-development/) |
| `camunda` | client credentials | an API client on a Camunda 8 SaaS cluster with the scope *Orchestration Cluster API*; the account holds its client id and secret and names the `region` and the `cluster` | `topology` (check), `search_process_definitions`, `start_process` (by BPMN process id; the answer does not wait for the instance to end), `get_process_instance`, `search_process_instances` (newest first), `publish_message`, `correlate_message`, `broadcast_signal` | [REST API](https://docs.camunda.io/docs/apis-tools/orchestration-cluster-api-rest/orchestration-cluster-api-rest-overview/), [authentication](https://docs.camunda.io/docs/apis-tools/orchestration-cluster-api-rest/orchestration-cluster-api-rest-authentication/), [API clients](https://docs.camunda.io/docs/components/saas/clusters/manage-api-clients/) |

`bisa connector show <slug>` prints every operation with its parameters and what each selects
from the answer; [`reference/catalog.md`](../reference/catalog.md#connectors-49) lists them too.
Each file under `library/catalog/connectors/` opens with `# Reference:` lines naming the platform
documentation it was checked against, and carries a `revision` the platform reads at the engine's
start: an installed copy below the bundle's revision is refreshed — its accounts, secrets and
steps kept, a credential moved to the field a changed scheme reads — so a fix to a built-in
reaches you without a reinstall, and `ConnectorsChanged` says so in the feed.

**In the desktop a built-in wears its platform's mark** wherever it is named — its card in
Settings › Connectors and in Catalog › Connectors, the title of its account dialog, the picker of
a `connector` step, and that step itself on the canvas, in the Properties panel and in a goal's
progress — so a workflow that calls GitHub, then Zapier, then Camunda reads at a glance. The
glyphs are [Simple Icons](https://simpleicons.org)' (CC0, credited in `NOTICES.md`), each in its
brand's colour, or in the text colour where that colour would not be seen against the theme
(GitHub's near-black on a dark theme, Mailchimp's yellow on a light one). Nine built-ins have no
glyph in that set — `slack`, `microsoft-teams`, `onedrive`, `outlook-calendar`, `outlook-mail`,
`twilio`, `sendgrid`, `monday` and `pipedrive` — and wear a small tile with their letters instead;
no logo from another source stands in. `n8n` and `n8n-webhook` share n8n's, and `facebook-pages`
wears Facebook's. A mark belongs to the catalog's own definition: **a connector you write wears
its letters**, whatever you name it, and so does a custom copy of a built-in.

## A custom connector

The same shape as a built-in, in a file:

```toml
[connector]
name = "Status page"
description = "Our status page's API: read incidents, open one."
tags = ["ops"]
base_url = "https://status.example.com"
hosts = ["status.example.com"]
auth = { scheme = "api_key", place = { in = "header", name = "X-Api-Key" } }
check = "incidents"

[[connector.operations]]
id = "incidents"
name = "List incidents"
description = "The open incidents, newest first."
method = "get"
path = "/api/v1/incidents"
query = { status = "open" }
output = { select = "incidents" }

[[connector.operations]]
id = "open_incident"
name = "Open an incident"
description = "Opens an incident with a title and a body."
method = "post"
path = "/api/v1/incidents"
body = { kind = "json", value = { title = "{params.title}", body = "{params.body}" } }
writes = true

[[connector.operations.params]]
name = "title"
label = "Title"
required = true
doc = "One line."

[[connector.operations.params]]
name = "body"
label = "Body"
doc = "Markdown."
```

```sh
bisa connector new --from status-page.toml
```

An operation may also say **how it holds up** — three optional fields, each the platform's own
documentation names:

```toml
[[connector.operations]]
id = "export"
name = "Export the report"
description = "A slow, large answer: its own deadline."
method = "get"
path = "/api/v1/export"
timeout_secs = 300                                   # 1 to 600; the machine's connector timeout otherwise

[[connector.operations]]
id = "charge"
name = "Charge the card"
description = "A write the platform can tell a resend from a second request."
method = "post"
path = "/api/v1/charges"
body = { kind = "json", value = { amount = "{params.amount}" } }
writes = true
idempotency = { header = "Idempotency-Key" }         # a writing operation only

[[connector.operations]]
id = "incidents_all"
name = "Every incident"
description = "Followed across its pages under the one deadline."
method = "get"
path = "/api/v1/incidents"
query = { cursor = "{params.cursor}" }
output = { select = "incidents" }
page = { cursor_param = "cursor", next_cursor = "meta.next", max_pages = 10 }   # a read that selects a list

[[connector.operations.params]]
name = "cursor"
label = "Cursor"
doc = "Where the page before ended; empty for the first."
```

`cursor_param` is an optional text parameter of the operation; `next_cursor` is the dotted path in
the answer that names the next page; `max_pages` is 1 to 20. The pages' lists are joined into one
answer, and a `connector` start polling such an operation sees every item, not the first page's.
None of the built-ins pages: their reads take a `max`-shaped parameter and stay one page by design.

An operation may also say **what a good answer looks like**, for a platform that answers a failure
with a 200 — Slack's `{"ok": false, "error": "invalid_auth"}`, a GraphQL answer with `errors`, a
status page that says `authenticated: false`:

```toml
[connector.operations.output]
select = "channels"
expect = { path = "ok", equals = true, reason = "error" }      # Slack: `ok` must be true
# expect = { path = "errors", absent = true, reason = "errors.0.message" }   # GraphQL: no errors
```

`or_empty = true` beside `select` reads a list the platform leaves out of an empty answer as an
empty list, where a missing field is otherwise a failure; say it only where the platform's
documentation says the field can be absent.

`expect` names a dotted path and one rule — `equals = <value>` or `absent = true` (nothing, `null`
or an empty list) — and, optionally, the dotted path of the platform's own sentence. It is read
before `select`; a miss is a refusal in the platform's words, never a stop, and a check that
misses it says *refused*. A parameter of kind **`path`** is a slash-separated path on the platform
— a note in a vault, a file in a tree: in a URL path its slashes stay and each segment is encoded
on its own, where a `text` parameter is one segment. An **optional parameter left empty is left
out** of a JSON body — the member or item that is exactly its placeholder is not sent, the way an
empty query pair or form field is — so a `description` nobody typed reaches no platform as `""`;
a leaf mixing text with an empty parameter is refused instead. An OAuth2 scheme may spell a
platform's **dialect**: `client_id_param = "client_key"` (the client's id under that name, on the
consent page and in the token form), `scope_join = "comma"` (scopes joined by a comma rather than
RFC 6749's space) and `code_challenge = "hex"` (the PKCE challenge as the hex of the SHA-256, under
the same `S256` word); each is the RFC's own when unsaid.

The desktop's *Add a connector* takes the same definition as JSON and validates it on the node as
you type. The rules a definition must pass: an `https` base URL (or `http` on loopback) whose host
is in `hosts`; hosts spelled `host[:port]` or `*.suffix`; every `{params.<name>}` declared on that
operation and every `{account.<name>}` on the connector; no reserved header (`Authorization` is the
scheme's to set); a `check` operation with no required parameter that writes nothing. A parameter's
`kind` is `text`, `number`, `bool`, `json`, `path` or `file`; a parameter may carry a `default` — `default = 100`
on a number, `true` on a bool, an object on `json`, a value of its own kind or the definition is refused
— sent when the step leaves it unset (a required one with a default need not be set; an emptied
field reads as unset), shown in the designer as the field's placeholder and printed by `bisa
connector show`; an account's parameter takes none; a JSON body leaf that is exactly one typed
placeholder becomes the typed value, and one naming an absent optional parameter is left out. A connector something uses — an account, a workflow step —
cannot be removed until that goes first.

### Bodies, files and signed tokens

A body says its `kind`, and the client encodes it: `json` (an object or array of templates, the
common case), `form` (`application/x-www-form-urlencoded` fields — token endpoints and the older
APIs), `multipart` (`multipart/form-data` — an upload: text parts beside file parts) and `raw` (one
parameter's bytes under a `content_type` — XML, a binary put). A `file` parameter is a path inside
the run's checkout — where the run's work landed — read when the step runs; the model never sees the
bytes, only a multipart part or a raw body may carry them, and a file is read up to 256 MiB. The
body's kind sets the `Content-Type`; a header the definition writes wins, except for `multipart`,
whose boundary only the client knows.

```toml
[[connector.operations]]
id = "upload"
name = "Upload a video"
description = "Sends the video with its title and description."
method = "post"
path = "/upload/v1/videos"
body = { kind = "multipart", parts = [
  { name = "metadata", text = "{params.metadata}", content_type = "application/json" },
  { name = "media", file = "video" },
] }
writes = true

[[connector.operations.params]]
name = "metadata"
label = "Metadata"
kind = "json"
required = true
doc = "The title, the description, the privacy — as the platform's JSON."

[[connector.operations.params]]
name = "video"
label = "Video file"
kind = "file"
required = true
doc = "A path inside the checkout, `renders/today.mp4`."
```

The `jwt` scheme is for the APIs that hand out a private key instead of a token — a developer API's
`.p8`, a service account's JSON key: the platform signs a fresh token at each request and sends it
as `Authorization: Bearer`. The account holds the key as the `private_key` secret (PEM: `BEGIN
PRIVATE KEY` for either algorithm, `BEGIN RSA PRIVATE KEY` for RSA; a `BEGIN EC PRIVATE KEY` is
refused with the conversion to make); `alg` is `ES256` or `RS256`; `claims` and `header` are
templates over the account's parameters, so an issuer id or a key id is a value the person fills once;
`iat` and `exp` (`iat + ttl_secs`, 300 s when unsaid, at most a day) are the clock's.

```toml
[connector]
name = "Developer API"
description = "A platform's developer API, signed with the team's key."
base_url = "https://api.example.com"
hosts = ["api.example.com"]

[connector.auth]
scheme = "jwt"
alg = "ES256"
claims = { iss = "{account.issuer_id}", aud = "developer-api-v1" }
header = { kid = "{account.key_id}" }
ttl_secs = 1200

[[connector.params]]
name = "issuer_id"
label = "Issuer id"
required = true

[[connector.params]]
name = "key_id"
label = "Key id"
required = true
```

```sh
bisa connector account add developer-api --label team --param issuer_id=… --param key_id=… --secret private_key=@AuthKey.p8
```

### A webhook: the key is the address

Some services hand over an address instead of a key — an incoming webhook, a catch hook — and
whoever holds the address may call it. `place = { in = "path" }` on an `api_key` scheme says so:
the account's key is part of the address, right after the base URL's own path and before the
operation's.

```toml
[connector]
name = "Deploy hook"
description = "Our deploy service's incoming hook: start a deploy."
base_url = "https://hooks.deploy.example/services"
hosts = ["hooks.deploy.example"]
auth = { scheme = "api_key", place = { in = "path" } }

[[connector.operations]]
id = "start"
name = "Start a deploy"
description = "Starts a deploy of a branch."
method = "post"
path = ""
body = { kind = "json", value = { branch = "{params.branch}" } }
writes = true

[[connector.operations.params]]
name = "branch"
label = "Branch"
required = true
```

```sh
bisa connector account add deploy-hook --label production --secret api_key=@stdin
```

With the key `T0123/B0456/abcdef`, `start` posts to
`https://hooks.deploy.example/services/T0123/B0456/abcdef`. What follows the key is the
operation's path as written: nothing for `path = ""`, a slash for `path = "/"`, `/status` for
`path = "/status"`. Each part of the key is percent-encoded and the slashes between them kept.

Give the address as the service handed it over, **whole** — one that begins with the connector's
own address is taken for the part after it — or only that part. It is kept like any other key: in
the keystore, never shown back. A request is shown with `…` where the key is, and the key — whole,
and each of its parts — is scrubbed from whatever the service answers and from every error, so a
refusal that names the hook does not put it in a journal. A key the connector's address cannot
carry — another service's address, an empty part, `.` or `..` — is refused before anything is
sent. A key in the address takes no `prefix`, and an address carries one such key. The desktop
asks for it as a *Webhook address*. Two built-ins are written this way: `zapier` and
`n8n-webhook` ([Working with another workflow engine](#working-with-another-workflow-engine)).

### More than one key, and a client's own login

**More than one key.** Some platforms ask for two keys on every request — an API key and an
application key, say. `extra_keys` on an `api_key` scheme names each further one: the account's
secret field that holds it (`secret`), the platform's own name for it (`label`, what the account's
form asks for), where it goes (`place`) and an optional `prefix`. Every key is required, each is
set like the first and scrubbed like it from whatever the platform says back, and an account
holding one key of two is *not connected* — nothing is sent with half a credential. A second key
is kept under `app_key`, or any of `token`, `username`, `password`, `client_id`, `client_secret`;
never under `api_key` (the first key's) or a field a connection writes. Two keys cannot share a
header or a query name, nor both be placed in the address. A definition without `extra_keys` is
exactly what it was.

```toml
[connector]
name = "Metrics"
description = "A monitoring platform that asks for two keys."
base_url = "https://api.metrics.example"
hosts = ["api.metrics.example"]

[connector.auth]
scheme = "api_key"
place = { in = "header", name = "X-Api-Key" }

[[connector.auth.extra_keys]]
secret = "app_key"
label = "Application key"
place = { in = "header", name = "X-Application-Key" }
```

```sh
bisa connector account add metrics --label work --secret api_key=@api.txt --secret app_key=@app.txt
```

**A client's own login** (`client_credentials`, RFC 6749 §4.4). For a platform that gives a
server-side app a client id and secret and no person to consent: the account holds the two, and
the platform trades them for an access token at `token_url`. There is no *Connect* and no browser
— the token is asked for when the first call needs one, kept in the keystore with its expiry,
used until a minute before it lapses, and asked for again then or when the platform answers 401
(once; a second 401 is the platform's answer). Calls at the same moment ask for one token between
them. `scopes` and `scope_join` (`space` · `comma`) spell the `scope` pair; `token_auth` says
where the client's id and secret travel (`form`, the default, or `basic` for an `Authorization:
Basic` header); `grant_type` is `client_credentials` unless the platform names its own; `params`
adds pairs to the token request, each a template over the account's parameters. The token
endpoint is a host the scheme declares by its URL, the deny list still read first. A platform
that refuses the client reads *the platform refused the client's id and secret; set them again*.
Setting the client's id or secret again, or editing the account's parameters, lets go of the
token kept for the old ones.

```toml
[connector]
name = "Meetings"
description = "A meetings platform reached as a server-side app."
base_url = "https://api.meetings.example"
hosts = ["api.meetings.example"]

[connector.auth]
scheme = "client_credentials"
token_url = "https://auth.meetings.example/oauth/token"
scopes = ["meeting:read"]
token_auth = "basic"
params = { account_id = "{account.account_id}" }

[[connector.params]]
name = "account_id"
label = "Account id"
required = true
```

```sh
bisa connector account add meetings --label ops --param account_id=… --secret client_id=@id.txt --secret client_secret=@stdin
```

`bisa connector show <connector>` says on its `secrets` line which fields an account must hold.

**What no scheme expresses yet.** A login that trades a username and password for a session
token, a request signed over its own bytes (AWS Signature Version 4, an HMAC of the body), OAuth
1.0a, an OAuth2 or client-credentials address that names the account (a tenant, a shop's own
domain), a granted token sent anywhere but `Authorization: Bearer`, and an OAuth2 consent with no
redirect at all. A platform that needs one of these cannot be written as a connector today;
[What is open](#what-is-open) names the ones this cost.

## Polling a platform

A connector step reads a platform when a run reaches it; a workflow's **`connector` start** reads
one on a schedule and begins a run for every item it has not seen
([Events and gateways](events.md#connector)): the connector, one of its read operations, an
account, the parameters as text, a cadence and the `key` that tells items apart. The event's
payload is `{ id, item }`, read by the start's input mapping. A writing operation is refused when
the workflow is saved; the first poll learns what is there and begins nothing; an item is held for
the content screen before it can begin anything, as everything from outside is.

```toml
[[workflow.steps]]
id = "new-mail"
name = "New mail arrives"
kind = "start"
on = { event = "connector", connector = "gmail", operation = "list_messages", key = "id", every = 900, params = { q = "is:unread newer_than:1d" } }
inputs = { message_id = "{event.payload.id}" }
guard = { overlap = "queue" }
then = ["triage"]
```

Turn the workflow On — in the designer's header, or `bisa workflow on <id>` — and the poll begins.

## Working with another workflow engine

A workflow here can start one in **Zapier**, **n8n** or **Camunda**, follow what it did there, and
be started by one of them. Neither direction needs anything of its own: out is a `connector` step,
in is a [`hook` start](events.md#hook) or a [`connector` start](#polling-a-platform).

### Starting a workflow there

| Engine | Connector · operation | What it starts | The account holds |
|---|---|---|---|
| Zapier | `zapier` · `trigger` | a Zap whose trigger is Webhooks by Zapier's *Catch Hook* | the hook's address |
| n8n Cloud | `n8n-webhook` · `trigger` | a published workflow that begins with a *Webhook* node — HTTP Method `POST`, Authentication `None` | the instance's name and the node's Production URL |
| Camunda 8 SaaS | `camunda` · `start_process` | an instance of a process, by its BPMN process id | the region, the cluster, and an API client's id and secret |

```toml
[[workflow.steps]]
id = "hand-over"
name = "Hand the order to the Zap"
kind = "connector"
connector = "zapier"
operation = "trigger"
params = { payload = "{steps.order.output}" }
unattended = true
```

`payload` is JSON: an upstream step's output whole, as here, or written out with its braces
doubled — `'{{"order": "{inputs.order}"}}'`. The same step with `connector = "n8n-webhook"` starts
the n8n workflow. Starting something outside is a write: the step wants an `approval` or a `human`
step before it, or `unattended = true`, as every write does.

**A webhook's address is its only lock.** Zapier says of a Catch Hook's, "Treat the URL like a
password or any other secret"; an n8n Webhook node with no authentication is guarded by its path
alone. So the address is the account's key
([A webhook: the key is the address](#a-webhook-the-key-is-the-address)): pasted whole, kept in
the keystore, shown as `…`, and never written in a workflow's definition, which syncs. One account
is one hook — a second Zap, or a second Webhook node, is a second account of the same connector,
named on the step.

**n8n has two connectors** because its two doors take different credentials: the API key (`n8n`)
reads workflows and executions, the Webhook node's address (`n8n-webhook`) starts one. They are
kept apart on purpose — the node hands every header it receives to the workflow it starts, so an
API key sent there would be written into that workflow's run.

**Camunda** starts a process outright, and speaks to one that is waiting:

```toml
[[workflow.steps]]
id = "start-fulfilment"
name = "Start the fulfilment process"
kind = "connector"
connector = "camunda"
operation = "start_process"
params = { process_id = "order-fulfilment", variables = "{steps.order.output}" }
unattended = true
then = ["tell-paid"]

[[workflow.steps]]
id = "tell-paid"
name = "Tell the process the payment arrived"
kind = "connector"
connector = "camunda"
operation = "correlate_message"
params = { name = "payment-received", correlation_key = "{inputs.order}" }
unattended = true
```

`start_process` answers the instance's key — `{steps.start-fulfilment.output.processInstanceKey}` —
without waiting for the instance to end. `publish_message` has the cluster buffer a message for
its time to live and does not wait for a process to take it; `correlate_message` hands one to a
process that is waiting now and answers the instance it reached; `broadcast_signal` reaches every
process that waits for the signal or starts on it.

### Following what it did

A webhook's answer says the request was taken, not what the workflow did with it.

| Engine | Read with | It says |
|---|---|---|
| n8n Cloud | `n8n` · `list_executions` (by `workflow` and `status`), `get_execution` | an execution's `status`: `success`, `error`, `running`, `waiting`, `canceled`, `crashed`, `new` or `unknown` |
| Camunda 8 SaaS | `camunda` · `get_process_instance`, `search_process_instances` (by process, by `state`, by incident) | an instance's `state` — `ACTIVE`, `COMPLETED`, `SUSPENDED` or `TERMINATED` — and whether it has an incident. An instance just started may not be found for a moment |
| Zapier | nothing | Zapier's pages name no API that reads a Zap's runs: have the Zap call back, as below |

### Being started by one

**Called.** A `hook` start marked `public = true` answers `POST /hooks/{host}/{step}` to a caller
that sends the start's secret in `X-Bisa-Token`, once `events.public_hooks` is on
([Events § Hooks](events.md#hooks)). Each engine has a step that makes such a call:

| Engine | Its step | Where the secret goes |
|---|---|---|
| Zapier | a *Webhooks by Zapier* action — `POST`, or `Custom Request` | its **Headers** fields |
| n8n | the *HTTP Request* node | its headers, *Using Fields Below* or *Using JSON* |
| Camunda | the *REST connector* | its **API key** authentication, in **Headers**, the API key name `X-Bisa-Token` and the value a secret of the cluster |

The body is the event's payload, read by the start's input mapping. The node opens no network
interface by itself: a hosted engine reaches it only through a tunnel you set up, and the address
it calls is that tunnel's.

**Polled.** A `connector` start reads one of the reads above on a cadence and begins a run for
every item it has not seen — no door to open:

```toml
[[workflow.steps]]
id = "n8n-failed"
name = "An n8n execution failed"
kind = "start"
on = { event = "connector", connector = "n8n", operation = "list_executions", key = "id", every = 900, params = { status = "error" } }
inputs = { execution = "{event.payload.id}" }
then = ["look"]
```

Camunda's `search_process_instances` polls the same way with `key = "processInstanceKey"`:
`params = { incident = "true" }` begins a run for each instance with an incident the poll has not
seen, among the hundred newest unless `max` says more.

## When a call fails

Every call — a step's, a start's poll, an account check, an agent's read — goes through one
door, and holds up the same way:

- **A deadline.** The operation's `timeout_secs`, else the engine's own `connector_timeout_secs`
  (60 s — a field of the engine's configuration, not a setting), covers the whole call: every
  attempt, every wait, every page, and the token refresh a call needs on its way.
- **Retries, by what is safe.** A read is tried three times on a 429, a 500–504, a lost connection
  or a timeout, backing off from half a second to eight with jitter and honouring `Retry-After` up
  to thirty seconds. A **write** is retried only on a 429 or a 503 — an answer that says the
  request was not taken — and, when it carries a key, on a 502 or a 504 too; never on a 500, a
  timeout or a lost connection, where the platform may have done the thing. A `put`, a `patch` or
  a `delete` is held to the write rules whatever its definition calls it.
- **A write is keyed or stopped.** An operation with an `idempotency` header sends the same key on
  every attempt of the same visit of the same step of the same run — a retry, the step's own
  `retries`, a restart — so the platform does it once; each iteration of a loop, and each time a
  run comes back to the step, is a write of its own with a key of its own. A write the platform
  **took** whose answer could not be used — the selected field is missing, the answer is too
  large or does not fit the step's output — is stopped too, and says *the platform took the
  write*: sending it again would do it twice. A write **without** a key that fails ambiguously (a timeout, a
  connection lost after it was made, a 5xx after sending) is **stopped**: the step fails whatever
  `retries` it had, `on_fail` decides, and the reason says *the platform may have received it —
  check there before running this step again*. A restart that finds such a write running stops it
  the same way instead of sending it again. A connection that was never made, a paused host or a
  refusal is retried as before: nothing reached the platform.
- **A circuit per host.** Five failures in a row (a timeout, a lost connection, a 5xx) pause every
  call to that host for thirty seconds; a call in the pause fails at once with *calls to it are
  paused*, one probe goes through when the pause ends, and its success closes the circuit. A
  refusal — a 4xx, a bad parameter, a denied host — never opens it; a probe whose call is dropped
  before it answers — a stopped run, a deadline above the call — is let go, and the next call after
  the pause is the probe.
- **A redirect is a refusal.** A connector follows no redirect: a 3xx names a definition's wrong
  URL, in the platform's own `Location`, and is never a reason to stop a write. A dated
  `Retry-After` is read against the clock.
- **A check has a budget.** *Check* waits twenty seconds for the platform (1 to 60 at the caller's
  word), the wait for a permit included, and says *unreachable* when it runs out; a check already
  running for the account is joined, not doubled.
- **A poll loses nothing.** A start that polls remembers an item only once it wrote the
  occurrence down: one that met a full backlog or a spent minute's budget is found again at the
  next poll, in order. An item over 64 KiB fires with its key and `oversize_bytes` in place of
  the item. Polls run four at a time on a ticker of their own, so one slow platform holds neither
  another poll nor a schedule.
- **Never a proxy on the way to this machine.** A call to a loopback address — however it is
  spelled — goes direct, whatever proxy the environment or Settings › Network names.
- **A cap per connector.** `connectors.concurrency` (4 by default, a machine setting) is how many
  calls one connector has in flight at once; the next waits for a permit. A `for_each` fanning out
  twenty calls does not hammer the platform, and the platform's own rate limit is still honoured
  call by call.
- **Pages.** A read whose operation `page`s is followed across its cursor under the one deadline.
- **A stopped run stops its call.** Withdrawing or stopping a run — a goal's, or one in the
  workspace — aborts a `connector` step's call in flight; nothing waits on a platform for a step
  nobody reads any more.

## Agents

**Who may call** is the workspace's word, `connectors.agents` — a project may say its own:
*everyone* (the default), *assigned* — agents that carry the **Connectors** skill, and the
platform's own agents always — or *nobody*. A refusal is a sentence, said before a definition, an
account or a secret is read. A workflow's `connector` step is not an agent's call: the setting
does not touch it.

An agent — any session, not only the Workflow Agent — **lists** the connectors installed here
(`list_connectors`: each platform's operations, which read and which write, whether an account is
connected; never a secret) and **reads** through one with `call_connector`: the connector, a read
operation, an account or the default, the parameters as text. The call is the same call a step
makes — the host policy, the deadline (the operation's plus the engine's overhead, the wait for a
permit included, so a read behind a full pool is refused in the operation's time), the cap, the
circuit — and its answer comes back **redacted**
and then **screened as content from outside** the way a page or a code-host review is
([11 — Security](../architecture/11-security.md)), bounded to 16 KiB (`truncated` says when). An
operation that **writes** is refused to the tool by name: a write is a workflow `connector` step
behind an `approval` or `human` step — or one the person marked **unattended** — never something a
session does on its own word. The validator holds the workflow to that: a writing step with no gate
upstream and no `unattended: true` is refused (`ungated_write`), and the designer's step form shows
the switch beside the writes warning.

## What a call may reach

A call reaches only the hosts its connector declares. Two settings sit on top: `security.net.deny_hosts`
forbids a host whatever a definition says, and `security.net.allow_hosts` allows one beyond a
connector's own; deny wins — for the operation's host, and for an OAuth2 scheme's consent page and
token endpoint too, which are hosts the scheme declares by its own URLs: the flow reaches them as a
call reaches the operations' hosts, with no row in `hosts` and nothing to allow by hand. A refusal is a guard decision in the Pulse and the journal, with the
method and host as its subject. The credential is applied to the one request that leaves this
machine and appears nowhere else: not in the step's output, not in an error, not in a prompt — and
an answer that echoes a secret back, or mints one, goes through the redactor before it becomes a
step's output, a signal or an agent's reading.
Details: [11 — Security § Outbound hosts](../architecture/11-security.md#outbound-hosts).

## What is open

What the connectors do not do yet, said so nobody finds it by surprise.

**Platforms left out.** Three were planned as built-ins and are not: **Salesforce**, whose
documentation could not be read when the built-ins were written, and nothing is written from
memory; **Dropbox**, whose documentation takes a plain-`http` redirect only for "localhost URIs"
and does not say `127.0.0.1` — this platform's redirect — is one; **Shopify**, which no longer
gives a store owner a permanent token, and whose replacement signs in at an address on the shop's
own domain and sends its token in a header of its own. Each can be a custom connector where your
account's setup allows it.

**Operations left out of a built-in**, each said at the top of its file with the reason: a
Bitbucket issue tracker, a Sentry comment, a OneDrive upload and download, a reply in an Intercom
conversation, a message into a Teams chat, HubSpot search and notes, Asana search, Figma's project
lists, Outlook's `$search`; n8n's publish, unpublish and its own run call (it wants run data and a
destination node, and refuses a workflow whose trigger waits for an outside event); Camunda's
`awaitCompletion`, tenants, and a start by a definition's key; Zapier's `silent/` ending and Catch
Raw Hook. A Webhook node behind Basic, Header or JWT auth is a custom connector with that scheme.
Nothing built in deletes, merges, moves money or sends to a list.

**One page.** No built-in follows a platform's pages: a list read returns the first page, sized by
its *At most* where the platform takes one (ClickUp's tasks and Bitbucket's lists do not). A
custom copy of a definition can declare `page`.

**One host.** A built-in calls the platform's main hosted address: a self-managed GitLab or
Sentry, a self-hosted n8n, a Self-Managed Camunda, SendGrid's EU host and a Microsoft app
registered for one directory only want a custom connector — for n8n, a copy of the built-in with
its `base_url` and `hosts` naming your own address; for Camunda, those two and the sign-in, which
is your installation's own.

**No check for four.** Google Sheets and Google Docs name no *Check*: neither API has a read that
takes no id. Zapier and n8n Webhook name none either: a webhook has no read, and every request to
one starts the workflow behind it — the first step that calls it is the proof.

**Text is trimmed.** Space and line breaks at the two ends of a parameter's value are not sent —
it matters where a platform reads them, as Google Docs' `append_text` does.

**Not checked against a live account.** Every built-in is held, request by request, to what its
platform's documentation says; none was called against the platform while it was written. The
first *Check* on your account is the first real one — Todoist most of all, whose reference could
not be read past its first sections.
