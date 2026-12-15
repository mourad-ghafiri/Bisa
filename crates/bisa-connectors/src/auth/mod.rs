//! How an account proves itself: one signer per scheme behind one trait. A
//! signer reads the credential a scheme needs from what the account holds,
//! and writes it onto a request — a header, a query pair, a token it signs
//! on the spot. What was exposed on the way is returned so the caller can
//! scrub it from anything it says afterwards.

mod api_key;
mod basic;
mod bearer;
mod client_credentials;
mod jwt;
mod oauth2;

use crate::creds::{Credential, Stored};
use crate::error::ConnectorError;
use crate::http::Request;
use crate::spec::AuthSpec;
use serde_json::Value;
use std::collections::BTreeMap;

pub use jwt::{parse_pem, Pem};

/// The strings a request now carries that must never appear in a message.
#[derive(Clone, Debug, Default)]
pub struct Applied {
    pub secrets: Vec<String>,
}

/// What a signer may read besides the credential: the clock, for a token's
/// life, and the account's non-secret parameters, for its claims.
#[derive(Clone, Copy, Debug)]
pub struct SignContext<'a> {
    pub now: u64,
    pub account: &'a BTreeMap<String, Value>,
}

/// One scheme's way of proving who is calling.
pub trait AuthSigner {
    /// The credential the scheme needs, from what the account holds; a
    /// missing field is named so the person knows what to set.
    fn credential_for(&self, stored: &Stored) -> Result<Credential, ConnectorError>;

    /// Write the credential onto the request as the scheme says.
    fn apply(
        &self,
        credential: &Credential,
        req: &mut Request,
        cx: &SignContext<'_>,
    ) -> Result<Applied, ConnectorError>;
}

/// The signer a scheme names — the one place the schemes meet the signers.
pub fn signer_for(auth: &AuthSpec) -> Box<dyn AuthSigner + '_> {
    match auth {
        AuthSpec::None => Box::new(NoAuth),
        AuthSpec::ApiKey {
            place,
            prefix,
            extra_keys,
        } => Box::new(api_key::ApiKeySigner {
            place,
            prefix: prefix.as_deref(),
            extra: extra_keys,
        }),
        AuthSpec::Bearer => Box::new(bearer::BearerSigner),
        AuthSpec::Basic => Box::new(basic::BasicSigner),
        AuthSpec::OAuth2 { .. } => Box::new(oauth2::OAuth2Signer),
        AuthSpec::ClientCredentials { .. } => Box::new(client_credentials::ClientCredentialsSigner),
        AuthSpec::Jwt {
            alg,
            claims,
            header,
            ttl_secs,
        } => Box::new(jwt::JwtSigner {
            alg: *alg,
            claims,
            header,
            ttl_secs: *ttl_secs,
        }),
    }
}

/// The credential a scheme needs, from what the account holds.
pub fn credential_for(auth: &AuthSpec, stored: &Stored) -> Result<Credential, ConnectorError> {
    signer_for(auth).credential_for(stored)
}

/// Write the credential onto the request as the scheme says, and the
/// platform's user agent when the definition set none.
pub fn apply(
    auth: &AuthSpec,
    credential: &Credential,
    req: &mut Request,
    cx: &SignContext<'_>,
) -> Result<Applied, ConnectorError> {
    let applied = signer_for(auth).apply(credential, req, cx)?;
    if req.header("user-agent").is_none() {
        req.headers.push(("user-agent".into(), "bisa".into()));
    }
    Ok(applied)
}

/// The field a scheme needs, or the sentence for its absence.
fn need(
    stored: &Stored,
    field: crate::creds::Field,
) -> Result<crate::creds::Secret, ConnectorError> {
    stored.field(field).cloned().ok_or_else(|| {
        ConnectorError::NotAuthenticated(format!("{field} is not set for this account"))
    })
}

/// The scheme's word for a credential of another shape — a programming
/// error, never a person's.
fn mismatch(scheme: &str) -> ConnectorError {
    ConnectorError::BadDefinition(format!("the credential does not fit the {scheme} scheme"))
}

/// An open API, or one the account's parameters address by themselves.
struct NoAuth;

impl AuthSigner for NoAuth {
    fn credential_for(&self, _stored: &Stored) -> Result<Credential, ConnectorError> {
        Ok(Credential::None)
    }

    fn apply(
        &self,
        _credential: &Credential,
        _req: &mut Request,
        _cx: &SignContext<'_>,
    ) -> Result<Applied, ConnectorError> {
        Ok(Applied::default())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::creds::Field;
    use crate::spec::{KeyPlace, Method};
    use std::time::Duration;

    fn request() -> Request {
        Request::new(
            Method::Get,
            url::Url::parse("https://api.example.com/v1/x").unwrap(),
            Duration::from_secs(5),
        )
    }

    fn cx<'a>(account: &'a BTreeMap<String, Value>) -> SignContext<'a> {
        SignContext {
            now: 1_000,
            account,
        }
    }

    #[test]
    fn a_missing_field_is_named_and_nothing_is_applied() {
        let err = credential_for(&AuthSpec::Bearer, &Stored::default()).unwrap_err();
        assert!(
            matches!(err, ConnectorError::NotAuthenticated(m) if m == "token is not set for this account")
        );
        let err = credential_for(
            &AuthSpec::Basic,
            &Stored::default().with(Field::Username, "u"),
        )
        .unwrap_err();
        assert!(err.to_string().contains("password"));
        assert!(matches!(
            credential_for(&AuthSpec::None, &Stored::default()).unwrap(),
            Credential::None
        ));
        let jwt = AuthSpec::Jwt {
            alg: crate::spec::JwtAlg::Es256,
            claims: BTreeMap::new(),
            header: BTreeMap::new(),
            ttl_secs: 60,
        };
        let err = credential_for(&jwt, &Stored::default()).unwrap_err();
        assert!(err.to_string().contains("private_key is not set"));
    }

    /// A request as the builder leaves it: `base` is the base URL's own
    /// path, `rest` the operation's.
    fn request_under(base: &str, rest: &str) -> Request {
        Request::new(
            Method::Post,
            url::Url::parse(&format!("https://hooks.example.com{base}{rest}")).unwrap(),
            Duration::from_secs(5),
        )
        .with_base_path_len(base.len())
    }

    fn key_in_the_address(key: &str, req: &mut Request) -> Result<Applied, ConnectorError> {
        apply(
            &AuthSpec::ApiKey {
                place: KeyPlace::Path,
                prefix: None,
                extra_keys: vec![],
            },
            &Credential::ApiKey {
                key: crate::Secret::new(key),
                extra: vec![],
            },
            req,
            &cx(&BTreeMap::new()),
        )
    }

    #[test]
    fn a_key_in_the_address_goes_right_after_the_base_and_is_never_shown() {
        // After the base URL's own path, before the operation's.
        let mut req = request_under("/hooks/catch", "/");
        let applied = key_in_the_address("1234567/abcdefg", &mut req).unwrap();
        assert_eq!(
            req.url.as_str(),
            "https://hooks.example.com/hooks/catch/1234567/abcdefg/"
        );
        // Whole, and part by part: a refusal names the hook, seldom the path.
        assert_eq!(
            applied.secrets,
            vec!["1234567/abcdefg", "1234567", "abcdefg"]
        );
        let shown = format!("{req:?}");
        assert!(
            !shown.contains("1234567") && !shown.contains("abcdefg"),
            "{shown}"
        );
        // The address is shown with the key's place marked, the rest whole.
        assert_eq!(
            req.shown_url(),
            "https://hooks.example.com/hooks/catch/%E2%80%A6/"
        );
        assert!(shown.contains(&req.shown_url()), "{shown}");

        // A base with no path of its own: the key leads.
        let mut req = request_under("", "/v1/x");
        key_in_the_address("k9", &mut req).unwrap();
        assert_eq!(req.url.as_str(), "https://hooks.example.com/k9/v1/x");
        assert!(!format!("{req:?}").contains("k9"));
        // The whole path the base's — an operation with no path of its own —
        // and the key ends the address: no slash is added after it.
        for (base, sent) in [
            ("/services/", "https://hooks.example.com/services/T0/B0/k9"),
            ("/services", "https://hooks.example.com/services/T0/B0/k9"),
            ("/", "https://hooks.example.com/T0/B0/k9"),
        ] {
            let mut req = request_under(base, "");
            key_in_the_address("T0/B0/k9", &mut req).unwrap();
            assert_eq!(req.url.as_str(), sent, "{base}");
            assert!(
                req.shown_url().ends_with("/%E2%80%A6"),
                "{}",
                req.shown_url()
            );
        }

        // A slash at either end is dropped; one part is one part.
        let mut req = request_under("/hooks/catch", "/");
        let applied = key_in_the_address("/1234567/abcdefg/", &mut req).unwrap();
        assert_eq!(req.url.path(), "/hooks/catch/1234567/abcdefg/");
        assert_eq!(
            applied.secrets,
            vec!["/1234567/abcdefg/", "1234567/abcdefg", "1234567", "abcdefg"]
        );
        let mut req = request_under("/services", "");
        let applied = key_in_the_address("T0-only", &mut req).unwrap();
        assert_eq!(req.url.path(), "/services/T0-only");
        assert_eq!(applied.secrets, vec!["T0-only"]);

        // Each part encoded on its own, the slashes between them kept — and
        // the encoded forms are among what was exposed, since that is how
        // the address carries them.
        let mut req = request_under("/hooks/catch", "/");
        let applied = key_in_the_address("a b/c+d?", &mut req).unwrap();
        assert_eq!(req.url.path(), "/hooks/catch/a%20b/c%2Bd%3F/");
        assert_eq!(
            applied.secrets,
            vec![
                "a b/c+d?",
                "a%20b/c%2Bd%3F",
                "a b",
                "c+d?",
                "a%20b",
                "c%2Bd%3F"
            ]
        );
        let shown = format!("{req:?}");
        assert!(
            !shown.contains("a%20b") && !shown.contains("c%2Bd"),
            "{shown}"
        );
    }

    #[test]
    fn a_whole_address_pasted_as_the_key_is_taken_for_its_part_after_the_connector_s_own() {
        let mut req = request_under("/hooks/catch", "/");
        let whole = "https://hooks.example.com/hooks/catch/1234567/abcdefg/";
        let applied = key_in_the_address(whole, &mut req).unwrap();
        assert_eq!(req.url.as_str(), whole);
        assert_eq!(
            applied.secrets,
            vec![whole, "1234567/abcdefg", "1234567", "abcdefg"]
        );
        assert!(!format!("{req:?}").contains("abcdefg"));

        // Another service's address is not this connector's: refused, and
        // never sent anywhere.
        for other in [
            "https://hooks.elsewhere.example/hooks/catch/1234567/abcdefg",
            "https://hooks.example.com/another/1234567/abcdefg",
            "http://hooks.example.com/hooks/catch/1234567/abcdefg",
        ] {
            let mut req = request_under("/hooks/catch", "/");
            let err = key_in_the_address(other, &mut req).unwrap_err();
            assert!(matches!(err, ConnectorError::NotAuthenticated(_)), "{err}");
            assert_eq!(req.url.path(), "/hooks/catch/", "{other}");
        }
    }

    #[test]
    fn a_key_that_cannot_be_part_of_an_address_is_refused_without_being_said() {
        for key in [
            "/",
            "//",
            "a//b",
            "..",
            "../secret-up",
            "secret-in/./it",
            "secret-in/..",
        ] {
            let mut req = request_under("/hooks/catch", "/");
            let err = key_in_the_address(key, &mut req).unwrap_err();
            assert!(
                matches!(&err, ConnectorError::NotAuthenticated(m) if m.starts_with("api_key cannot be part of this connector's address")),
                "{key}: {err}"
            );
            assert!(!err.to_string().contains("secret"), "{err}");
            assert_eq!(req.url.path(), "/hooks/catch/", "{key}");
            assert_eq!(req.shown_url(), req.url.as_str(), "{key}");
        }
    }

    #[test]
    fn a_second_key_in_the_address_is_the_definition_s_fault() {
        let mut req = request_under("/hooks/catch", "/");
        let err = apply(
            &AuthSpec::ApiKey {
                place: KeyPlace::Path,
                prefix: None,
                extra_keys: vec![crate::spec::ExtraKey {
                    field: Field::AppKey,
                    place: KeyPlace::Path,
                    prefix: None,
                }],
            },
            &Credential::ApiKey {
                key: crate::Secret::new("first-key"),
                extra: vec![crate::Secret::new("second-key")],
            },
            &mut req,
            &cx(&BTreeMap::new()),
        )
        .unwrap_err();
        assert!(
            matches!(&err, ConnectorError::BadDefinition(m) if m == "two keys are placed in the address, where one may be"),
            "{err}"
        );
    }

    #[test]
    fn each_scheme_writes_its_own_place_and_reports_what_it_exposed() {
        let account = BTreeMap::new();
        let mut req = request();
        let applied = apply(
            &AuthSpec::ApiKey {
                place: KeyPlace::Query { name: "key".into() },
                prefix: None,
                extra_keys: vec![],
            },
            &Credential::ApiKey {
                key: crate::Secret::new("k1"),
                extra: vec![],
            },
            &mut req,
            &cx(&account),
        )
        .unwrap();
        assert_eq!(req.url.query(), Some("key=k1"));
        assert_eq!(applied.secrets, vec!["k1"]);
        assert!(!format!("{req:?}").contains("k1"), "{req:?}");

        let mut req = request();
        apply(
            &AuthSpec::ApiKey {
                place: KeyPlace::Header {
                    name: "X-Api-Key".into(),
                },
                prefix: Some("Token ".into()),
                extra_keys: vec![],
            },
            &Credential::ApiKey {
                key: crate::Secret::new("k2"),
                extra: vec![],
            },
            &mut req,
            &cx(&account),
        )
        .unwrap();
        assert_eq!(req.header("x-api-key"), Some("Token k2"));
        assert!(!format!("{req:?}").contains("k2"));

        let mut req = request();
        let applied = apply(
            &AuthSpec::Basic,
            &Credential::Basic {
                username: "u".into(),
                password: crate::Secret::new("p"),
            },
            &mut req,
            &cx(&account),
        )
        .unwrap();
        assert_eq!(req.header("authorization"), Some("Basic dTpw"));
        assert!(applied.secrets.contains(&"u:p".to_string()));
        assert_eq!(req.header("user-agent"), Some("bisa"));

        let mut req = request();
        let err = apply(
            &AuthSpec::Bearer,
            &Credential::Basic {
                username: "u".into(),
                password: crate::Secret::new("p"),
            },
            &mut req,
            &cx(&account),
        )
        .unwrap_err();
        assert!(matches!(err, ConnectorError::BadDefinition(_)));
    }
}
