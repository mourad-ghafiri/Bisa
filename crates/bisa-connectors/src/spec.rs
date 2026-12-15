//! The call-shaped mirror of a connector definition.
//!
//! The domain's `Connector` and `Operation` live in `bisa-core`, which
//! this crate cannot see; the engine maps one operation of one connector into
//! a [`CallSpec`] once, and everything here reads that. The shapes are the
//! same words as the definition's so the mapping is a copy, not a translation.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::time::Duration;

/// An HTTP method the definition may name.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "UPPERCASE")]
pub enum Method {
    Get,
    Post,
    Put,
    Patch,
    Delete,
    Head,
}

impl Method {
    pub fn as_str(self) -> &'static str {
        match self {
            Method::Get => "GET",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Patch => "PATCH",
            Method::Delete => "DELETE",
            Method::Head => "HEAD",
        }
    }
}

/// Where an API key travels.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(tag = "in", rename_all = "snake_case")]
pub enum KeyPlace {
    Header {
        name: String,
    },
    Query {
        name: String,
    },
    /// In the address itself: the key is the first part of the path, right
    /// after the base URL's own and before the operation's — a webhook's
    /// address, whose path is the secret.
    Path,
}

/// How an account proves itself to the platform.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(tag = "scheme", rename_all = "snake_case")]
pub enum AuthSpec {
    /// No credential at all — a public API, or a loopback service.
    None,
    /// A key in a header, a query parameter or the address; `prefix` is
    /// written verbatim before the key (`"Token "`).
    ApiKey {
        place: KeyPlace,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        prefix: Option<String>,
        /// The keys sent beside the first, each from a field of its own.
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        extra_keys: Vec<ExtraKey>,
    },
    /// `Authorization: Bearer <token>` from a pasted long-lived token.
    Bearer,
    /// `Authorization: Basic base64(username:password)`.
    Basic,
    /// Authorization code with PKCE; the tokens are minted by the flow and
    /// refreshed here before they expire.
    OAuth2 {
        authorization_url: String,
        token_url: String,
        #[serde(default)]
        scopes: Vec<String>,
        #[serde(default = "yes")]
        pkce: bool,
        /// Extra pairs on the authorization URL (`access_type=offline`) and,
        /// for `token_auth = "basic"`, how the client authenticates at the
        /// token endpoint.
        #[serde(default)]
        extra: BTreeMap<String, String>,
        /// The name the client's id travels under — `client_id` (RFC 6749)
        /// unless the platform spells it otherwise (`client_key`).
        #[serde(default = "default_client_id_param")]
        client_id_param: String,
        /// How the scopes are joined on the authorization URL.
        #[serde(default)]
        scope_join: ScopeJoin,
        /// How the PKCE challenge is written.
        #[serde(default)]
        code_challenge: ChallengeEncoding,
    },
    /// A token this crate signs at each request with the account's private
    /// key and sends as `Authorization: Bearer`; `claims` and `header` are
    /// templates over `{account.<param>}`, `iat` and `exp` are the clock's.
    Jwt {
        alg: JwtAlg,
        claims: BTreeMap<String, String>,
        #[serde(default)]
        header: BTreeMap<String, String>,
        ttl_secs: u64,
    },
    /// The client-credentials grant: the account's client id and secret are
    /// traded at `token_url` for an access token, which is kept with its
    /// expiry and asked for again when it lapses or is refused.
    ClientCredentials {
        token_url: String,
        #[serde(default)]
        scopes: Vec<String>,
        #[serde(default)]
        scope_join: ScopeJoin,
        #[serde(default)]
        token_auth: TokenAuth,
        /// The grant's name in the token request.
        grant_type: String,
        /// More pairs of the token request, templates over `{account.…}`.
        #[serde(default)]
        params: BTreeMap<String, String>,
    },
}

impl AuthSpec {
    /// Whether the scheme's credential is an access token this crate asks
    /// a token endpoint for — and so can ask for again.
    pub fn mints_tokens(&self) -> bool {
        matches!(
            self,
            AuthSpec::OAuth2 { .. } | AuthSpec::ClientCredentials { .. }
        )
    }
}

/// One more key of an `api_key` scheme: the account's field that holds it,
/// and where it travels.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct ExtraKey {
    pub field: crate::creds::Field,
    pub place: KeyPlace,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub prefix: Option<String>,
}

/// Where a client's id and secret travel in a token request.
#[derive(
    Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema,
)]
#[serde(rename_all = "snake_case")]
pub enum TokenAuth {
    /// In the form, as `client_id` and `client_secret`.
    #[default]
    Form,
    /// In an `Authorization: Basic` header.
    Basic,
}

fn yes() -> bool {
    true
}

/// The RFC 6749 name of the client's id.
pub const DEFAULT_CLIENT_ID_PARAM: &str = "client_id";

fn default_client_id_param() -> String {
    DEFAULT_CLIENT_ID_PARAM.to_string()
}

/// How an OAuth2 scheme joins its scopes on the authorization URL: RFC
/// 6749's space, or the comma some platforms read instead.
#[derive(
    Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema,
)]
#[serde(rename_all = "snake_case")]
pub enum ScopeJoin {
    #[default]
    Space,
    Comma,
}

impl ScopeJoin {
    pub fn separator(self) -> &'static str {
        match self {
            ScopeJoin::Space => " ",
            ScopeJoin::Comma => ",",
        }
    }
}

/// How an OAuth2 scheme writes the PKCE challenge of its verifier: RFC
/// 7636's base64url of the SHA-256, or the hex some platforms read under
/// the same `S256` word.
#[derive(
    Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema,
)]
#[serde(rename_all = "snake_case")]
pub enum ChallengeEncoding {
    #[default]
    Base64url,
    Hex,
}

/// The signing algorithms a `jwt` scheme may name, by their JOSE words.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "UPPERCASE")]
pub enum JwtAlg {
    Es256,
    Rs256,
}

impl JwtAlg {
    pub fn as_str(self) -> &'static str {
        match self {
            JwtAlg::Es256 => "ES256",
            JwtAlg::Rs256 => "RS256",
        }
    }
}

/// The kind a parameter's rendered text is read as.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum ParamKind {
    Text,
    Number,
    Bool,
    Json,
    /// A path the [`crate::files::Files`] port reads; the bytes travel in a
    /// multipart part or a raw body and never through a template.
    File,
    /// A slash-separated path on the platform: in a URL path its slashes
    /// stay and each segment is percent-encoded on its own; elsewhere text.
    Path,
}

impl ParamKind {
    pub fn as_str(self) -> &'static str {
        match self {
            ParamKind::Text => "text",
            ParamKind::Number => "number",
            ParamKind::Bool => "bool",
            ParamKind::Json => "json",
            ParamKind::File => "file",
            ParamKind::Path => "path",
        }
    }
}

/// What an operation sends, by the definition's `kind` — one encoder each in
/// [`crate::body`].
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum CallBody {
    /// `application/json`; a leaf that is exactly one typed placeholder
    /// becomes the typed value.
    Json { value: serde_json::Value },
    /// `application/x-www-form-urlencoded`; a field naming an absent
    /// optional parameter is dropped.
    Form { fields: BTreeMap<String, String> },
    /// `multipart/form-data`; text parts are templates, file parts carry a
    /// `file` parameter's bytes.
    Multipart { parts: Vec<Part> },
    /// One parameter's bytes under `content_type`.
    Raw { content_type: String, from: String },
}

/// One part of a multipart body.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct Part {
    pub name: String,
    #[serde(flatten)]
    pub source: PartSource,
    #[serde(default)]
    pub filename: Option<String>,
    #[serde(default)]
    pub content_type: Option<String>,
}

/// Where a part's bytes come from.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
#[serde(untagged)]
pub enum PartSource {
    File { file: String },
    Text { text: String },
}

/// One parameter an operation takes.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct ParamSpec {
    pub name: String,
    pub kind: ParamKind,
    #[serde(default)]
    pub required: bool,
    /// What the call sends when the step leaves the parameter unset — a
    /// value of its kind, judged by the core at the definition's door and
    /// inserted untouched here.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub default: Option<serde_json::Value>,
}

/// A header the client fills with the caller's key, so the platform can tell
/// a resend from a second request: the same key on a retry, a step run again
/// and a restart means the write happens once. Only a writing operation has
/// one; the caller decides the key (`CallSpec::idempotency_key`).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct Idempotency {
    pub header: String,
}

/// How an operation pages: the optional `text` parameter the cursor rides in,
/// the dotted path in the answer that names the next cursor, and how many
/// pages at most. The client follows the cursor while the answer names one
/// and pages remain, under the one deadline, and joins the pages' selected
/// arrays into one.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct Paging {
    pub cursor_param: String,
    pub next_cursor: String,
    pub max_pages: u8,
}

/// What a 2xx answer must say for the call to have succeeded — for the
/// platforms that answer a failure with a 200: Slack's `ok`, a GraphQL
/// answer's `errors`, a status page's `authenticated`. Exactly one of
/// `equals` and `absent`; a miss is a refusal whose sentence is read at
/// `reason` when the answer has one.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct Expect {
    /// A dotted path into the answer.
    pub path: String,
    /// The value the path must hold.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub equals: Option<serde_json::Value>,
    /// The path must resolve to nothing, `null` or an empty list.
    #[serde(default)]
    pub absent: bool,
    /// A dotted path to the platform's sentence when the expectation fails.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

/// One operation of one connector, ready to call.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, schemars::JsonSchema)]
pub struct CallSpec {
    /// The connector's id, for messages.
    pub connector: String,
    /// The operation's id, for messages.
    pub operation: String,
    /// A template over `{account.<param>}` only; its host must be in `hosts`.
    pub base_url: String,
    /// The hosts this connector may reach: `host[:port]`, or `*.suffix`.
    pub hosts: Vec<String>,
    /// Accept a self-signed certificate — allowed for loopback hosts only.
    #[serde(default)]
    pub insecure_tls: bool,
    pub auth: AuthSpec,
    pub method: Method,
    /// A template over `{account.…}` and `{params.…}`, joined under the base URL's path.
    pub path: String,
    /// Query pairs whose values are templates; a pair whose value renders
    /// empty from an absent optional parameter is dropped.
    #[serde(default)]
    pub query: BTreeMap<String, String>,
    /// Extra headers whose values are templates.
    #[serde(default)]
    pub headers: BTreeMap<String, String>,
    /// What the request carries, and how it is encoded.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub body: Option<CallBody>,
    #[serde(default)]
    pub params: Vec<ParamSpec>,
    /// A dotted path into the response JSON that becomes the step's output.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub select: Option<String>,
    /// What a 2xx answer must say to count as a success; read before `select`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub expect: Option<Expect>,
    /// A `select` the answer does not hold is an empty list, not a fault: for
    /// a platform that leaves a list out of an answer that has nothing in it.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub or_empty: bool,
    /// Whether the operation changes something on the platform — a write is
    /// retried only where the platform promises the retry is safe.
    #[serde(default)]
    pub writes: bool,
    /// The header a write's key travels in, when the platform honours one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub idempotency: Option<Idempotency>,
    /// The caller's key for this call — the same for every attempt of the
    /// same work. Sent only when `idempotency` names a header.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub idempotency_key: Option<String>,
    /// How the operation pages, when it does.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub page: Option<Paging>,
    /// The whole call's deadline, including retries and every page.
    #[serde(with = "secs")]
    #[schemars(with = "u64")]
    pub timeout: Duration,
}

impl CallSpec {
    /// The parameter named `name`, if the operation takes one.
    pub fn param(&self, name: &str) -> Option<&ParamSpec> {
        self.params.iter().find(|p| p.name == name)
    }
}

mod secs {
    use serde::{Deserialize, Deserializer, Serialize, Serializer};
    use std::time::Duration;

    pub fn serialize<S: Serializer>(d: &Duration, s: S) -> Result<S::Ok, S::Error> {
        d.as_secs().serialize(s)
    }

    pub fn deserialize<'de, D: Deserializer<'de>>(d: D) -> Result<Duration, D::Error> {
        u64::deserialize(d).map(Duration::from_secs)
    }
}

#[cfg(test)]
mod edge_tests {
    use super::*;

    /// Every method and every parameter kind has its word on the wire.
    #[test]
    fn every_method_and_kind_has_its_word() {
        assert_eq!(Method::Patch.as_str(), "PATCH");
        assert_eq!(Method::Delete.as_str(), "DELETE");
        assert_eq!(Method::Head.as_str(), "HEAD");
        assert_eq!(ParamKind::Text.as_str(), "text");
        assert_eq!(ParamKind::Json.as_str(), "json");
        assert_eq!(ParamKind::Number.as_str(), "number");
        assert_eq!(ParamKind::Bool.as_str(), "bool");
        assert_eq!(ParamKind::File.as_str(), "file");
        assert_eq!(ParamKind::Path.as_str(), "path");
    }

    /// An OAuth2 scheme written without its dialect reads with the RFCs'
    /// words: PKCE on, the client id under `client_id`.
    #[test]
    fn an_oauth2_scheme_without_a_dialect_reads_with_the_rfcs_words() {
        let scheme: AuthSpec = serde_json::from_value(serde_json::json!({
            "scheme": "o_auth2",
            "authorization_url": "https://auth.example.com/authorize",
            "token_url": "https://auth.example.com/token",
            "scopes": ["read"]
        }))
        .unwrap();
        let AuthSpec::OAuth2 {
            pkce,
            client_id_param,
            ..
        } = scheme
        else {
            panic!("an oauth2 scheme");
        };
        assert!(pkce);
        assert_eq!(client_id_param, DEFAULT_CLIENT_ID_PARAM);
    }

    /// A call's deadline is written and read as whole seconds.
    #[test]
    fn a_deadline_is_written_and_read_as_seconds() {
        #[derive(serde::Serialize, serde::Deserialize)]
        struct Timed {
            #[serde(with = "secs")]
            timeout: std::time::Duration,
        }
        let text = serde_json::to_string(&Timed {
            timeout: std::time::Duration::from_secs(45),
        })
        .unwrap();
        assert_eq!(text, r#"{"timeout":45}"#);
        let back: Timed = serde_json::from_str(&text).unwrap();
        assert_eq!(back.timeout, std::time::Duration::from_secs(45));
    }
}
