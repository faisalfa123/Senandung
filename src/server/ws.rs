use std::sync::Arc;
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State,
    },
    response::IntoResponse,
};
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::{broadcast, mpsc};
use uuid::Uuid;

use crate::core::state::{
    AppState, DeviceInfo, PlaylistDelta, RepeatMode, RoomBroadcastEvent, RoomHandle,
    DEFAULT_ROOM_ID,
};
use crate::core::sync::{
    calculate_ntp_offset, calculate_ntp_offset_median, current_epoch_ms,
    target_server_play_timestamp,
};

#[derive(Debug, Deserialize)]
#[serde(tag = "action")]
pub enum ClientWsAction {
    #[serde(rename = "join_room")]
    JoinRoom {
        room_id: Option<String>,
        device_name: Option<String>,
        arch: Option<String>,
        client_timestamp_ms: Option<u64>,
    },
    #[serde(rename = "leave_room")]
    LeaveRoom,
    #[serde(rename = "ntp_ping")]
    NtpPing {
        client_timestamp_ms: u64,
    },
    #[serde(rename = "play")]
    Play {
        track_index: Option<usize>,
        seek_position_sec: Option<f64>,
    },
    #[serde(rename = "pause")]
    Pause {
        seek_position_sec: Option<f64>,
    },
    #[serde(rename = "seek")]
    Seek {
        seek_position_sec: f64,
    },
    #[serde(rename = "next_track")]
    NextTrack,
    #[serde(rename = "prev_track")]
    PrevTrack,
    #[serde(rename = "track_ended")]
    TrackEnded {
        finished_index: usize,
    },
    #[serde(rename = "set_playback_mode")]
    SetPlaybackMode {
        shuffle_enabled: Option<bool>,
        repeat_mode: Option<RepeatMode>,
    },
    #[serde(rename = "select_track")]
    SelectTrack {
        track_index: usize,
    },
    #[serde(rename = "add_track")]
    AddTrack {
        track_id: String,
    },
    #[serde(rename = "remove_track")]
    RemoveTrack {
        track_id: String,
    },
    #[serde(rename = "reorder_playlist")]
    ReorderPlaylist {
        from_index: usize,
        to_index: usize,
    },
    #[serde(rename = "rename_device")]
    RenameDevice {
        device_name: String,
    },
}

#[derive(Debug, Serialize)]
pub struct NtpPongPayload {
    pub event: &'static str,
    pub client_timestamp_ms: u64,
    pub server_timestamp_ms: u64,
    pub ntp_offset_ms: i64,
}

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn recv_room_event(
    joined: &mut Option<(String, Arc<RoomHandle>, broadcast::Receiver<RoomBroadcastEvent>)>,
) -> Result<RoomBroadcastEvent, broadcast::error::RecvError> {
    match joined {
        Some((_, _, rx)) => rx.recv().await,
        None => std::future::pending().await,
    }
}

async fn handle_socket(socket: WebSocket, state: AppState) {
    let client_id = Uuid::new_v4().to_string();
    let (mut ws_sender, mut ws_receiver) = socket.split();
    let (direct_tx, mut direct_rx) = mpsc::unbounded_channel::<String>();

    let mut current_device_name = format!(
        "Senandung-{}-{}",
        state.config.arch,
        &client_id[..4].to_uppercase()
    );

    // Clients start in Solo mode (NOT subscribed to any room) until explicit join_room
    let mut joined_room: Option<(String, Arc<RoomHandle>, broadcast::Receiver<RoomBroadcastEvent>)> =
        None;
    let mut global_rx = state.global_tx.subscribe();
    let mut ntp_samples: Vec<(u64, u64)> = Vec::with_capacity(5);
    let mut latest_ntp_offset: i64 = 0;

    loop {
        tokio::select! {
            // Direct unicast message to this client (e.g. ntp_pong)
            maybe_direct = direct_rx.recv() => {
                let Some(msg_text) = maybe_direct else {
                    break;
                };
                if ws_sender.send(Message::Text(msg_text)).await.is_err() {
                    break;
                }
            }

            // Room broadcast event (only active when joined_room is Some)
            room_res = recv_room_event(&mut joined_room) => {
                match room_res {
                    Ok(event) => {
                        let deleted = matches!(event, RoomBroadcastEvent::RoomDeleted { .. });
                        if let Ok(json) = serde_json::to_string(&event) {
                            if ws_sender.send(Message::Text(json)).await.is_err() {
                                break;
                            }
                        }
                        if deleted {
                            joined_room = None;
                        }
                    }
                    Err(broadcast::error::RecvError::Lagged(_)) => {
                        if let Some((ref rid, ref handle, _)) = joined_room {
                            if state.is_room_alive(rid).await {
                                let mut snap = handle.state.read().await.clone();
                                snap.ntp_offset_ms = latest_ntp_offset;
                                snap.server_now_ms = current_epoch_ms();
                                let ev = RoomBroadcastEvent::RoomStateSnapshot(snap);
                                if let Ok(json) = serde_json::to_string(&ev) {
                                    if ws_sender.send(Message::Text(json)).await.is_err() {
                                        break;
                                    }
                                }
                            } else {
                                let del_ev = RoomBroadcastEvent::RoomDeleted {
                                    room_id: rid.clone(),
                                };
                                if let Ok(json) = serde_json::to_string(&del_ev) {
                                    let _ = ws_sender.send(Message::Text(json)).await;
                                }
                                joined_room = None;
                            }
                        }
                        continue;
                    }
                    Err(broadcast::error::RecvError::Closed) => {
                        joined_room = None;
                    }
                }
            }

            // Global server broadcast (graceful shutdown & download progress)
            global_res = global_rx.recv() => {
                match global_res {
                    Ok(global_event) => {
                        let is_shutdown = matches!(global_event, RoomBroadcastEvent::ServerShutdown { .. });
                        if let Ok(json) = serde_json::to_string(&global_event) {
                            if ws_sender.send(Message::Text(json)).await.is_err() {
                                break;
                            }
                        }
                        if is_shutdown {
                            let _ = ws_sender.send(Message::Close(None)).await;
                            break;
                        }
                    }
                    Err(broadcast::error::RecvError::Lagged(_)) => continue,
                    Err(broadcast::error::RecvError::Closed) => break,
                }
            }

            // Incoming client message
            maybe_msg = ws_receiver.next() => {
                let Some(Ok(msg)) = maybe_msg else {
                    break;
                };

                match msg {
                    Message::Text(text) => {
                        let Ok(action) = serde_json::from_str::<ClientWsAction>(&text) else {
                            continue;
                        };

                        match action {
                            ClientWsAction::JoinRoom {
                                room_id,
                                device_name,
                                arch,
                                client_timestamp_ms,
                            } => {
                                let target_room = room_id
                                    .unwrap_or_else(|| DEFAULT_ROOM_ID.to_string());
                                let target_room = if target_room.trim().is_empty() {
                                    DEFAULT_ROOM_ID.to_string()
                                } else {
                                    target_room.trim().to_string()
                                };

                                // Only allow joining rooms that already exist (Admins create rooms)
                                let Some(candidate_handle) = state.get_room_if_exists(&target_room).await else {
                                    let deny_event = RoomBroadcastEvent::JoinDenied {
                                        room_id: target_room,
                                        reason: "Room tidak ditemukan. Minta Admin membuat room terlebih dahulu.".to_string(),
                                    };
                                    if let Ok(deny_json) = serde_json::to_string(&deny_event) {
                                        let _ = ws_sender.send(Message::Text(deny_json)).await;
                                    }
                                    continue;
                                };

                                if let Some(name) = device_name {
                                    if !name.trim().is_empty() {
                                        current_device_name = name.trim().to_string();
                                    }
                                }
                                let device_arch = arch.unwrap_or_else(|| state.config.arch.clone());

                                // Leave previous room if switching rooms
                                if let Some((old_id, old_handle, _)) = joined_room.take() {
                                    if old_id != target_room {
                                        remove_user_from_room(&old_handle, &client_id).await;
                                    }
                                }

                                let new_rx = candidate_handle.tx.subscribe();
                                let server_now = current_epoch_ms();
                                let ntp_offset = client_timestamp_ms
                                    .map(|c_ts| calculate_ntp_offset(c_ts, server_now))
                                    .unwrap_or(0);
                                latest_ntp_offset = ntp_offset;

                                let (snapshot_for_client, users_list) = {
                                    let mut r_state = candidate_handle.state.write().await;
                                    r_state.connected_users.retain(|u| {
                                        u.client_id != client_id
                                            && !u.device_name.eq_ignore_ascii_case(&current_device_name)
                                    });
                                    r_state.connected_users.push(DeviceInfo {
                                        client_id: client_id.clone(),
                                        device_name: current_device_name.clone(),
                                        arch: device_arch,
                                        joined_at_ms: server_now,
                                    });

                                    let mut snap = r_state.clone();
                                    snap.ntp_offset_ms = ntp_offset;
                                    snap.server_now_ms = server_now;
                                    (snap, r_state.connected_users.clone())
                                };

                                joined_room = Some((target_room.clone(), candidate_handle.clone(), new_rx));

                                // Send immediate room_state_snapshot
                                let snapshot_event = RoomBroadcastEvent::RoomStateSnapshot(snapshot_for_client);
                                if let Ok(snap_json) = serde_json::to_string(&snapshot_event) {
                                    if ws_sender.send(Message::Text(snap_json)).await.is_err() {
                                        break;
                                    }
                                }

                                let _ = candidate_handle.tx.send(RoomBroadcastEvent::UsersUpdated {
                                    room_id: target_room,
                                    connected_users: users_list,
                                });
                            }

                            ClientWsAction::LeaveRoom => {
                                if let Some((_, old_handle, _)) = joined_room.take() {
                                    remove_user_from_room(&old_handle, &client_id).await;
                                }
                            }

                            ClientWsAction::NtpPing { client_timestamp_ms } => {
                                let server_now = current_epoch_ms();
                                ntp_samples.push((client_timestamp_ms, server_now));

                                let offset = if ntp_samples.len() >= 5 {
                                    let med = calculate_ntp_offset_median(&ntp_samples);
                                    ntp_samples.clear();
                                    med
                                } else {
                                    calculate_ntp_offset(client_timestamp_ms, server_now)
                                };
                                latest_ntp_offset = offset;

                                let pong = NtpPongPayload {
                                    event: "ntp_pong",
                                    client_timestamp_ms,
                                    server_timestamp_ms: server_now,
                                    ntp_offset_ms: offset,
                                };
                                if let Ok(json) = serde_json::to_string(&pong) {
                                    let _ = direct_tx.send(json);
                                }
                            }

                            ClientWsAction::Play { track_index, seek_position_sec } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let sync_event = {
                                    let mut r_state = room_handle.state.write().await;
                                    if r_state.playlist.is_empty() {
                                        continue;
                                    }
                                    if let Some(idx) = track_index {
                                        if idx < r_state.playlist.len() {
                                            r_state.current_track_index = idx;
                                        }
                                    }
                                    if let Some(pos) = seek_position_sec {
                                        r_state.seek_position_sec = pos.max(0.0);
                                    }
                                    r_state.is_playing = true;
                                    r_state.play_timestamp = target_server_play_timestamp();
                                    r_state.last_track_ended_ms = 0;
                                    let _ = state.db.save_room_state(&r_state);

                                    RoomBroadcastEvent::PlaybackSync {
                                        room_id: r_state.room_id.clone(),
                                        current_track_index: r_state.current_track_index,
                                        is_playing: r_state.is_playing,
                                        play_timestamp: r_state.play_timestamp,
                                        seek_position_sec: r_state.seek_position_sec,
                                        server_now_ms: current_epoch_ms(),
                                    }
                                };
                                let _ = room_handle.tx.send(sync_event);
                            }

                            ClientWsAction::Pause { seek_position_sec } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let sync_event = {
                                    let mut r_state = room_handle.state.write().await;
                                    if let Some(pos) = seek_position_sec {
                                        r_state.seek_position_sec = pos.max(0.0);
                                    }
                                    r_state.is_playing = false;
                                    r_state.play_timestamp = current_epoch_ms();
                                    let _ = state.db.save_room_state(&r_state);

                                    RoomBroadcastEvent::PlaybackSync {
                                        room_id: r_state.room_id.clone(),
                                        current_track_index: r_state.current_track_index,
                                        is_playing: r_state.is_playing,
                                        play_timestamp: r_state.play_timestamp,
                                        seek_position_sec: r_state.seek_position_sec,
                                        server_now_ms: current_epoch_ms(),
                                    }
                                };
                                let _ = room_handle.tx.send(sync_event);
                            }

                            ClientWsAction::Seek { seek_position_sec } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let sync_event = {
                                    let mut r_state = room_handle.state.write().await;
                                    r_state.seek_position_sec = seek_position_sec.max(0.0);
                                    r_state.play_timestamp = if r_state.is_playing {
                                        target_server_play_timestamp()
                                    } else {
                                        current_epoch_ms()
                                    };
                                    r_state.last_track_ended_ms = 0;

                                    RoomBroadcastEvent::PlaybackSync {
                                        room_id: r_state.room_id.clone(),
                                        current_track_index: r_state.current_track_index,
                                        is_playing: r_state.is_playing,
                                        play_timestamp: r_state.play_timestamp,
                                        seek_position_sec: r_state.seek_position_sec,
                                        server_now_ms: current_epoch_ms(),
                                    }
                                };
                                let _ = room_handle.tx.send(sync_event);
                            }

                            ClientWsAction::NextTrack => {
                                let Some((ref room_id, _, _)) = joined_room else {
                                    continue;
                                };
                                let _ = state.advance_to_next_track(room_id).await;
                            }

                            ClientWsAction::PrevTrack => {
                                let Some((ref room_id, _, _)) = joined_room else {
                                    continue;
                                };
                                let _ = state.go_to_prev_track(room_id).await;
                            }

                            ClientWsAction::TrackEnded { finished_index } => {
                                let Some((ref room_id, _, _)) = joined_room else {
                                    continue;
                                };
                                let _ = state.handle_room_track_ended(room_id, finished_index).await;
                            }

                            ClientWsAction::SetPlaybackMode {
                                shuffle_enabled,
                                repeat_mode,
                            } => {
                                let Some((ref room_id, _, _)) = joined_room else {
                                    continue;
                                };
                                let _ = state
                                    .set_room_playback_mode(room_id, shuffle_enabled, repeat_mode)
                                    .await;
                            }

                            ClientWsAction::SelectTrack { track_index } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let sync_event = {
                                    let mut r_state = room_handle.state.write().await;
                                    if track_index >= r_state.playlist.len() {
                                        continue;
                                    }
                                    r_state.current_track_index = track_index;
                                    r_state.seek_position_sec = 0.0;
                                    r_state.is_playing = true;
                                    r_state.play_timestamp = target_server_play_timestamp();
                                    r_state.last_track_ended_ms = 0;
                                    let _ = state.db.save_room_state(&r_state);

                                    RoomBroadcastEvent::PlaybackSync {
                                        room_id: r_state.room_id.clone(),
                                        current_track_index: r_state.current_track_index,
                                        is_playing: r_state.is_playing,
                                        play_timestamp: r_state.play_timestamp,
                                        seek_position_sec: r_state.seek_position_sec,
                                        server_now_ms: current_epoch_ms(),
                                    }
                                };
                                let _ = room_handle.tx.send(sync_event);
                            }

                            ClientWsAction::AddTrack { track_id } => {
                                let Some((ref room_id, _, _)) = joined_room else {
                                    continue;
                                };
                                if let Ok(Some(track)) = state.db.get_track(&track_id) {
                                    if track.file_path.exists() {
                                        state.add_track_to_room(room_id, track).await;
                                    }
                                }
                            }

                            ClientWsAction::RemoveTrack { track_id } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let events = {
                                    let mut r_state = room_handle.state.write().await;
                                    let Some(pos) = r_state.playlist.iter().position(|t| t.id == track_id) else {
                                        continue;
                                    };
                                    let active_removed = pos == r_state.current_track_index;
                                    r_state.playlist.remove(pos);
                                    r_state.play_history.clear();
                                    r_state.played_in_shuffle.clear();
                                    if r_state.playlist.is_empty() {
                                        r_state.current_track_index = 0;
                                        r_state.is_playing = false;
                                        r_state.seek_position_sec = 0.0;
                                        r_state.play_timestamp = current_epoch_ms();
                                        r_state.last_track_ended_ms = 0;
                                    } else if pos < r_state.current_track_index {
                                        r_state.current_track_index -= 1;
                                    } else if r_state.current_track_index >= r_state.playlist.len() {
                                        r_state.current_track_index = 0;
                                    }
                                    let sync_opt = if active_removed || r_state.playlist.is_empty() {
                                        r_state.seek_position_sec = 0.0;
                                        r_state.last_track_ended_ms = 0;
                                        r_state.play_timestamp = if r_state.is_playing {
                                            target_server_play_timestamp()
                                        } else {
                                            current_epoch_ms()
                                        };
                                        Some(RoomBroadcastEvent::PlaybackSync {
                                            room_id: r_state.room_id.clone(),
                                            current_track_index: r_state.current_track_index,
                                            is_playing: r_state.is_playing,
                                            play_timestamp: r_state.play_timestamp,
                                            seek_position_sec: r_state.seek_position_sec,
                                            server_now_ms: current_epoch_ms(),
                                        })
                                    } else {
                                        None
                                    };
                                    let _ = state.db.save_room_state(&r_state);
                                    let delta_ev = RoomBroadcastEvent::PlaylistDeltaUpdated {
                                        room_id: r_state.room_id.clone(),
                                        delta: PlaylistDelta::Removed { track_id },
                                        current_track_index: r_state.current_track_index,
                                    };
                                    (delta_ev, sync_opt)
                                };
                                let _ = room_handle.tx.send(events.0);
                                if let Some(sync_ev) = events.1 {
                                    let _ = room_handle.tx.send(sync_ev);
                                }
                            }

                            ClientWsAction::ReorderPlaylist { from_index, to_index } => {
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                if !state.is_room_alive(room_id).await {
                                    joined_room = None;
                                    continue;
                                }
                                let delta_event = {
                                    let mut r_state = room_handle.state.write().await;
                                    let len = r_state.playlist.len();
                                    if from_index >= len || to_index >= len || from_index == to_index {
                                        continue;
                                    }
                                    let item = r_state.playlist.remove(from_index);
                                    r_state.playlist.insert(to_index, item);
                                    r_state.play_history.clear();
                                    r_state.played_in_shuffle.clear();

                                    if r_state.current_track_index == from_index {
                                        r_state.current_track_index = to_index;
                                    } else if from_index < r_state.current_track_index
                                        && r_state.current_track_index <= to_index
                                    {
                                        r_state.current_track_index -= 1;
                                    } else if to_index <= r_state.current_track_index
                                        && r_state.current_track_index < from_index
                                    {
                                        r_state.current_track_index += 1;
                                    }

                                    let _ = state.db.save_room_state(&r_state);
                                    let track_ids = r_state.playlist.iter().map(|t| t.id.clone()).collect();
                                    RoomBroadcastEvent::PlaylistDeltaUpdated {
                                        room_id: r_state.room_id.clone(),
                                        delta: PlaylistDelta::Reordered { track_ids },
                                        current_track_index: r_state.current_track_index,
                                    }
                                };
                                let _ = room_handle.tx.send(delta_event);
                            }

                            ClientWsAction::RenameDevice { device_name } => {
                                let trimmed = device_name.trim();
                                if trimmed.is_empty() {
                                    continue;
                                }
                                current_device_name = trimmed.to_string();
                                let Some((ref room_id, ref room_handle, _)) = joined_room else {
                                    continue;
                                };
                                let users = {
                                    let mut r_state = room_handle.state.write().await;
                                    for u in &mut r_state.connected_users {
                                        if u.client_id == client_id {
                                            u.device_name = current_device_name.clone();
                                        }
                                    }
                                    r_state.connected_users.clone()
                                };
                                let _ = room_handle.tx.send(RoomBroadcastEvent::UsersUpdated {
                                    room_id: room_id.clone(),
                                    connected_users: users,
                                });
                            }
                        }
                    }
                    Message::Close(_) => break,
                    _ => {}
                }
            }
        }
    }

    if let Some((_, old_handle, _)) = joined_room.take() {
        remove_user_from_room(&old_handle, &client_id).await;
    }
}

async fn remove_user_from_room(room_handle: &RoomHandle, client_id: &str) {
    let (room_id, users) = {
        let mut r_state = room_handle.state.write().await;
        r_state.connected_users.retain(|u| u.client_id != client_id);
        (r_state.room_id.clone(), r_state.connected_users.clone())
    };
    let _ = room_handle.tx.send(RoomBroadcastEvent::UsersUpdated {
        room_id,
        connected_users: users,
    });
}
