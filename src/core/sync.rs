use std::time::{SystemTime, UNIX_EPOCH};

/// Jitter buffer in milliseconds added to scheduled playback timestamp so all devices
/// receive the WebSocket message and prepare Web Audio API buffers before playback starts.
pub const JITTER_BUFFER_MS: u64 = 350;

/// Returns the current server epoch timestamp in milliseconds.
pub fn current_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Calculates the NTP clock offset in milliseconds between client and server.
/// Formula: ntp_offset_ms = server_now_ms - client_sent_ms
pub fn calculate_ntp_offset(client_sent_ms: u64, server_receive_ms: u64) -> i64 {
    (server_receive_ms as i128 - client_sent_ms as i128) as i64
}

/// Calculates SNTP clock offset accounting for round-trip time (RTT).
/// Returns `(offset_ms, rtt_ms)` where `offset_ms = server_receive_ms + rtt/2 - client_recv_ms`.
#[allow(dead_code)]
pub fn calculate_ntp_offset_with_rtt(
    client_sent_ms: u64,
    server_receive_ms: u64,
    client_recv_ms: u64,
) -> (i64, u64) {
    let rtt_ms = client_recv_ms.saturating_sub(client_sent_ms);
    let est_server_now = server_receive_ms as i128 + (rtt_ms / 2) as i128;
    let offset_ms = (est_server_now - client_recv_ms as i128) as i64;
    (offset_ms, rtt_ms)
}

/// Multi-Sample Median NTP Filter (Phase 2 Task 2.1)
/// Calculates clock offsets from multiple (client_sent_ms, server_receive_ms) samples and returns the median offset.
/// Reduces jitter and network latency spikes across WiFi.
pub fn calculate_ntp_offset_median(samples: &[(u64, u64)]) -> i64 {
    if samples.is_empty() {
        return 0;
    }
    let mut offsets: Vec<i64> = samples
        .iter()
        .map(|&(client_sent, server_recv)| calculate_ntp_offset(client_sent, server_recv))
        .collect();
    offsets.sort_unstable();
    let mid = offsets.len() / 2;
    if offsets.len() % 2 == 1 {
        offsets[mid]
    } else {
        (offsets[mid - 1] + offsets[mid]) / 2
    }
}

/// Computes a synchronized future playback timestamp including the jitter buffer.
/// Ensures every connected client schedules playback at the exact same target time.
pub fn schedule_play_timestamp(ntp_offset_ms: i64) -> u64 {
    let now = current_epoch_ms();
    let adjusted = (now as i128) + (ntp_offset_ms as i128) + (JITTER_BUFFER_MS as i128);
    if adjusted < 0 {
        now + JITTER_BUFFER_MS
    } else {
        adjusted as u64
    }
}

/// Computes canonical server target play timestamp (epoch_ms + JITTER_BUFFER_MS).
pub fn target_server_play_timestamp() -> u64 {
    schedule_play_timestamp(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_calculate_ntp_offset_median() {
        // Samples: (client_sent, server_recv)
        // offsets = server_recv - client_sent
        let samples = vec![
            (1000, 1050), // offset: 50
            (1000, 1020), // offset: 20
            (1000, 1080), // offset: 80
            (1000, 1030), // offset: 30
            (1000, 1040), // offset: 40
        ];
        // Sorted offsets: [20, 30, 40, 50, 80], median = 40
        assert_eq!(calculate_ntp_offset_median(&samples), 40);

        // Empty samples
        assert_eq!(calculate_ntp_offset_median(&[]), 0);

        // Even samples: [10, 20, 30, 40], median = (20 + 30) / 2 = 25
        let even_samples = vec![
            (1000, 1010),
            (1000, 1040),
            (1000, 1020),
            (1000, 1030),
        ];
        assert_eq!(calculate_ntp_offset_median(&even_samples), 25);
    }

    #[test]
    fn test_calculate_ntp_offset_with_rtt() {
        // Client sends at 1000, server receives at 1540, client receives pong at 1080 (RTT = 80ms)
        // Estimated server time at client_recv = 1540 + 40 = 1580; offset = 1580 - 1080 = +500
        let (offset, rtt) = calculate_ntp_offset_with_rtt(1000, 1540, 1080);
        assert_eq!(rtt, 80);
        assert_eq!(offset, 500);

        // Negative clock offset (client ahead of server by 200ms)
        let (neg_offset, neg_rtt) = calculate_ntp_offset_with_rtt(2000, 1820, 2040);
        assert_eq!(neg_rtt, 40);
        assert_eq!(neg_offset, -200);
    }
}
