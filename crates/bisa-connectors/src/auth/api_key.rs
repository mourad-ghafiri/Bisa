//! A key sent in a header, a query parameter or the address itself, with an
//! optional prefix before it (`Token `, `Bot `) — and, where a platform asks
//! for more than one, each further key in a place of its own.
//!
//! A key in the address is the first part of the path, right after the base
//! URL's own and before the operation's: `https://hooks.example/catch` +
//! `123/abc` + `/` is `https://hooks.example/catch/123/abc/`. It is what a
//! webhook's address is — the path is the secret — so the request shows `…`
//! there, and the key as the address carries it, whole and part by part,
//! joins what was exposed. A webhook is handed over as one address, and that
//! is what a person pastes: a key that begins with the connector's own
//! address is taken for what follows it.

use super::{mismatch, need, Applied, AuthSigner, SignContext};
use crate::creds::{Credential, Field, Secret, Stored};
use crate::error::ConnectorError;
use crate::http::Request;
use crate::spec::{ExtraKey, KeyPlace};
use crate::template::{self, Encode};

pub struct ApiKeySigner<'a> {
    pub place: &'a KeyPlace,
    pub prefix: Option<&'a str>,
    pub extra: &'a [ExtraKey],
}

impl AuthSigner for ApiKeySigner<'_> {
    fn credential_for(&self, stored: &Stored) -> Result<Credential, ConnectorError> {
        let key = need(stored, Field::ApiKey)?;
        let extra = self
            .extra
            .iter()
            .map(|k| need(stored, k.field))
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Credential::ApiKey { key, extra })
    }

    fn apply(
        &self,
        credential: &Credential,
        req: &mut Request,
        _cx: &SignContext<'_>,
    ) -> Result<Applied, ConnectorError> {
        let Credential::ApiKey { key, extra } = credential else {
            // LCOV_EXCL_START: the store hands each scheme its own kind; the arm keeps the match total
            return Err(mismatch("api_key"));
            // LCOV_EXCL_STOP
        };
        if extra.len() != self.extra.len() {
            // LCOV_EXCL_START: `credential_for` reads one secret per key of the same scheme; the arm keeps the pairing honest
            return Err(mismatch("api_key"));
            // LCOV_EXCL_STOP
        }
        let mut applied = Applied::default();
        write_key(req, self.place, self.prefix, key, &mut applied)?;
        for (spec, secret) in self.extra.iter().zip(extra) {
            write_key(
                req,
                &spec.place,
                spec.prefix.as_deref(),
                secret,
                &mut applied,
            )?;
        }
        Ok(applied)
    }
}

/// One key in its place, hidden from the request's `Debug` and named among
/// what the request exposed. A key that cannot be part of an address is
/// refused before anything is written.
fn write_key(
    req: &mut Request,
    place: &KeyPlace,
    prefix: Option<&str>,
    key: &Secret,
    applied: &mut Applied,
) -> Result<(), ConnectorError> {
    let value = format!("{}{}", prefix.unwrap_or_default(), key.expose());
    applied.secrets.push(key.expose().to_string());
    match place {
        KeyPlace::Header { name } => {
            req.hidden_headers.push(name.to_ascii_lowercase());
            req.headers.push((name.clone(), value));
        }
        KeyPlace::Query { name } => {
            req.url.query_pairs_mut().append_pair(name, &value);
            req.secret_query.push(name.clone());
        }
        KeyPlace::Path => {
            // The whole address, pasted: what follows the connector's own.
            let own = req.base_address();
            let written = value.strip_prefix(&own).unwrap_or(&value);
            let tail = path_key(written)?;
            if !req.carry_in_path(&tail) {
                return Err(ConnectorError::BadDefinition(
                    "two keys are placed in the address, where one may be".into(),
                ));
            }
            // Beside the key as written: the key as the address carries
            // it, and each of its parts both ways — a platform's refusal
            // names the hook, seldom the whole path.
            for form in std::iter::once(tail.as_str())
                .chain(written.trim_matches('/').split('/'))
                .chain(tail.split('/'))
            {
                if form != key.expose() && !applied.secrets.iter().any(|s| s == form) {
                    applied.secrets.push(form.to_string());
                }
            }
        }
    }
    Ok(())
}

/// A key as the address carries it: its parts, each percent-encoded on its
/// own, joined by the slashes it was written with (one at either end is
/// dropped). A key that names no part, an empty one, or one that would climb
/// (`.`, `..`) — another service's address, pasted whole, is one — is the
/// account's mistake, said without the key, which a message must never carry.
fn path_key(value: &str) -> Result<String, ConnectorError> {
    let refused = || {
        ConnectorError::NotAuthenticated(
            "api_key cannot be part of this connector's address: give the address this connector calls, whole, or the part of it after the connector's own — parts separated by single slashes, none of them `.` or `..`"
                .into(),
        )
    };
    let tail = template::encoded(Encode::Path, "api_key", value).map_err(|_| refused())?;
    if tail.split('/').any(|part| part == "." || part == "..") {
        return Err(refused());
    }
    Ok(tail)
}
