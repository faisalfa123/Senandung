use std::collections::HashMap;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::core::db::Database;
use crate::core::sync::current_epoch_ms;
use crate::utils::system::AppConfig;

#[derive(Debug, Clone, Copy, Serialize)]
pub struct SecurityQuestion {
    pub id: &'static str,
    pub text: &'static str,
}

pub const SECURITY_QUESTIONS: &[SecurityQuestion] = &[
    SecurityQuestion {
        id: "pet",
        text: "Nama hewan peliharaan pertama Anda?",
    },
    SecurityQuestion {
        id: "mother_city",
        text: "Kota kelahiran ibu Anda?",
    },
    SecurityQuestion {
        id: "elementary",
        text: "Nama sekolah dasar pertama Anda?",
    },
    SecurityQuestion {
        id: "childhood_food",
        text: "Makanan favorit Anda saat kecil?",
    },
    SecurityQuestion {
        id: "first_street",
        text: "Nama jalan tempat tinggal pertama Anda?",
    },
];

pub fn find_security_question(id: &str) -> Option<&'static SecurityQuestion> {
    SECURITY_QUESTIONS.iter().find(|q| q.id == id)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdminConfig {
    pub pin_salt: String,
    pub pin_hash: String,
    pub recovery_question_id: Option<String>,
    pub recovery_salt: Option<String>,
    pub recovery_answer_hash: Option<String>,
    pub updated_at_ms: u64,
}

impl AdminConfig {
    pub fn has_recovery(&self) -> bool {
        self.recovery_question_id.is_some()
            && self.recovery_salt.is_some()
            && self.recovery_answer_hash.is_some()
    }

    pub fn recovery_question_text(&self) -> Option<&'static str> {
        self.recovery_question_id
            .as_deref()
            .and_then(find_security_question)
            .map(|q| q.text)
    }

    pub fn new_with_pin(pin: &str) -> Self {
        let pin_salt = Uuid::new_v4().to_string();
        let pin_hash = hash_secret_sha256(&pin_salt, pin.trim());
        Self {
            pin_salt,
            pin_hash,
            recovery_question_id: None,
            recovery_salt: None,
            recovery_answer_hash: None,
            updated_at_ms: current_epoch_ms(),
        }
    }

    pub fn set_pin(&mut self, new_pin: &str) {
        let salt = Uuid::new_v4().to_string();
        self.pin_hash = hash_secret_sha256(&salt, new_pin.trim());
        self.pin_salt = salt;
        self.updated_at_ms = current_epoch_ms();
    }

    pub fn set_recovery(&mut self, question_id: &str, answer: &str) {
        let salt = Uuid::new_v4().to_string();
        let normalized = normalize_recovery_answer(answer);
        self.recovery_question_id = Some(question_id.to_string());
        self.recovery_answer_hash = Some(hash_secret_sha256(&salt, &normalized));
        self.recovery_salt = Some(salt);
        self.updated_at_ms = current_epoch_ms();
    }

    pub fn verify_pin(&self, candidate_pin: &str) -> bool {
        let candidate_hash = hash_secret_sha256(&self.pin_salt, candidate_pin.trim());
        constant_time_eq(&self.pin_hash, &candidate_hash)
    }

    pub fn verify_recovery_answer(&self, candidate_answer: &str) -> bool {
        let (Some(salt), Some(expected_hash)) =
            (&self.recovery_salt, &self.recovery_answer_hash)
        else {
            return false;
        };
        let normalized = normalize_recovery_answer(candidate_answer);
        let candidate_hash = hash_secret_sha256(salt, &normalized);
        constant_time_eq(expected_hash, &candidate_hash)
    }
}

pub fn hash_secret_sha256(salt: &str, secret: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("senandung:v3:{}:{}", salt, secret).as_bytes());
    let digest = hasher.finalize();
    let mut hex = String::with_capacity(64);
    for b in digest {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{:02x}", b);
    }
    hex
}

pub fn normalize_recovery_answer(answer: &str) -> String {
    answer
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

pub fn constant_time_eq(a: &str, b: &str) -> bool {
    let a_bytes = a.as_bytes();
    let b_bytes = b.as_bytes();
    if a_bytes.len() != b_bytes.len() {
        return false;
    }
    let mut diff: u8 = 0;
    for (&x, &y) in a_bytes.iter().zip(b_bytes.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn validate_pin(pin: &str) -> Result<(), &'static str> {
    let len = pin.trim().chars().count();
    if len < 4 {
        return Err("Admin PIN minimal 4 karakter.");
    }
    if len > 32 {
        return Err("Admin PIN maksimal 32 karakter.");
    }
    Ok(())
}

pub fn validate_recovery(question_id: &str, answer: &str) -> Result<(), &'static str> {
    if find_security_question(question_id).is_none() {
        return Err("Pertanyaan keamanan tidak valid.");
    }
    let norm = normalize_recovery_answer(answer);
    let len = norm.chars().count();
    if len < 2 {
        return Err("Jawaban pertanyaan keamanan minimal 2 karakter.");
    }
    if len > 120 {
        return Err("Jawaban pertanyaan keamanan maksimal 120 karakter.");
    }
    Ok(())
}

#[derive(Debug, Clone, Default)]
struct RateBucket {
    failures: u32,
    window_start_ms: u64,
    locked_until_ms: u64,
}

#[derive(Debug, Default)]
pub struct AdminRateLimiter {
    buckets: HashMap<String, RateBucket>,
}

impl AdminRateLimiter {
    const MAX_ATTEMPTS: u32 = 5;
    const WINDOW_MS: u64 = 60_000;

    pub fn new() -> Self {
        Self {
            buckets: HashMap::new(),
        }
    }

    pub fn check_allowed(&mut self, bucket: &str, now_ms: u64) -> Result<(), u64> {
        let entry = self.buckets.entry(bucket.to_string()).or_default();
        if entry.locked_until_ms > now_ms {
            let remaining_ms = entry.locked_until_ms - now_ms;
            return Err(remaining_ms.div_ceil(1000).max(1));
        }
        if entry.locked_until_ms != 0 && now_ms >= entry.locked_until_ms {
            entry.failures = 0;
            entry.window_start_ms = 0;
            entry.locked_until_ms = 0;
        }
        Ok(())
    }

    pub fn record_failure(&mut self, bucket: &str, now_ms: u64) {
        let entry = self.buckets.entry(bucket.to_string()).or_default();
        if entry.window_start_ms == 0 || now_ms.saturating_sub(entry.window_start_ms) > Self::WINDOW_MS {
            entry.window_start_ms = now_ms;
            entry.failures = 1;
            entry.locked_until_ms = 0;
        } else {
            entry.failures += 1;
            if entry.failures >= Self::MAX_ATTEMPTS {
                entry.locked_until_ms = now_ms + Self::WINDOW_MS;
            }
        }
    }

    pub fn record_success(&mut self, bucket: &str) {
        self.buckets.remove(bucket);
    }
}

/// Seeds Admin PIN from CLI/env/`.env` ONLY if Sled DB does not yet hold an AdminConfig.
/// Persisted UI updates or resets remain authoritative across restarts.
pub fn seed_admin_from_config(db: &Database, config: &AppConfig) {
    let Ok(existing) = db.load_admin_config() else {
        return;
    };
    if existing.is_some() {
        return;
    }

    let Some(ref raw_pin) = config.admin_pin_seed else {
        return;
    };
    if validate_pin(raw_pin).is_err() {
        eprintln!("[WARN] SENANDUNG_ADMIN_PIN diabaikan karena panjang PIN harus 4-32 karakter.");
        return;
    }

    let mut cfg = AdminConfig::new_with_pin(raw_pin);
    if let (Some(q_id), Some(ans)) = (
        config.recovery_question_seed.as_deref(),
        config.recovery_answer_seed.as_deref(),
    ) {
        if validate_recovery(q_id, ans).is_ok() {
            cfg.set_recovery(q_id, ans);
        }
    }
    let _ = db.save_admin_config(&cfg);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sha256_hashing_and_pin_verify() {
        let mut cfg = AdminConfig::new_with_pin("1234");
        assert!(cfg.verify_pin("1234"));
        assert!(cfg.verify_pin(" 1234 "));
        assert!(!cfg.verify_pin("4321"));
        assert_eq!(cfg.pin_hash.len(), 64);

        cfg.set_recovery("pet", "  Kucing   Oren ");
        assert!(cfg.has_recovery());
        assert!(cfg.verify_recovery_answer("kucing oren"));
        assert!(cfg.verify_recovery_answer("KUCING   OREN"));
        assert!(!cfg.verify_recovery_answer("anjing hitam"));
    }

    #[test]
    fn test_admin_rate_limiter_lockout_and_reset() {
        let mut limiter = AdminRateLimiter::new();
        let start = 100_000;
        for i in 0..5 {
            assert!(limiter.check_allowed("pin", start + i * 100).is_ok());
            limiter.record_failure("pin", start + i * 100);
        }
        let locked = limiter.check_allowed("pin", start + 1_000);
        assert!(locked.is_err());
        assert!(locked.unwrap_err() >= 59);

        // After 60s window expires, attempts are allowed again
        assert!(limiter.check_allowed("pin", start + 61_000).is_ok());

        // Separate bucket stays independent
        assert!(limiter.check_allowed("recovery", start + 1_000).is_ok());
    }
}
