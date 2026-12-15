//! The wire: a request as this crate builds it, a response as the transport
//! read it, and the one transport over `reqwest`. A test substitutes a
//! transport and nothing leaves the machine.

use crate::spec::Method;
use async_trait::async_trait;
use bisa_http::Clients;
use std::fmt;
use std::sync::{Arc, OnceLock};
use std::time::Duration;
use url::Url;

/// A request ready to send. Its `Debug` hides every credential-carrying
/// header, query pair and part of the path, so a request can be logged
/// without leaking.
#[derive(Clone)]
pub struct Request {
    pub method: Method,
    pub url: Url,
    pub headers: Vec<(String, String)>,
    pub body: Option<Vec<u8>>,
    pub timeout: Duration,
    /// Header names whose values are credentials — hidden in `Debug`.
    pub hidden_headers: Vec<String>,
    /// The query parameters carrying a credential — hidden in `Debug`.
    pub secret_query: Vec<String>,
    /// How much of the URL's path is the base URL's own: where a key placed
    /// in the address goes — right after it, before the operation's path
    /// ([`Request::carry_in_path`]). Nothing for a request no base built.
    base_path_len: usize,
    /// The path as it may be shown, once a key was written into the real
    /// one — what `Debug` says in its place.
    shown_path: Option<String>,
}

impl Request {
    pub fn new(method: Method, url: Url, timeout: Duration) -> Self {
        Self {
            method,
            url,
            headers: Vec::new(),
            body: None,
            timeout,
            hidden_headers: vec!["authorization".into()],
            secret_query: Vec::new(),
            base_path_len: 0,
            shown_path: None,
        }
    }

    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .iter()
            .find(|(k, _)| k.eq_ignore_ascii_case(name))
            .map(|(_, v)| v.as_str())
    }

    /// The same request, told how much of its path is the base URL's own.
    /// The builder says it (`request::build_request`); a request nothing
    /// built keeps a key placed in the address at the front of its path.
    pub fn with_base_path_len(mut self, len: usize) -> Self {
        self.base_path_len = len;
        self
    }

    /// The path cut where a key placed in the address goes: the base URL's
    /// own, less the slash that may end it, and the operation's. A URL's
    /// path is percent-encoded ASCII, so any length within it is a boundary.
    fn path_parts(&self) -> (&str, &str) {
        let path = self.url.path();
        let (base, rest) = path.split_at(self.base_path_len.min(path.len()));
        (base.trim_end_matches('/'), rest)
    }

    /// The address a key in the path follows — the origin and the base
    /// URL's own path, with the slash that ends them.
    pub fn base_address(&self) -> String {
        let (base, _) = self.path_parts();
        format!("{}{base}/", self.url.origin().ascii_serialization())
    }

    /// Write `tail` — a key as an address carries it, each part already
    /// encoded — into the path right after the base URL's own, and show `…`
    /// in its place from here on. `false`, and nothing written, when a key
    /// is there already: the first one's hiding would show the second.
    pub fn carry_in_path(&mut self, tail: &str) -> bool {
        if self.shown_path.is_some() {
            return false;
        }
        let (base, rest) = self.path_parts();
        let (real, shown) = (format!("{base}/{tail}{rest}"), format!("{base}/…{rest}"));
        self.url.set_path(&real);
        self.shown_path = Some(shown);
        true
    }

    /// The URL with a credential-carrying query value, and a key written
    /// into the path, each replaced by `…`.
    pub fn shown_url(&self) -> String {
        let mut shown = self.url.clone();
        if let Some(path) = &self.shown_path {
            shown.set_path(path);
        }
        if self.secret_query.is_empty() {
            return shown.to_string();
        }
        let pairs: Vec<(String, String)> = self
            .url
            .query_pairs()
            .map(|(k, v)| {
                let v = if self.secret_query.iter().any(|secret| k == secret.as_str()) {
                    "…".to_string()
                } else {
                    v.into_owned()
                };
                (k.into_owned(), v)
            })
            .collect();
        shown.query_pairs_mut().clear().extend_pairs(pairs);
        shown.to_string()
    }
}

impl fmt::Debug for Request {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let headers: Vec<(&str, &str)> = self
            .headers
            .iter()
            .map(|(k, v)| {
                let hidden = self
                    .hidden_headers
                    .iter()
                    .any(|h| h.eq_ignore_ascii_case(k));
                (k.as_str(), if hidden { "…" } else { v.as_str() })
            })
            .collect();
        f.debug_struct("Request")
            .field("method", &self.method.as_str())
            .field("url", &self.shown_url())
            .field("headers", &headers)
            .field("body_bytes", &self.body.as_ref().map_or(0, Vec::len))
            .field("timeout", &self.timeout)
            .finish()
    }
}

/// What came back.
#[derive(Clone, Debug)]
pub struct Response {
    pub status: u16,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Response {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .iter()
            .find(|(k, _)| k.eq_ignore_ascii_case(name))
            .map(|(_, v)| v.as_str())
    }
}

/// Why a request produced no response at all. `Connect` never left this
/// machine and is safe to send again; `Lost` went out and no answer came —
/// the connection closed or broke before one — so the platform may have
/// had it, and a write is never sent again on it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum TransportError {
    Connect(String),
    Timeout,
    Body(String),
    Lost(String),
    /// The request could not be built on this machine — a header value with
    /// a line break in it, say, from a secret pasted with one. Nothing was
    /// sent and no host was asked: not the host's failure, and not worth a
    /// second try.
    Unsendable(String),
}

impl fmt::Display for TransportError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TransportError::Connect(why) => write!(f, "cannot connect: {why}"),
            TransportError::Timeout => f.write_str("timed out"),
            TransportError::Body(why) => write!(f, "cannot read the answer: {why}"),
            TransportError::Lost(why) => write!(f, "the answer never came: {why}"),
            TransportError::Unsendable(why) => write!(f, "the request could not be built: {why}"),
        }
    }
}

/// One request, one response. `insecure_loopback` asks for the client that
/// accepts a self-signed certificate; a transport may only honour it for a
/// loopback host, which [`crate::hosts::check`] has already established.
#[async_trait]
pub trait HttpTransport: Send + Sync {
    async fn send(
        &self,
        req: &Request,
        insecure_loopback: bool,
    ) -> Result<Response, TransportError>;
}

/// The real transport over the engine's clients (`bisa-http`): the
/// `strict` one — no redirects, since a redirect could leave the declared
/// host — for every outside platform, under the proxy and the HTTP version
/// the person chose, swapped under every call when they change; and a
/// second client, built once, for a loopback service with its own
/// certificate; and a third for any other service on this machine — never
/// a proxy on the way to this machine, whichever way the address is
/// spelled and whatever the environment or the person's proxy says: a
/// call to `127.0.0.1` handed to a proxy is a credential handed to it.
pub struct ReqwestTransport {
    http: Arc<Clients>,
    insecure: OnceLock<Arc<reqwest::Client>>,
    direct: OnceLock<Arc<reqwest::Client>>,
}

impl Default for ReqwestTransport {
    fn default() -> Self {
        Self::new()
    }
}

impl ReqwestTransport {
    /// Over the process's shared clients — a test's, or a caller with no
    /// engine behind it.
    pub fn new() -> Self {
        Self::with_http(Clients::shared())
    }

    /// Over the engine's clients.
    pub fn with_http(http: Arc<Clients>) -> Self {
        Self {
            http,
            insecure: OnceLock::new(),
            direct: OnceLock::new(),
        }
    }

    fn client(&self, insecure_loopback: bool, to_this_machine: bool) -> Arc<reqwest::Client> {
        if to_this_machine && !insecure_loopback {
            return Arc::clone(self.direct.get_or_init(|| {
                match Clients::loopback_builder()
                    .redirect(reqwest::redirect::Policy::none())
                    .build()
                {
                    Ok(client) => Arc::new(client),
                    // LCOV_EXCL_START: the same builder built the shared clients at boot; a failure here cannot be staged
                    Err(e) => {
                        tracing::error!(
                            error = %e,
                            "the direct loopback client could not be built; the strict client stands in"
                        );
                        self.http.strict()
                    } // LCOV_EXCL_STOP
                }
            }));
        }
        if insecure_loopback {
            Arc::clone(self.insecure.get_or_init(|| {
                match Clients::loopback_builder()
                    .redirect(reqwest::redirect::Policy::none())
                    .danger_accept_invalid_certs(true)
                    .build()
                {
                    Ok(client) => Arc::new(client),
                    // LCOV_EXCL_START: the same builder built the shared clients at boot; a failure here cannot be staged
                    Err(e) => {
                        // Never a default client — one that follows redirects
                        // off the declared host: the strict client stands in,
                        // and a self-signed certificate is refused, said once.
                        tracing::error!(
                            error = %e,
                            "the loopback client could not be built; the strict client stands in and a self-signed certificate is refused"
                        );
                        self.http.strict()
                    } // LCOV_EXCL_STOP
                }
            }))
        } else {
            self.http.strict()
        }
    }
}

#[async_trait]
impl HttpTransport for ReqwestTransport {
    async fn send(
        &self,
        req: &Request,
        insecure_loopback: bool,
    ) -> Result<Response, TransportError> {
        let method = reqwest::Method::from_bytes(req.method.as_str().as_bytes())
            // LCOV_EXCL_START: Method::as_str is always a token reqwest accepts; the arm keeps the Result total
            .map_err(|e| TransportError::Connect(e.to_string()))?;
        // LCOV_EXCL_STOP
        let to_this_machine = match req.url.host() {
            Some(url::Host::Domain(name)) => crate::hosts::is_loopback(name),
            Some(url::Host::Ipv4(a)) => crate::hosts::is_loopback(&a.to_string()),
            Some(url::Host::Ipv6(a)) => crate::hosts::is_loopback(&a.to_string()),
            None => false, // LCOV_EXCL_LINE: a request's URL is http(s), which always has a host
        };
        let mut builder = self
            .client(insecure_loopback, to_this_machine)
            .request(method, req.url.clone())
            .timeout(req.timeout);
        for (k, v) in &req.headers {
            builder = builder.header(k, v);
        }
        if let Some(body) = &req.body {
            builder = builder.body(body.clone());
        }
        let mut resp = builder.send().await.map_err(|e| {
            // reqwest's message can carry the URL, and the URL can carry a
            // credential in its query; the error names the cause only.
            if e.is_timeout() {
                TransportError::Timeout
            } else if e.is_builder() {
                // Never built, never sent: the definition's or the
                // credential's fault, said as such — read as a connection
                // failure it was retried and counted against the host, and
                // five of them opened the circuit for every account.
                TransportError::Unsendable(cause_of(&e))
            } else if e.is_connect() {
                // Never left this machine: safe to send again.
                TransportError::Connect(cause_of(&e))
            } else {
                // The request went out and the answer never came — the
                // connection closed before a response: the platform may
                // have had it.
                TransportError::Lost(cause_of(&e))
            }
        })?;
        let status = resp.status().as_u16();
        let headers = resp
            .headers()
            .iter()
            .filter_map(|(k, v)| v.to_str().ok().map(|v| (k.to_string(), v.to_string())))
            .collect();
        // Frame by frame, and no further than the cap plus one byte: the
        // reader (`outcome::parse`) judges `TooLarge` by length, and a
        // service that streams gigabytes is stopped after the first byte
        // past the cap rather than buffered whole and then measured.
        let mut body = Vec::new();
        while let Some(chunk) = resp
            .chunk()
            .await
            .map_err(|e| TransportError::Body(cause_of(&e)))?
        {
            let room = (crate::outcome::MAX_BODY_BYTES + 1).saturating_sub(body.len());
            body.extend_from_slice(&chunk[..chunk.len().min(room)]);
            if body.len() > crate::outcome::MAX_BODY_BYTES {
                break;
            }
        }
        Ok(Response {
            status,
            headers,
            body,
        })
    }
}

/// The innermost cause, without the URL reqwest prints beside it.
fn cause_of(e: &reqwest::Error) -> String {
    let mut source: &dyn std::error::Error = e;
    while let Some(next) = source.source() {
        source = next;
    }
    let text = source.to_string();
    if std::ptr::eq(source, e as &dyn std::error::Error) || text.is_empty() {
        // LCOV_EXCL_START: every reqwest failure reaching here carries an inner cause; the fallbacks keep the branch total
        if e.is_connect() {
            "connection refused".to_string()
        } else if e.is_request() {
            "the request could not be sent".to_string()
        } else {
            "request failed".to_string()
            // LCOV_EXCL_STOP
        }
    } else {
        text
    }
}
