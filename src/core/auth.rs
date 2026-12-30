use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::core::admin::{constant_time_eq, hash_secret_sha256};
use crate::core::sync::current_epoch_ms;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserAccount {
    /// Lowercase normalized username key (unique).
    pub username: String,
    /// Original display casing chosen by the user.
    pub username_display: String,
    pub pin_salt: String,
    pub pin_hash: String,
    pub created_at_ms: u64,
}

impl UserAccount {
    pub fn new(username_key: String, username_display: String, pin: &str) -> Self {
        let pin_salt = Uuid::new_v4().to_string();
        let pin_hash = hash_secret_sha256(&pin_salt, pin.trim());
        Self {
            username: username_key,
            username_display,
            pin_salt,
            pin_hash,
            created_at_ms: current_epoch_ms(),
        }
    }

    pub fn verify_pin(&self, candidate_pin: &str) -> bool {
        let candidate_hash = hash_secret_sha256(&self.pin_salt, candidate_pin.trim());
        constant_time_eq(&self.pin_hash, &candidate_hash)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserSession {
    pub token: String,
    pub username: String,
    pub created_at_ms: u64,
    pub last_seen_ms: u64,
}

impl UserSession {
    pub fn new(username_key: &str) -> Self {
        let now = current_epoch_ms();
        let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
        Self {
            token,
            username: username_key.to_string(),
            created_at_ms: now,
            last_seen_ms: now,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthSettings {
    pub registration_open: bool,
    pub legacy_playlists_imported: bool,
}

impl Default for AuthSettings {
    fn default() -> Self {
        Self {
            registration_open: true,
            legacy_playlists_imported: false,
        }
    }
}

/// Validates and normalizes a username (`3..=24` chars, ASCII `[a-zA-Z0-9._-]`).
/// Returns `(lowercase_key, display_name)`.
pub fn normalize_username(raw: &str) -> Result<(String, String), String> {
    let trimmed = raw.trim();
    let len = trimmed.chars().count();
    if len < 3 || len > 24 {
        return Err("Username harus terdiri dari 3 hingga 24 karakter.".to_string());
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-')
    {
        return Err(
            "Username hanya boleh berisi huruf, angka, titik (.), garis bawah (_), atau strip (-)."
                .to_string(),
        );
    }
    Ok((trimmed.to_ascii_lowercase(), trimmed.to_string()))
}

/// Validates that an account PIN is strictly 6 ASCII numeric digits.
pub fn validate_account_pin(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.len() != 6 || !trimmed.bytes().all(|b| b.is_ascii_digit()) {
        return Err("PIN akun harus tepat 6 digit angka (contoh: 123456).".to_string());
    }
    Ok(trimmed.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_username_and_pin_validation() {
        let (key, disp) = normalize_username("  Faisal_99  ").unwrap();
        assert_eq!(key, "faisal_99");
        assert_eq!(disp, "Faisal_99");
        assert!(normalize_username("ab").is_err());
        assert!(normalize_username("nama dengan spasi").is_err());
        assert!(normalize_username("a".repeat(25).as_str()).is_err());

        assert_eq!(validate_account_pin(" 048291 ").unwrap(), "048291");
        assert!(validate_account_pin("12345").is_err());
        assert!(validate_account_pin("1234567").is_err());
        assert!(validate_account_pin("12a456").is_err());
    }

    #[test]
    fn test_user_account_pin_hash_and_session() {
        let acct = UserAccount::new("faisal".to_string(), "Faisal".to_string(), "654321");
        assert!(acct.verify_pin("654321"));
        assert!(!acct.verify_pin("123456"));
        assert_eq!(acct.pin_hash.len(), 64);

        let sess = UserSession::new("faisal");
        assert_eq!(sess.username, "faisal");
        assert!(sess.token.len() >= 32);
    }
}
