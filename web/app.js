// Senandung v3.4.0 Native Linux Edition:
// Onyx Design Refresh + 5-Tab Navigation + Dark/Light Theme + Mode Solo & Live Room Sync
(() => {
  'use strict';

  const STORAGE_KEY_TOKEN = 'senandung_device_token';
  const STORAGE_KEY_DEVICE = 'senandung_device_name';
  const STORAGE_KEY_AVATAR = 'senandung_avatar_index';
  const STORAGE_KEY_VIEW = 'senandung_view_mode';
  const STORAGE_KEY_THEME = 'senandung_theme';
  const STORAGE_KEY_HISTORY = 'senandung_play_history_v3';
  const STORAGE_KEY_CUSTOM_PL = 'senandung_custom_playlists_v3';
  const STORAGE_KEY_SOLO_STATE = 'senandung_solo_state_v3';
  const SESSION_KEY_ADMIN_PIN = 'senandung_admin_pin_session';
  const STORAGE_KEY_PLAYBACK_MODES = 'senandung_playback_modes_v3';

  const DEFAULT_ARTWORK_SVG =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320' viewBox='0 0 320 320'%3E%3Crect width='320' height='320' rx='24' fill='%231b1918'/%3E%3Ccircle cx='160' cy='160' r='68' stroke='%23ff4e43' stroke-width='7' fill='none'/%3E%3Ccircle cx='160' cy='160' r='18' fill='%23faf7f7'/%3E%3C/svg%3E";

  const RETRO_AVATARS = [
    {
      name: 'City Pop Girl',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#ff2a85"/><circle cx="32" cy="34" r="16" fill="#ffe0bd"/><path d="M14 32c0-13 8-22 18-22s18 9 18 22c-4-6-10-9-18-9s-14 3-18 9z" fill="#1a103c"/><rect x="10" y="28" width="6" height="12" rx="3" fill="#00f0ff" stroke="#1a103c" stroke-width="2"/><rect x="48" y="28" width="6" height="12" rx="3" fill="#00f0ff" stroke="#1a103c" stroke-width="2"/><ellipse cx="26" cy="34" rx="2.5" ry="3.5" fill="#1a103c"/><ellipse cx="38" cy="34" rx="2.5" ry="3.5" fill="#1a103c"/><circle cx="25" cy="32.5" r="1" fill="#fff"/><circle cx="37" cy="32.5" r="1" fill="#fff"/><path d="M29 42q3 3 6 0" stroke="#d94e67" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      name: 'Cyber Mecha',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#1b1447"/><path d="M12 22l8-12h24l8 12-4 28H16z" fill="#2d3446" stroke="#00ffcc" stroke-width="2"/><rect x="16" y="26" width="32" height="10" rx="4" fill="#ff0055"/><path d="M20 29h14" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><path d="M26 44h12" stroke="#00ffcc" stroke-width="2.5" stroke-linecap="round"/></svg>`
    },
    {
      name: 'Lo-Fi Cat',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#ff9f1c"/><path d="M16 26V14l10 8h12l10-8v12c4 4 4 22-16 22S12 30 16 26z" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><circle cx="25" cy="32" r="2.5" fill="#111111"/><circle cx="39" cy="32" r="2.5" fill="#111111"/><path d="M29 37l3 2 3-2" stroke="#ff2a85" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      name: 'Retro Cassette',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#00bbf9"/><rect x="10" y="18" width="44" height="28" rx="4" fill="#222222" stroke="#ffffff" stroke-width="2"/><rect x="15" y="22" width="34" height="14" rx="2" fill="#fee440"/><circle cx="24" cy="29" r="4" fill="#222222"/><circle cx="40" cy="29" r="4" fill="#222222"/><path d="M18 46l4-6h20l4 6" fill="#444444"/></svg>`
    },
    {
      name: 'Synthwave Boy',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#7209b7"/><circle cx="32" cy="35" r="15" fill="#f7d6bf"/><path d="M15 26l6-12 7 6 8-8 6 8 7-4-2 12z" fill="#0d0814"/><polygon points="18,30 31,30 29,37 19,37" fill="#00f5d4"/><polygon points="33,30 46,30 45,37 35,37" fill="#00f5d4"/><path d="M28 43h8" stroke="#111" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    {
      name: 'Vinyl Spinner',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#f15bb5"/><circle cx="32" cy="32" r="21" fill="#141414" stroke="#ffffff" stroke-width="2"/><circle cx="32" cy="32" r="8" fill="#ff4e43"/><circle cx="32" cy="32" r="2.5" fill="#ffffff"/></svg>`
    },
    {
      name: 'Arcade Ghost',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101820"/><path d="M18 30c0-9 6-16 14-16s14 7 14 16v18l-5-4-4 4-5-4-5 4-4-4-5 4V30z" fill="#00e676"/><circle cx="27" cy="29" r="3.5" fill="#ffffff"/><circle cx="37" cy="29" r="3.5" fill="#ffffff"/><circle cx="28" cy="29" r="1.8" fill="#101820"/><circle cx="38" cy="29" r="1.8" fill="#101820"/></svg>`
    },
    {
      name: 'Manga Rocker',
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#e63946"/><circle cx="32" cy="35" r="15" fill="#ffe3cc"/><path d="M14 28c3-12 12-16 18-16s15 4 18 16c-6-4-12-5-18-5s-12 1-18 5z" fill="#f1faee"/><polygon points="24,29 27,34 22,34" fill="#1d3557"/><circle cx="38" cy="33" r="2.5" fill="#1d3557"/><path d="M27 42l10-2" stroke="#1d3557" stroke-width="2.2" stroke-linecap="round"/></svg>`
    }
  ];

  const state = {
    activeTab: 'beranda',
    theme: 'dark',
    viewMode: 'auto',
    inRoom: false,
    roomId: 'Lobby',
    deviceToken: '',
    avatarIndex: 0,
    deviceName: '',
    arch: detectClientArch(),
    ntpOffsetMs: 0,
    serverHealth: null,

    // Admin State (Stateless X-Admin-Pin stored only in sessionStorage)
    adminUnlocked: false,
    adminPin: '',
    adminStatus: {
      configured: false,
      has_recovery: false,
      recovery_question_id: null,
      recovery_question_text: '',
      questions: []
    },

    // Room Directory State
    roomsList: [],
    roomsLoading: false,
    roomsError: '',
    pendingRoomAddTrackIds: [],

    // Library & Solo Queue
    libraryTracks: [],
    filteredLibraryTracks: [],
    libraryLoading: false,
    libraryError: '',
    homeFilter: 'all',
    selectedBandFilter: '',
    localSearchKeyword: '',
    soloQueue: [],
    soloTrackIndex: 0,
    playHistory: [],

    // Custom Playlists (Tab 3)
    customPlaylists: {
      Favorit: []
    },
    activeCustomPlaylistName: 'Favorit',

    // Eksplorasi & Download Queue
    exploreSourceMode: 'ytm',
    downloadPanelOpen: false,
    hasActiveDownloads: false,

    // Live Room Queue (Tab 4)
    roomPlaylist: [],
    roomTrackIndex: 0,
    roomConnectedUsers: [],
    roomSyncAnchor: null,

    // Track Action Sheet Context
    activeSheetTrigger: null,

    // Playback Flags
    currentTrack: null,
    isPlaying: false,
    loadedTrackId: null,
    soloShuffleEnabled: false,
    soloRepeatMode: 'off', // 'off' | 'all' | 'one'
    soloPlayHistory: [],
    soloPlayedIndices: new Set(),
    roomShuffleEnabled: false,
    roomRepeatMode: 'off', // 'off' | 'all' | 'one'
    shuffleEnabled: false,
    repeatMode: 'off', // 'off' | 'all' | 'one'
    sleepTimerMinutes: 0,
    sleepTimerHandle: null,

    // WebSocket & Direct HTML5 Audio Element
    ws: null,
    wsConnected: false,
    reconnectTimer: null,
    scheduledPlayTimer: null,
    audioEl: new Audio(),
    audioUnlocked: false,
    pendingPlayPromise: null
  };

  state.audioEl.preload = 'auto';
  state.audioEl.volume = 0.95;
  state.audioEl.muted = false;

  const SILENT_WAV_BASE64 = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAP8A';

  function unlockAudioContextOnGesture() {
    if (state.audioUnlocked) return;
    state.audioUnlocked = true;
    try {
      const origSrc = state.audioEl.src;
      if (!origSrc || !state.loadedTrackId) {
        state.audioEl.src = SILENT_WAV_BASE64;
      }
      const p = state.audioEl.play();
      if (p !== undefined) {
        p.then(() => {
          if (!state.loadedTrackId) {
            state.audioEl.pause();
            state.audioEl.currentTime = 0;
            state.audioEl.removeAttribute('src');
          }
        }).catch(() => {});
      }
    } catch (_) {}
    ['touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
      document.removeEventListener(evt, unlockAudioContextOnGesture, true);
    });
  }
  ['touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
    document.addEventListener(evt, unlockAudioContextOnGesture, { capture: true, once: true });
  });

  const dom = {
    body: document.body,
    metaThemeColor: document.getElementById('meta-theme-color'),
    sidebar: document.getElementById('app-sidebar'),
    btnSidebarToggle: document.getElementById('btn-sidebar-toggle'),
    brandHomeLink: document.getElementById('brand-home-link'),
    serverVersionBadge: document.getElementById('server-version-badge'),

    searchForm: document.getElementById('search-form'),
    searchInput: document.getElementById('search-input'),
    btnSearchClear: document.getElementById('btn-search-clear'),

    homeMobileSearchForm: document.getElementById('home-mobile-search-form'),
    homeMobileSearchInput: document.getElementById('home-mobile-search-input'),
    btnHomeMobileSearchClear: document.getElementById('btn-home-mobile-search-clear'),

    btnSleepTimer: document.getElementById('btn-sleep-timer'),
    sleepTimerBadge: document.getElementById('sleep-timer-badge'),

    btnViewToggle: document.getElementById('btn-view-toggle'),
    iconViewDesktop: document.getElementById('icon-view-desktop'),
    iconViewMobile: document.getElementById('icon-view-mobile'),
    viewModeLabel: document.getElementById('view-mode-label'),

    btnCastRoom: document.getElementById('btn-cast-room'),
    topbarRoomBadge: document.getElementById('topbar-room-badge'),
    wsStatusDot: document.getElementById('ws-status-dot'),
    btnTopbarLeaveRoom: document.getElementById('btn-topbar-leave-room'),

    btnAdminModal: document.getElementById('btn-admin-modal'),
    adminBtnLabel: document.getElementById('admin-btn-label'),

    btnDeviceProfile: document.getElementById('btn-device-profile'),
    topbarAvatarSvg: document.getElementById('topbar-avatar-svg'),
    shelfUserAvatar: document.getElementById('shelf-user-avatar'),
    shelfDeviceEyebrow: document.getElementById('shelf-device-eyebrow'),
    deviceNameDisplay: document.getElementById('device-name-display'),

    activeRoomLabel: document.getElementById('active-room-label'),
    ntpOffsetBadge: document.getElementById('ntp-offset-badge'),
    storageStatusBar: document.getElementById('storage-status-bar'),
    listenerCountBadge: document.getElementById('listener-count-badge'),
    connectedUsersList: document.getElementById('connected-users-list'),

    playlistCountLabel: document.getElementById('playlist-count-label'),
    roomErrorBanner: document.getElementById('room-error-banner'),
    roomErrorText: document.getElementById('room-error-text'),
    btnRetryWs: document.getElementById('btn-retry-ws'),
    downloadStatusBanner: document.getElementById('download-status-banner'),
    downloadStatusText: document.getElementById('download-status-text'),

    tabViewBeranda: document.getElementById('tab-view-beranda'),
    tabViewEksplorasi: document.getElementById('tab-view-eksplorasi'),
    tabViewPlaylist: document.getElementById('tab-view-playlist'),
    tabViewRoom: document.getElementById('tab-view-room'),
    tabViewPengaturan: document.getElementById('tab-view-pengaturan'),

    homeSecAlbum: document.getElementById('home-sec-album'),
    homeAlbumCarousel: document.getElementById('home-album-carousel'),
    homeSecBand: document.getElementById('home-sec-band'),
    homeBandCarousel: document.getElementById('home-band-carousel'),
    btnClearBandFilter: document.getElementById('btn-clear-band-filter'),
    homeSecHistory: document.getElementById('home-sec-history'),
    homeHistoryCarousel: document.getElementById('home-history-carousel'),
    historyEmptyState: document.getElementById('history-empty-state'),
    btnClearHistory: document.getElementById('btn-clear-history'),
    homeSecAllSongs: document.getElementById('home-sec-all-songs'),
    libraryTotalCount: document.getElementById('library-total-count'),
    localSongFilterInput: document.getElementById('local-song-filter-input'),
    btnPlayAllFiltered: document.getElementById('btn-play-all-filtered'),
    btnRefreshLibrary: document.getElementById('btn-refresh-library'),
    libraryLoadingState: document.getElementById('library-loading-state'),
    libraryErrorState: document.getElementById('library-error-state'),
    libraryErrorText: document.getElementById('library-error-text'),
    libraryEmptyState: document.getElementById('library-empty-state'),
    serverLibraryList: document.getElementById('server-library-list'),

    exploreInlineForm: document.getElementById('explore-inline-form'),
    exploreQueryInput: document.getElementById('explore-query-input'),
    searchLoadingState: document.getElementById('search-loading-state'),
    searchErrorState: document.getElementById('search-error-state'),
    searchErrorText: document.getElementById('search-error-text'),
    searchEmptyState: document.getElementById('search-empty-state'),
    searchResultsList: document.getElementById('search-results-list'),

    btnNewCustomPlaylist: document.getElementById('btn-new-custom-playlist'),
    btnPlayActivePlaylist: document.getElementById('btn-play-active-playlist'),
    btnCreatePlaylistMain: document.getElementById('btn-create-playlist-main'),
    btnDeleteActivePlaylist: document.getElementById('btn-delete-active-playlist'),
    customPlaylistsBar: document.getElementById('custom-playlists-bar'),
    customPlaylistEmpty: document.getElementById('custom-playlist-empty'),
    customPlaylistTracks: document.getElementById('custom-playlist-tracks'),

    roomTabModeEyebrow: document.getElementById('room-tab-mode-eyebrow'),
    headingRoomTab: document.getElementById('heading-room-tab'),
    roomTabModeDesc: document.getElementById('room-tab-mode-desc'),
    btnRoomTabJoin: document.getElementById('btn-room-tab-join'),
    btnRoomTabLeave: document.getElementById('btn-room-tab-leave'),
    btnRefreshRooms: document.getElementById('btn-refresh-rooms'),
    roomListStatus: document.getElementById('room-list-status'),
    roomTabList: document.getElementById('room-tab-list'),
    roomCreateForm: document.getElementById('room-create-form'),
    roomCreateInput: document.getElementById('room-create-input'),
    playlistEmptyState: document.getElementById('playlist-empty-state'),
    roomPlaylistList: document.getElementById('room-playlist-list'),

    settingsAvatarPreview: document.getElementById('settings-avatar-preview'),
    settingsDeviceName: document.getElementById('settings-device-name'),
    settingsDeviceSub: document.getElementById('settings-device-sub'),
    btnSettingsEditProfile: document.getElementById('btn-settings-edit-profile'),
    settingsRoomStatusSub: document.getElementById('settings-room-status-sub'),
    btnSettingsRoomAction: document.getElementById('btn-settings-room-action'),
    settingsConnectedDevices: document.getElementById('settings-connected-devices'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    themeSwitchVisual: document.getElementById('theme-switch-visual'),
    settingsThemeValue: document.getElementById('settings-theme-value'),
    settingsViewValue: document.getElementById('settings-view-value'),
    btnSettingsSleepTimer: document.getElementById('btn-settings-sleep-timer'),
    settingsSleepValue: document.getElementById('settings-sleep-value'),
    settingsStoragePath: document.getElementById('settings-storage-path'),
    settingsTrackCount: document.getElementById('settings-track-count'),
    btnSettingsRescan: document.getElementById('btn-settings-rescan'),
    btnSettingsClearHistory: document.getElementById('btn-settings-clear-history'),
    settingsHistoryCount: document.getElementById('settings-history-count'),
    btnSettingsAdmin: document.getElementById('btn-settings-admin'),
    settingsAdminValue: document.getElementById('settings-admin-value'),
    settingsSyncValue: document.getElementById('settings-sync-value'),
    settingsServerVersion: document.getElementById('settings-server-version'),
    settingsServerArch: document.getElementById('settings-server-arch'),

    playerBar: document.getElementById('player-bar'),
    progressRail: document.getElementById('progress-rail'),
    progressBufferedBar: document.getElementById('progress-buffered-bar'),
    progressPlayedBar: document.getElementById('progress-played-bar'),
    timeCurrent: document.getElementById('time-current'),
    bufferPercentLabel: document.getElementById('buffer-percent-label'),
    timeDuration: document.getElementById('time-duration'),
    playerNowTrigger: document.getElementById('player-now-trigger'),
    nowPlayingArtwork: document.getElementById('now-playing-artwork'),
    nowPlayingTitle: document.getElementById('now-playing-title'),
    nowPlayingArtist: document.getElementById('now-playing-artist'),
    btnLikeCurrent: document.getElementById('btn-like-current'),
    btnPrevTrack: document.getElementById('btn-prev-track'),
    btnPlayToggle: document.getElementById('btn-play-toggle'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    btnPlayLabel: document.getElementById('btn-play-label'),
    btnNextTrack: document.getElementById('btn-next-track'),
    btnShuffleToggle: document.getElementById('btn-shuffle-toggle'),
    btnRepeatToggle: document.getElementById('btn-repeat-toggle'),
    btnMuteToggle: document.getElementById('btn-mute-toggle'),
    volumeSlider: document.getElementById('volume-slider'),
    btnOpenFocusView: document.getElementById('btn-open-focus-view'),
    btnNpCast: document.getElementById('btn-np-cast'),
    btnNpLike: document.getElementById('btn-np-like'),
    btnNpMute: document.getElementById('btn-np-mute'),
    npVolumeSlider: document.getElementById('np-volume-slider'),

    deviceModalBackdrop: document.getElementById('device-modal-backdrop'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    modalAvatarPreview: document.getElementById('modal-avatar-preview'),
    deviceTokenBadge: document.getElementById('device-token-badge'),
    avatarSelectionGrid: document.getElementById('avatar-selection-grid'),
    deviceNameForm: document.getElementById('device-name-form'),
    deviceNameInput: document.getElementById('device-name-input'),
    deviceAutosaveStatus: document.getElementById('device-autosave-status'),
    btnResetDeviceName: document.getElementById('btn-reset-device-name'),

    roomModalBackdrop: document.getElementById('room-modal-backdrop'),
    btnCloseRoomModal: document.getElementById('btn-close-room-modal'),
    roomModalList: document.getElementById('room-modal-list'),
    btnModalLeaveRoom: document.getElementById('btn-modal-leave-room'),
    btnModalGotoRoomTab: document.getElementById('btn-modal-goto-room-tab'),

    npModal: document.getElementById('now-playing-modal'),
    roomAddMusicModal: document.getElementById('room-add-music-modal'),

    trackActionSheet: document.getElementById('track-action-sheet'),
    btnCloseTrackSheet: document.getElementById('btn-close-track-sheet'),
    trackSheetThumb: document.getElementById('track-sheet-thumb'),
    trackSheetSongTitle: document.getElementById('track-sheet-song-title'),
    trackSheetSongArtist: document.getElementById('track-sheet-song-artist'),
    trackSheetActions: document.getElementById('track-sheet-actions'),

    adminModalBackdrop: document.getElementById('admin-modal-backdrop'),
    btnCloseAdminModal: document.getElementById('btn-close-admin-modal'),
    adminModalFeedback: document.getElementById('admin-modal-feedback'),
    adminViewSetup: document.getElementById('admin-view-setup'),
    adminViewUnlock: document.getElementById('admin-view-unlock'),
    adminViewForgot: document.getElementById('admin-view-forgot'),
    adminViewPanel: document.getElementById('admin-view-panel'),
    adminSetupForm: document.getElementById('admin-setup-form'),
    adminSetupPin: document.getElementById('admin-setup-pin'),
    adminSetupConfirm: document.getElementById('admin-setup-confirm'),
    adminSetupQuestion: document.getElementById('admin-setup-question'),
    adminSetupAnswer: document.getElementById('admin-setup-answer'),
    adminUnlockForm: document.getElementById('admin-unlock-form'),
    adminUnlockPin: document.getElementById('admin-unlock-pin'),
    btnAdminForgot: document.getElementById('btn-admin-forgot'),
    adminForgotQuestionText: document.getElementById('admin-forgot-question-text'),
    adminForgotForm: document.getElementById('admin-forgot-form'),
    adminForgotAnswer: document.getElementById('admin-forgot-answer'),
    adminForgotNewPin: document.getElementById('admin-forgot-new-pin'),
    adminForgotConfirmPin: document.getElementById('admin-forgot-confirm-pin'),
    btnAdminForgotBack: document.getElementById('btn-admin-forgot-back'),
    adminRecoveryMissingBox: document.getElementById('admin-recovery-missing-box'),
    adminRecoverySetupForm: document.getElementById('admin-recovery-setup-form'),
    adminRecoveryQuestion: document.getElementById('admin-recovery-question'),
    adminRecoveryAnswer: document.getElementById('admin-recovery-answer'),
    adminChangePinForm: document.getElementById('admin-change-pin-form'),
    adminChangeNewPin: document.getElementById('admin-change-new-pin'),
    adminChangeConfirmPin: document.getElementById('admin-change-confirm-pin'),
    btnAdminLock: document.getElementById('btn-admin-lock')
  };

  function cleanupLegacyServiceWorkers() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {});
    }
  }

  // ==========================================================================
  // 1. DEVICE TOKEN, AVATAR & AUTO-SAVE
  // ==========================================================================
  function detectClientArch() {
    const ua = navigator.userAgent || '';
    if (/aarch64|arm64/i.test(ua)) return 'ARM64';
    if (/armv7|arm/i.test(ua)) return 'ARMv7';
    if (/x86_64|win64|wow64|amd64/i.test(ua)) return 'X64';
    if (/android|iphone|ipad|mobile/i.test(ua)) return 'ARM64';
    return 'X64';
  }

  function generateRandomToken(len) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function generateAutoDeviceName() {
    return `Senandung-${state.arch}-${generateRandomToken(4)}`;
  }

  function initDeviceProfileAndAvatar() {
    let token = localStorage.getItem(STORAGE_KEY_TOKEN);
    if (!token || !token.trim()) {
      token = `SND-${generateRandomToken(8)}`;
      localStorage.setItem(STORAGE_KEY_TOKEN, token);
    }
    state.deviceToken = token;

    const tokenNameKey = `${STORAGE_KEY_DEVICE}_${token}`;
    const tokenAvatarKey = `${STORAGE_KEY_AVATAR}_${token}`;

    let savedName = localStorage.getItem(tokenNameKey) || localStorage.getItem(STORAGE_KEY_DEVICE);
    if (!savedName || !savedName.trim()) {
      savedName = generateAutoDeviceName();
      localStorage.setItem(STORAGE_KEY_DEVICE, savedName);
      localStorage.setItem(tokenNameKey, savedName);
    }
    state.deviceName = savedName.trim();

    let savedAvatarIdx = parseInt(
      localStorage.getItem(tokenAvatarKey) ?? localStorage.getItem(STORAGE_KEY_AVATAR) ?? '0',
      10
    );
    if (Number.isNaN(savedAvatarIdx) || savedAvatarIdx < 0 || savedAvatarIdx >= RETRO_AVATARS.length) {
      savedAvatarIdx = 0;
    }
    state.avatarIndex = savedAvatarIdx;

    renderSelectableAvatarGrid();
    renderAvatarAndDeviceNameUI();
  }

  function renderSelectableAvatarGrid() {
    if (!dom.avatarSelectionGrid) return;
    dom.avatarSelectionGrid.innerHTML = '';

    RETRO_AVATARS.forEach((av, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ytm-avatar-option${idx === state.avatarIndex ? ' selected' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', idx === state.avatarIndex ? 'true' : 'false');

      const thumb = document.createElement('div');
      thumb.innerHTML = av.svg;

      const label = document.createElement('span');
      label.textContent = av.name;

      btn.appendChild(thumb);
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        saveDeviceProfileByToken(state.deviceName, idx);
        renderSelectableAvatarGrid();
        if (dom.deviceAutosaveStatus) {
          dom.deviceAutosaveStatus.textContent = `Karakter "${av.name}" dipilih & tersimpan di token ${state.deviceToken}`;
        }
      });

      dom.avatarSelectionGrid.appendChild(btn);
    });
  }

  function saveDeviceProfileByToken(newName, newAvatarIndex) {
    const token = state.deviceToken;
    if (typeof newName === 'string' && newName.trim()) {
      state.deviceName = newName.trim();
      localStorage.setItem(STORAGE_KEY_DEVICE, state.deviceName);
      localStorage.setItem(`${STORAGE_KEY_DEVICE}_${token}`, state.deviceName);
    }
    if (typeof newAvatarIndex === 'number' && newAvatarIndex >= 0 && newAvatarIndex < RETRO_AVATARS.length) {
      state.avatarIndex = newAvatarIndex;
      localStorage.setItem(STORAGE_KEY_AVATAR, String(state.avatarIndex));
      localStorage.setItem(`${STORAGE_KEY_AVATAR}_${token}`, String(state.avatarIndex));
    }
    renderAvatarAndDeviceNameUI();
  }

  function renderAvatarAndDeviceNameUI() {
    const avObj = RETRO_AVATARS[state.avatarIndex] || RETRO_AVATARS[0];
    if (dom.topbarAvatarSvg) dom.topbarAvatarSvg.innerHTML = avObj.svg;
    if (dom.shelfUserAvatar) dom.shelfUserAvatar.innerHTML = avObj.svg;
    if (dom.modalAvatarPreview) dom.modalAvatarPreview.innerHTML = avObj.svg;
    if (dom.settingsAvatarPreview) dom.settingsAvatarPreview.innerHTML = avObj.svg;
    if (dom.deviceNameDisplay) dom.deviceNameDisplay.textContent = state.deviceName;
    if (dom.shelfDeviceEyebrow) dom.shelfDeviceEyebrow.textContent = `Riwayat perangkat · ${state.deviceName}`;
    if (dom.deviceTokenBadge) dom.deviceTokenBadge.textContent = `Token: ${state.deviceToken}`;
    if (typeof renderSettingsTab === 'function') renderSettingsTab();
  }

  // ==========================================================================
  // 2. ADMIN PIN & SECURITY QUESTION RECOVERY (Stateless X-Admin-Pin)
  // ==========================================================================
  async function fetchAdminStatus() {
    try {
      const resp = await fetch('/api/v1/admin/status');
      if (!resp.ok) return state.adminStatus;
      const data = await resp.json();
      state.adminStatus = data;
      populateQuestionSelects();
      return data;
    } catch (_) {
      return state.adminStatus;
    }
  }

  function populateQuestionSelects() {
    const questions = Array.isArray(state.adminStatus.questions) ? state.adminStatus.questions : [];
    [dom.adminSetupQuestion, dom.adminRecoveryQuestion].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = '';
      questions.forEach((q) => {
        const opt = document.createElement('option');
        opt.value = q.id;
        opt.textContent = q.text;
        sel.appendChild(opt);
      });
      if (prev && questions.some((q) => q.id === prev)) {
        sel.value = prev;
      }
    });
  }

  async function restoreAdminSession() {
    const savedPin = sessionStorage.getItem(SESSION_KEY_ADMIN_PIN);
    if (!savedPin) return;
    if (!state.adminStatus.configured) {
      sessionStorage.removeItem(SESSION_KEY_ADMIN_PIN);
      return;
    }
    try {
      const resp = await fetch('/api/v1/admin/verify', {
        method: 'POST',
        headers: { 'X-Admin-Pin': savedPin }
      });
      if (resp.ok) {
        const data = await resp.json();
        state.adminPin = savedPin;
        state.adminUnlocked = true;
        state.adminStatus.configured = true;
        state.adminStatus.has_recovery = Boolean(data.has_recovery);
        updateAdminModeUI();
      } else {
        sessionStorage.removeItem(SESSION_KEY_ADMIN_PIN);
      }
    } catch (_) {}
  }

  function setAdminSessionUnlocked(pin) {
    state.adminPin = pin;
    state.adminUnlocked = true;
    try {
      sessionStorage.setItem(SESSION_KEY_ADMIN_PIN, pin);
    } catch (_) {}
    updateAdminModeUI();
  }

  function lockAdminSession() {
    state.adminPin = '';
    state.adminUnlocked = false;
    try {
      sessionStorage.removeItem(SESSION_KEY_ADMIN_PIN);
    } catch (_) {}
    updateAdminModeUI();
  }

  function updateAdminModeUI() {
    if (dom.btnAdminModal) {
      dom.btnAdminModal.classList.toggle('admin-unlocked', state.adminUnlocked);
    }
    if (dom.adminBtnLabel) {
      dom.adminBtnLabel.textContent = state.adminUnlocked ? 'Admin Aktif' : 'Admin';
    }
    if (dom.roomCreateForm) {
      dom.roomCreateForm.classList.toggle('hidden', !state.adminUnlocked);
    }
    updatePlaylistAdminButton();
    renderRoomsUI();
    renderHomeAllSongsSection();
    if (typeof renderSettingsTab === 'function') renderSettingsTab();
  }

  function showAdminFeedback(msg, isSuccess = false) {
    if (!dom.adminModalFeedback) return;
    if (!msg) {
      dom.adminModalFeedback.classList.add('hidden');
      dom.adminModalFeedback.textContent = '';
      return;
    }
    dom.adminModalFeedback.textContent = msg;
    dom.adminModalFeedback.classList.remove('hidden', 'ox-banner-error', 'ox-banner-success');
    dom.adminModalFeedback.classList.add(isSuccess ? 'ox-banner-success' : 'ox-banner-error');
  }

  function switchAdminModalView(viewName) {
    [dom.adminViewSetup, dom.adminViewUnlock, dom.adminViewForgot, dom.adminViewPanel].forEach((el) => {
      if (el) el.classList.add('hidden');
    });
    if (viewName === 'setup' && dom.adminViewSetup) {
      dom.adminViewSetup.classList.remove('hidden');
      if (dom.adminSetupPin) dom.adminSetupPin.focus();
    } else if (viewName === 'unlock' && dom.adminViewUnlock) {
      dom.adminViewUnlock.classList.remove('hidden');
      if (dom.adminUnlockPin) dom.adminUnlockPin.focus();
    } else if (viewName === 'forgot' && dom.adminViewForgot) {
      dom.adminViewForgot.classList.remove('hidden');
      if (dom.adminForgotQuestionText) {
        dom.adminForgotQuestionText.textContent = state.adminStatus.has_recovery
          ? (state.adminStatus.recovery_question_text || 'Pertanyaan Keamanan')
          : 'Pertanyaan keamanan belum diatur. Jalankan perintah "senandung --reset-admin" di terminal Linux.';
      }
      if (dom.adminForgotForm) {
        const submitBtn = dom.adminForgotForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = !state.adminStatus.has_recovery;
      }
      if (dom.adminForgotAnswer && state.adminStatus.has_recovery) {
        dom.adminForgotAnswer.focus();
      }
    } else if (viewName === 'panel' && dom.adminViewPanel) {
      dom.adminViewPanel.classList.remove('hidden');
      if (dom.adminRecoveryMissingBox) {
        dom.adminRecoveryMissingBox.classList.toggle('hidden', Boolean(state.adminStatus.has_recovery));
      }
    }
  }

  async function openAdminModal(clearFeedback = true) {
    if (clearFeedback) showAdminFeedback('');
    await fetchAdminStatus();
    dom.adminModalBackdrop.classList.remove('hidden');
    if (!state.adminStatus.configured) {
      switchAdminModalView('setup');
    } else if (state.adminUnlocked) {
      switchAdminModalView('panel');
    } else {
      switchAdminModalView('unlock');
    }
  }

  function closeAdminModal() {
    dom.adminModalBackdrop.classList.add('hidden');
    showAdminFeedback('');
  }

  async function adminFetch(url, options = {}) {
    if (!state.adminUnlocked || !state.adminPin) {
      showToast('Aksi ini memerlukan Mode Admin.', 'error');
      openAdminModal();
      return null;
    }

    const headers = Object.assign({}, options.headers || {}, {
      'X-Admin-Pin': state.adminPin
    });
    const resp = await fetch(url, Object.assign({}, options, { headers }));
    if (resp.status === 401 || resp.status === 403 || resp.status === 429) {
      let msg = 'Sesi Admin berakhir atau PIN salah.';
      try {
        const errData = await resp.json();
        if (errData && errData.error) msg = errData.error;
      } catch (_) {}
      lockAdminSession();
      showToast(msg, 'error');
      openAdminModal(false);
      showAdminFeedback(msg, false);
      return null;
    }
    return resp;
  }

  // ==========================================================================
  // 3. NAVIGATION TABS
  // ==========================================================================
  function switchTab(tabName) {
    const allowed = ['beranda', 'eksplorasi', 'playlist', 'room', 'pengaturan'];
    const targetTab = allowed.includes(tabName) ? tabName : 'beranda';
    state.activeTab = targetTab;

    document.querySelectorAll('.ox-nav-item, .ox-tabbar-item').forEach((btn) => {
      const isMatch = btn.getAttribute('data-tab') === targetTab;
      btn.classList.toggle('active', isMatch);
      if (isMatch) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    if (dom.tabViewBeranda) dom.tabViewBeranda.classList.toggle('hidden', targetTab !== 'beranda');
    if (dom.tabViewEksplorasi) dom.tabViewEksplorasi.classList.toggle('hidden', targetTab !== 'eksplorasi');
    if (dom.tabViewPlaylist) dom.tabViewPlaylist.classList.toggle('hidden', targetTab !== 'playlist');
    if (dom.tabViewRoom) dom.tabViewRoom.classList.toggle('hidden', targetTab !== 'room');
    if (dom.tabViewPengaturan) dom.tabViewPengaturan.classList.toggle('hidden', targetTab !== 'pengaturan');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (targetTab === 'playlist') {
      renderCustomPlaylistsTab();
    } else if (targetTab === 'room') {
      updateRoomModeUI();
      fetchRoomsList();
    } else if (targetTab === 'eksplorasi') {
      if (typeof window.__senandungRefreshDownloads === 'function') {
        window.__senandungRefreshDownloads();
      }
    } else if (targetTab === 'pengaturan') {
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
      fetchRoomsList();
    }
  }

  // ==========================================================================
  // 4. ROOM DIRECTORY & SOLO vs LIVE ROOM LIFECYCLE
  // ==========================================================================
  async function fetchRoomsList() {
    state.roomsLoading = true;
    state.roomsError = '';
    renderRoomsUI();

    try {
      const resp = await fetch('/api/v1/rooms');
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      state.roomsList = Array.isArray(data.rooms) ? data.rooms : [];
      state.roomsLoading = false;
      state.roomsError = '';
    } catch (err) {
      state.roomsLoading = false;
      state.roomsError = `Gagal memuat daftar room: ${err.message}`;
    }
    renderRoomsUI();
  }

  function renderRoomsUI() {
    if (dom.roomListStatus) {
      if (state.roomsLoading) {
        dom.roomListStatus.textContent = 'Memuat daftar room...';
        dom.roomListStatus.classList.remove('hidden');
      } else if (state.roomsError) {
        dom.roomListStatus.textContent = state.roomsError;
        dom.roomListStatus.classList.remove('hidden');
      } else if (state.roomsList.length === 0) {
        dom.roomListStatus.textContent = 'Belum ada Live Room tersedia.';
        dom.roomListStatus.classList.remove('hidden');
      } else {
        dom.roomListStatus.classList.add('hidden');
      }
    }

    const renderListInto = (container, closeModalOnJoin) => {
      if (!container) return;
      container.innerHTML = '';

      if (state.roomsLoading && state.roomsList.length === 0) {
        return;
      }

      state.roomsList.forEach((room) => {
        const isCurrent = state.inRoom && state.roomId === room.room_id;
        const item = document.createElement('div');
        item.className = `ox-room-item${isCurrent ? ' active-room' : ''}`;

        const meta = document.createElement('div');
        meta.className = 'ox-room-item-meta';

        const nameEl = document.createElement('div');
        nameEl.className = 'ox-room-item-name';
        nameEl.textContent = room.room_id === 'Lobby' ? 'Lobby (Utama)' : room.room_id;

        const subEl = document.createElement('div');
        subEl.className = 'ox-muted-sm';
        const nowTitle = room.current_track_title ? ` · Memutar: ${room.current_track_title}` : '';
        subEl.textContent = `${room.listener_count} pendengar · ${room.track_count} lagu${nowTitle}`;

        meta.appendChild(nameEl);
        meta.appendChild(subEl);

        const actions = document.createElement('div');
        actions.className = 'ox-room-item-actions';

        const joinBtn = document.createElement('button');
        joinBtn.type = 'button';
        joinBtn.className = isCurrent ? 'ox-pill-btn ox-btn-sm' : 'ox-primary-btn ox-btn-sm';
        joinBtn.textContent = isCurrent ? 'Sedang Aktif' : 'Gabung';
        joinBtn.disabled = isCurrent;
        joinBtn.addEventListener('click', () => {
          enterLiveRoom(room.room_id);
          if (closeModalOnJoin) {
            dom.roomModalBackdrop.classList.add('hidden');
            switchTab('room');
          }
        });
        actions.appendChild(joinBtn);

        if (state.adminUnlocked && room.room_id !== 'Lobby' && !closeModalOnJoin) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'ox-danger-btn ox-btn-sm';
          delBtn.textContent = 'Hapus';
          delBtn.addEventListener('click', async () => {
            if (!window.confirm(`Hapus Live Room "${room.room_id}"? Semua pendengar di dalamnya akan kembali ke Mode Solo.`)) {
              return;
            }
            const resp = await adminFetch(`/api/v1/rooms/${encodeURIComponent(room.room_id)}`, {
              method: 'DELETE'
            });
            if (resp && resp.ok) {
              showToast(`Room "${room.room_id}" dihapus.`, 'success');
              fetchRoomsList();
            } else if (resp) {
              const d = await resp.json().catch(() => ({}));
              showToast(d.error || 'Gagal menghapus room.', 'error');
            }
          });
          actions.appendChild(delBtn);
        }

        item.appendChild(meta);
        item.appendChild(actions);
        container.appendChild(item);
      });
    };

    renderListInto(dom.roomTabList, false);
    renderListInto(dom.roomModalList, true);
  }

  function syncActiveRoomSummaryInList(forcedPlaying) {
    if (!state.inRoom || !state.roomId || !Array.isArray(state.roomsList)) return;
    const entry = state.roomsList.find((r) => r.room_id === state.roomId);
    if (!entry) return;
    entry.listener_count = Math.max(1, state.roomConnectedUsers ? state.roomConnectedUsers.length : 1);
    entry.track_count = state.roomPlaylist ? state.roomPlaylist.length : 0;
    if (typeof forcedPlaying === 'boolean') {
      entry.is_playing = forcedPlaying;
    }
    const activeTrack = state.roomPlaylist && state.roomPlaylist[state.roomTrackIndex];
    entry.current_track_title = activeTrack ? activeTrack.title : null;
    renderRoomsUI();
  }

  function loadSoloPlaybackModes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PLAYBACK_MODES);
      if (raw) {
        const parsed = JSON.parse(raw);
        state.soloShuffleEnabled = Boolean(parsed.shuffleEnabled);
        if (parsed.repeatMode === 'off' || parsed.repeatMode === 'all' || parsed.repeatMode === 'one') {
          state.soloRepeatMode = parsed.repeatMode;
        }
      }
    } catch (_) {}
    syncEffectivePlaybackModes();
  }

  function saveSoloPlaybackModes() {
    try {
      localStorage.setItem(
        STORAGE_KEY_PLAYBACK_MODES,
        JSON.stringify({
          shuffleEnabled: state.soloShuffleEnabled,
          repeatMode: state.soloRepeatMode
        })
      );
    } catch (_) {}
  }

  function getPlaybackModeLabel() {
    const shuf = state.shuffleEnabled;
    const rep = state.repeatMode;
    const repText =
      rep === 'one' ? 'Ulang 1 Lagu' : rep === 'all' ? 'Ulang 1 Playlist' : '';
    if (shuf && repText) return `Acak Aktif · ${repText}`;
    if (shuf) return 'Acak Aktif';
    if (repText) return repText;
    return 'Pemutaran Berurutan';
  }

  function updatePlaybackModeButtonsUI() {
    const shufActive = Boolean(state.shuffleEnabled);
    const repMode = state.repeatMode;
    const shufTitle = shufActive ? 'Acak: Aktif' : 'Acak: Mati';
    const repTitle =
      repMode === 'one'
        ? 'Ulang: 1 Lagu'
        : repMode === 'all'
          ? 'Ulang: 1 Playlist'
          : 'Ulang: Mati';

    [dom.btnShuffleToggle, document.getElementById('btn-np-shuffle')].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('active-mode', shufActive);
      btn.setAttribute('aria-pressed', String(shufActive));
      btn.title = shufTitle;
    });

    [dom.btnRepeatToggle, document.getElementById('btn-np-repeat')].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('active-mode', repMode !== 'off');
      btn.classList.toggle('repeat-one', repMode === 'one');
      btn.setAttribute('aria-pressed', String(repMode !== 'off'));
      btn.title = repTitle;
    });

    const statusEl = document.getElementById('np-mode-status-text');
    if (statusEl) {
      statusEl.textContent = getPlaybackModeLabel();
    }
  }

  function syncEffectivePlaybackModes() {
    state.shuffleEnabled = state.inRoom ? state.roomShuffleEnabled : state.soloShuffleEnabled;
    state.repeatMode = state.inRoom ? state.roomRepeatMode : state.soloRepeatMode;
    updatePlaybackModeButtonsUI();
  }

  function toggleShuffleMode() {
    if (state.inRoom) {
      const next = !state.roomShuffleEnabled;
      state.roomShuffleEnabled = next;
      syncEffectivePlaybackModes();
      sendWsAction({ action: 'set_playback_mode', shuffle_enabled: next });
      return;
    }
    state.soloShuffleEnabled = !state.soloShuffleEnabled;
    state.soloPlayedIndices.clear();
    if (state.soloShuffleEnabled && state.soloQueue.length > 0) {
      state.soloPlayedIndices.add(state.soloTrackIndex);
    }
    saveSoloPlaybackModes();
    syncEffectivePlaybackModes();
  }

  function cycleRepeatMode() {
    const order = ['off', 'all', 'one'];
    if (state.inRoom) {
      const nextIdx = (order.indexOf(state.roomRepeatMode) + 1) % order.length;
      const next = order[nextIdx];
      state.roomRepeatMode = next;
      syncEffectivePlaybackModes();
      sendWsAction({ action: 'set_playback_mode', repeat_mode: next });
      return;
    }
    const nextIdx = (order.indexOf(state.soloRepeatMode) + 1) % order.length;
    state.soloRepeatMode = order[nextIdx];
    saveSoloPlaybackModes();
    syncEffectivePlaybackModes();
  }

  function toggleAudioMute() {
    state.audioEl.muted = !state.audioEl.muted;
    [dom.btnMuteToggle, dom.btnNpMute].forEach((btn) => {
      if (btn) btn.classList.toggle('active-mode', state.audioEl.muted);
    });
  }

  function setAudioVolume(vol) {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(vol) ? vol : 0.95));
    state.audioEl.muted = false;
    state.audioEl.volume = clamped;
    if (dom.volumeSlider) dom.volumeSlider.value = String(clamped);
    if (dom.npVolumeSlider) dom.npVolumeSlider.value = String(clamped);
    [dom.btnMuteToggle, dom.btnNpMute].forEach((btn) => {
      if (btn) btn.classList.remove('active-mode');
    });
  }

  function getEffectiveTrackDurationSec(track) {
    if (
      state.audioEl &&
      Number.isFinite(state.audioEl.duration) &&
      state.audioEl.duration > 0 &&
      (!track || state.loadedTrackId === track.id)
    ) {
      return state.audioEl.duration;
    }
    if (track && Number(track.duration_sec) > 0) {
      return Number(track.duration_sec);
    }
    return 0;
  }

  function advanceSoloTrack(isManual) {
    const len = state.soloQueue.length;
    if (!len) return;
    const cur = Math.min(state.soloTrackIndex, len - 1);

    if (state.soloShuffleEnabled && len > 1) {
      state.soloPlayedIndices.add(cur);
      const remaining = [];
      for (let i = 0; i < len; i++) {
        if (!state.soloPlayedIndices.has(i)) remaining.push(i);
      }
      if (remaining.length === 0) {
        if (!isManual && state.soloRepeatMode === 'off') {
          state.soloPlayedIndices.clear();
          state.audioEl.pause();
          state.audioEl.currentTime = 0;
          updateNowPlayingBar(state.soloQueue[cur], false);
          return;
        }
        state.soloPlayedIndices.clear();
        state.soloPlayedIndices.add(cur);
        for (let i = 0; i < len; i++) {
          if (i !== cur) remaining.push(i);
        }
      }
      const nextIdx = remaining[Math.floor(Math.random() * remaining.length)];
      state.soloPlayHistory.push(cur);
      if (state.soloPlayHistory.length > 50) state.soloPlayHistory.shift();
      state.soloPlayedIndices.add(nextIdx);
      playSoloTrackAtIndex(nextIdx);
      return;
    }

    if (cur + 1 < len) {
      if (len > 1) {
        state.soloPlayHistory.push(cur);
        if (state.soloPlayHistory.length > 50) state.soloPlayHistory.shift();
      }
      playSoloTrackAtIndex(cur + 1);
    } else if (isManual || state.soloRepeatMode === 'all') {
      if (len > 1) {
        state.soloPlayHistory.push(cur);
        if (state.soloPlayHistory.length > 50) state.soloPlayHistory.shift();
      }
      playSoloTrackAtIndex(0);
    } else {
      state.audioEl.pause();
      state.audioEl.currentTime = 0;
      updateNowPlayingBar(state.soloQueue[cur], false);
    }
  }

  function prevSoloTrack() {
    const len = state.soloQueue.length;
    if (!len) return;
    const cur = Math.min(state.soloTrackIndex, len - 1);
    if (state.soloShuffleEnabled && len > 1) {
      while (state.soloPlayHistory.length > 0) {
        const prevIdx = state.soloPlayHistory.pop();
        if (typeof prevIdx === 'number' && prevIdx >= 0 && prevIdx < len && prevIdx !== cur) {
          playSoloTrackAtIndex(prevIdx);
          return;
        }
      }
    }
    playSoloTrackAtIndex((cur - 1 + len) % len);
  }

  function enterLiveRoom(roomName) {
    const target = (roomName || 'Lobby').trim() || 'Lobby';

    if (!state.inRoom) {
      try {
        const soloSnapshot = {
          soloQueue: state.soloQueue,
          soloTrackIndex: state.soloTrackIndex,
          currentTime: state.audioEl.currentTime || 0,
          loadedTrackId: state.loadedTrackId,
          wasPlaying: !state.audioEl.paused
        };
        sessionStorage.setItem(STORAGE_KEY_SOLO_STATE, JSON.stringify(soloSnapshot));
      } catch (_) {}
    }

    state.inRoom = true;
    state.roomId = target;

    if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
      connectWebSocket();
    } else {
      sendWsAction({
        action: 'join_room',
        room_id: state.roomId,
        device_name: state.deviceName,
        arch: state.arch,
        client_timestamp_ms: Date.now()
      });
      sendRapidNtpPings();
    }

    loadCustomPlaylists();
    syncEffectivePlaybackModes();
    updateRoomModeUI();
    renderRoomsUI();
  }

  function leaveLiveRoomToSolo(silent) {
    if (state.inRoom && state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWsAction({ action: 'leave_room' });
    }
    state.inRoom = false;
    state.roomSyncAnchor = null;
    state.pendingRoomAddTrackIds = [];
    syncEffectivePlaybackModes();

    if (state.scheduledPlayTimer) {
      clearTimeout(state.scheduledPlayTimer);
      state.scheduledPlayTimer = null;
    }

    // Stop room audio immediately when leaving room
    try {
      state.audioEl.pause();
    } catch (_) {}

    let restoredTrack = null;
    let restoredTime = 0;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_SOLO_STATE);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && Array.isArray(saved.soloQueue)) {
          state.soloQueue = saved.soloQueue;
          state.soloTrackIndex = saved.soloTrackIndex || 0;
          if (saved.loadedTrackId && state.soloQueue[state.soloTrackIndex]) {
            const track = state.soloQueue[state.soloTrackIndex];
            if (track.id === saved.loadedTrackId) {
              restoredTrack = track;
              restoredTime = Number(saved.currentTime) || 0;
            }
          }
        }
      }
    } catch (_) {}

    if (restoredTrack) {
      state.currentTrack = restoredTrack;
      state.loadedTrackId = restoredTrack.id;
      const streamUrl = `/api/v1/stream/${encodeURIComponent(restoredTrack.id)}`;
      if (!state.audioEl.src || !state.audioEl.src.endsWith(streamUrl)) {
        state.audioEl.src = streamUrl;
      }
      const applySeek = () => {
        if (restoredTime > 0 && Number.isFinite(restoredTime)) {
          try {
            state.audioEl.currentTime = restoredTime;
          } catch (_) {}
        }
      };
      if (state.audioEl.readyState >= 1) {
        applySeek();
      } else {
        state.audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
      }
      updateNowPlayingBar(restoredTrack, false);
    } else {
      state.currentTrack = null;
      state.loadedTrackId = null;
      state.audioEl.removeAttribute('src');
      dom.progressBufferedBar.style.width = '0%';
      dom.progressPlayedBar.style.width = '0%';
      dom.timeCurrent.textContent = '0:00';
      dom.timeDuration.textContent = '0:00';
      updateNowPlayingBar(null, false);
    }

    updateRoomModeUI();
    renderConnectedUsers([]);
    renderRoomPlaylistTab();
    renderRoomsUI();

    if (!silent && !restoredTrack) {
      dom.nowPlayingArtist.textContent = 'Mode Solo Aktif (Mandiri)';
    }
    if (typeof window.__senandungSyncNpModal === 'function') {
      window.__senandungSyncNpModal();
    }
  }

  function updateRoomModeUI() {
    if (state.inRoom) {
      dom.topbarRoomBadge.textContent = `Room: ${state.roomId}`;
      dom.wsStatusDot.classList.add('online');
      dom.btnTopbarLeaveRoom.classList.remove('hidden');
      dom.btnModalLeaveRoom.classList.remove('hidden');
      dom.btnRoomTabLeave.classList.remove('hidden');
      dom.btnRoomTabJoin.classList.add('hidden');
      dom.activeRoomLabel.textContent = `Room ${state.roomId}`;
      dom.headingRoomTab.textContent = `Live Room Aktif: ${state.roomId}`;
      dom.roomTabModeDesc.textContent =
        `Anda sedang tersinkronisasi di room "${state.roomId}". Klik "Keluar Room" kapan saja untuk kembali mendengarkan di Mode Solo.`;
    } else {
      dom.topbarRoomBadge.textContent = 'Mode Solo';
      dom.wsStatusDot.classList.remove('online');
      dom.btnTopbarLeaveRoom.classList.add('hidden');
      dom.btnModalLeaveRoom.classList.add('hidden');
      dom.btnRoomTabLeave.classList.add('hidden');
      dom.btnRoomTabJoin.classList.remove('hidden');
      dom.activeRoomLabel.textContent = 'Solo (Mandiri)';
      dom.ntpOffsetBadge.textContent = 'Lokal';
      dom.listenerCountBadge.textContent = '1';
      dom.headingRoomTab.textContent = 'Mode Solo (Pemutar Mandiri)';
      dom.roomTabModeDesc.textContent =
        'Anda sedang mendengarkan musik secara mandiri (Solo). Pilih Live Room dari daftar di bawah untuk mulai mendengarkan bersama perangkat lain.';
    }
    if (typeof renderSettingsTab === 'function') renderSettingsTab();
  }

  function bindAutoExitRoomLifecycle() {
    window.addEventListener('pagehide', () => {
      if (state.inRoom) {
        leaveLiveRoomToSolo(true);
      }
    });

    window.addEventListener('beforeunload', () => {
      if (state.inRoom) {
        leaveLiveRoomToSolo(true);
      }
    });

    document.addEventListener('visibilitychange', () => {
      const isStandalonePwa =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
      if (document.visibilityState === 'hidden' && isStandalonePwa && state.inRoom) {
        leaveLiveRoomToSolo(true);
      }
    });
  }

  // ==========================================================================
  // 5. DIRECT HTML5 AUDIO ENGINE
  // ==========================================================================
  function playTrackDirectly(track, startSeekSec) {
    if (!track || !track.id) return;

    state.audioUnlocked = true;
    state.currentTrack = track;
    const streamUrl = `/api/v1/stream/${encodeURIComponent(track.id)}`;
    state.audioEl.muted = false;
    const sliderVol = parseFloat(dom.volumeSlider.value);
    state.audioEl.volume = Number.isFinite(sliderVol) && sliderVol > 0 ? sliderVol : 0.95;

    const needsLoad = state.loadedTrackId !== track.id || !state.audioEl.src;
    if (needsLoad) {
      state.loadedTrackId = track.id;
      state.audioEl.src = streamUrl;
      dom.progressBufferedBar.style.width = '0%';
      dom.progressPlayedBar.style.width = '0%';
    }

    if (typeof startSeekSec === 'number' && startSeekSec > 0) {
      const applySeek = () => {
        try {
          state.audioEl.currentTime = startSeekSec;
        } catch (_) {}
      };
      if (state.audioEl.readyState >= 1) {
        applySeek();
      } else {
        state.audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
      }
    }

    recordTrackToHistory(track);
    updateNowPlayingBar(track, true);

    const executePlay = () => {
      try {
        const playPromise = state.audioEl.play();
        if (playPromise !== undefined) {
          state.pendingPlayPromise = playPromise;
          playPromise
            .then(() => {
              state.pendingPlayPromise = null;
              state.isPlaying = true;
              dom.roomErrorBanner.classList.add('hidden');
              updateTransportButtonsUI(true);
              highlightActiveTrackRows(track.id);
              if (typeof window.__senandungSyncNpModal === 'function') {
                window.__senandungSyncNpModal();
              }
            })
            .catch((err) => {
              state.pendingPlayPromise = null;
              if (err.name === 'AbortError') {
                return;
              }
              state.isPlaying = false;
              updateTransportButtonsUI(false);
              dom.roomErrorText.textContent = `Klik di sini atau tombol Putar untuk mengaktifkan audio (${err.message}).`;
              dom.roomErrorBanner.classList.remove('hidden');
            });
        }
      } catch (err) {
        state.pendingPlayPromise = null;
        if (err.name !== 'AbortError') {
          state.isPlaying = false;
          updateTransportButtonsUI(false);
          dom.roomErrorText.textContent = `Gagal memutar: ${err.message}`;
          dom.roomErrorBanner.classList.remove('hidden');
        }
      }
    };

    if (state.pendingPlayPromise) {
      state.pendingPlayPromise.finally(executePlay);
    } else {
      executePlay();
    }
  }

  function playSoloTrackAtIndex(idx) {
    if (!state.soloQueue.length) return;
    const bounded = ((idx % state.soloQueue.length) + state.soloQueue.length) % state.soloQueue.length;
    state.soloTrackIndex = bounded;
    if (state.soloShuffleEnabled) {
      state.soloPlayedIndices.add(bounded);
    }
    const track = state.soloQueue[bounded];
    playTrackDirectly(track, 0);
  }

  function addTrackToCurrentRoom(track, btnEl) {
    if (!track || !track.id) return;
    if (!state.inRoom) {
      state.pendingRoomAddTrackIds.push(track.id);
      enterLiveRoom(state.roomId || 'Lobby');
    } else if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWsAction({ action: 'add_track', track_id: track.id });
    } else {
      state.pendingRoomAddTrackIds.push(track.id);
      connectWebSocket();
    }

    if (btnEl) {
      btnEl.textContent = 'Ditambahkan';
      btnEl.disabled = true;
      setTimeout(() => {
        btnEl.disabled = false;
        btnEl.textContent = '+ Room';
      }, 1500);
    }
    showToast(`"${track.title || track.id}" ditambahkan ke Room ${state.roomId || 'Lobby'}.`, 'success');
  }

  function handleUserPlayTrack(track, queueSource) {
    if (Array.isArray(queueSource) && queueSource.length > 0) {
      state.soloQueue = queueSource.slice();
    } else if (!state.soloQueue.length) {
      state.soloQueue = state.libraryTracks.slice();
    }

    const idx = state.soloQueue.findIndex((t) => t.id === track.id);
    if (idx !== -1) {
      state.soloTrackIndex = idx;
    } else {
      state.soloQueue.unshift(track);
      state.soloTrackIndex = 0;
    }
    state.soloPlayedIndices.clear();
    if (state.soloShuffleEnabled) {
      state.soloPlayedIndices.add(state.soloTrackIndex);
    }

    playTrackDirectly(track, 0);

    if (state.inRoom) {
      const roomIdx = state.roomPlaylist.findIndex((t) => t.id === track.id || t.youtube_id === track.youtube_id);
      if (roomIdx !== -1) {
        sendWsAction({
          action: 'select_track',
          track_index: roomIdx
        });
      } else {
        sendWsAction({
          action: 'add_track',
          track_id: track.id
        });
      }
    }
  }

  function scheduleRoomPlay(track, playTimestamp, ntpOffset, seekPositionSec) {
    if (!track) return;
    if (state.scheduledPlayTimer) {
      clearTimeout(state.scheduledPlayTimer);
      state.scheduledPlayTimer = null;
    }

    const now = Date.now();
    const serverTime = now + ntpOffset;
    const rawDelayMs = playTimestamp - serverTime;
    const targetSeek = typeof seekPositionSec === 'number' ? seekPositionSec : 0;

    state.roomSyncAnchor = {
      playTimestamp,
      seekPositionSec: targetSeek,
      trackId: track.id
    };

    if (rawDelayMs > 0 && rawDelayMs < 3000) {
      state.scheduledPlayTimer = setTimeout(() => {
        playTrackDirectly(track, targetSeek);
      }, rawDelayMs);
    } else {
      const lateSec = rawDelayMs < 0 ? Math.abs(rawDelayMs) / 1000 : 0;
      const maxDur = track.duration_sec > 0 ? Math.max(0, track.duration_sec - 0.5) : Infinity;
      const syncedPos = Math.min(targetSeek + lateSec, maxDur);
      playTrackDirectly(track, syncedPos);
    }
  }

  function refreshLikeButtonState(track) {
    const likeButtons = [dom.btnLikeCurrent, dom.btnNpLike].filter(Boolean);
    if (!likeButtons.length) return;
    const isFav = Boolean(track && (state.customPlaylists.Favorit || []).some((t) => t.id === track.id));
    likeButtons.forEach((btn) => {
      const outline = btn.querySelector('.ox-heart-outline');
      const filled = btn.querySelector('.ox-heart-filled');
      if (outline && filled) {
        outline.classList.toggle('hidden', isFav);
        filled.classList.toggle('hidden', !isFav);
      } else {
        btn.textContent = isFav ? '♥' : '♡';
      }
      btn.classList.toggle('liked', isFav);
      btn.setAttribute('aria-pressed', String(isFav));
      btn.setAttribute('title', isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit');
    });
  }

  function updateNowPlayingBar(track, isPlaying) {
    if (!track) {
      dom.nowPlayingTitle.textContent = 'Pilih lagu di Beranda untuk memutar';
      dom.nowPlayingArtist.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo Aktif';
      dom.nowPlayingArtwork.src = DEFAULT_ARTWORK_SVG;
      dom.timeDuration.textContent = '0:00';
      refreshLikeButtonState(null);
      updateTransportButtonsUI(false);
      if (typeof window.__senandungSyncNpModal === 'function') {
        window.__senandungSyncNpModal();
      }
      return;
    }

    const modeTag = state.inRoom ? `Room ${state.roomId}` : 'Mode Solo';
    dom.nowPlayingTitle.textContent = track.title;
    dom.nowPlayingArtist.textContent = `${track.artist} • ${modeTag}`;
    dom.nowPlayingArtwork.src = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
    const effDur = getEffectiveTrackDurationSec(track);
    if (effDur > 0) {
      dom.timeDuration.textContent = formatSeconds(effDur);
    }

    refreshLikeButtonState(track);
    updateTransportButtonsUI(isPlaying);
    if (typeof window.__senandungSyncNpModal === 'function') {
      window.__senandungSyncNpModal();
    }

    if ('mediaSession' in navigator) {
      const artworkSrc = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
      const artworkType = track.thumbnail_url ? 'image/jpeg' : 'image/svg+xml';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title || 'Senandung Track',
        artist: track.artist || 'Senandung',
        album: extractAlbumName(track) || 'Senandung Music',
        artwork: [
          { src: artworkSrc, sizes: '96x96', type: artworkType },
          { src: artworkSrc, sizes: '192x192', type: artworkType },
          { src: artworkSrc, sizes: '512x512', type: artworkType }
        ]
      });
    }
  }

  function updateTransportButtonsUI(isPlaying) {
    if (isPlaying) {
      dom.iconPlay.classList.add('hidden');
      dom.iconPause.classList.remove('hidden');
      dom.btnPlayLabel.textContent = 'Jeda';
    } else {
      dom.iconPause.classList.add('hidden');
      dom.iconPlay.classList.remove('hidden');
      dom.btnPlayLabel.textContent = 'Putar';
    }
  }

  function highlightActiveTrackRows(activeTrackId) {
    document.querySelectorAll('[data-track-id]').forEach((el) => {
      el.classList.toggle('active-playing', el.getAttribute('data-track-id') === activeTrackId);
    });
  }

  function bindAudioEvents() {
    state.audioEl.addEventListener('progress', () => {
      const audio = state.audioEl;
      if (audio.buffered && audio.buffered.length > 0 && audio.duration > 0) {
        const bufferedEnd = audio.buffered.end(audio.buffered.length - 1);
        const pct = Math.min(100, Math.max(0, (bufferedEnd / audio.duration) * 100));
        dom.progressBufferedBar.style.width = `${pct.toFixed(1)}%`;
        dom.bufferPercentLabel.textContent = `Buffer ${Math.round(pct)}%`;
      }
    });

    const syncActualAudioDuration = () => {
      const effDur = getEffectiveTrackDurationSec(state.currentTrack);
      if (effDur > 0) {
        dom.timeDuration.textContent = formatSeconds(effDur);
      }
      if (typeof window.__senandungSyncNpModal === 'function') {
        window.__senandungSyncNpModal();
      }
    };
    state.audioEl.addEventListener('loadedmetadata', syncActualAudioDuration);
    state.audioEl.addEventListener('durationchange', syncActualAudioDuration);

    state.audioEl.addEventListener('timeupdate', () => {
      const current = state.audioEl.currentTime || 0;
      const duration = getEffectiveTrackDurationSec(state.currentTrack);
      dom.timeCurrent.textContent = formatSeconds(current);
      if (duration > 0) {
        dom.timeDuration.textContent = formatSeconds(duration);
        const pct = Math.min(100, Math.max(0, (current / duration) * 100));
        dom.progressPlayedBar.style.width = `${pct.toFixed(2)}%`;
        dom.progressRail.setAttribute('aria-valuenow', String(Math.round(pct)));
      }
    });

    state.audioEl.addEventListener('play', () => {
      state.isPlaying = true;
      updateTransportButtonsUI(true);
      if (state.inRoom) syncActiveRoomSummaryInList(true);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
      }
    });

    state.audioEl.addEventListener('pause', () => {
      state.isPlaying = false;
      updateTransportButtonsUI(false);
      if (state.inRoom) syncActiveRoomSummaryInList(false);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
    });

    state.audioEl.addEventListener('ended', () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
      }
      if (state.inRoom) {
        sendWsAction({
          action: 'track_ended',
          finished_index: state.roomTrackIndex
        });
        return;
      }
      if (state.soloRepeatMode === 'one') {
        state.audioEl.currentTime = 0;
        state.audioEl.play().catch(() => {});
        return;
      }
      if (state.soloQueue.length > 0) {
        advanceSoloTrack(false);
      }
    });

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => {
          if (!state.loadedTrackId) {
            const first = state.soloQueue[0] || state.libraryTracks[0];
            if (first) handleUserPlayTrack(first, state.libraryTracks);
          } else {
            state.audioEl.play().catch(() => {});
            if (state.inRoom) {
              sendWsAction({
                action: 'play',
                track_index: state.roomTrackIndex,
                seek_position_sec: state.audioEl.currentTime || 0
              });
            }
          }
        });

        navigator.mediaSession.setActionHandler('pause', () => {
          state.audioEl.pause();
          if (state.inRoom) {
            sendWsAction({
              action: 'pause',
              seek_position_sec: state.audioEl.currentTime || 0
            });
          }
        });

        navigator.mediaSession.setActionHandler('previoustrack', () => {
          if (state.audioEl.currentTime > 4) {
            state.audioEl.currentTime = 0;
            if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: 0 });
          } else if (state.inRoom) {
            sendWsAction({ action: 'prev_track' });
          } else if (state.soloQueue.length > 0) {
            prevSoloTrack();
          }
        });

        navigator.mediaSession.setActionHandler('nexttrack', () => {
          if (state.inRoom) {
            sendWsAction({ action: 'next_track' });
          } else if (state.soloQueue.length > 0) {
            advanceSoloTrack(true);
          }
        });

        navigator.mediaSession.setActionHandler('seekbackward', null);
        navigator.mediaSession.setActionHandler('seekforward', null);

        navigator.mediaSession.setActionHandler('seekto', (details) => {
          if (details.seekTime !== undefined && Number.isFinite(details.seekTime)) {
            state.audioEl.currentTime = details.seekTime;
            if (state.inRoom) {
              sendWsAction({ action: 'seek', seek_position_sec: details.seekTime });
            }
          }
        });
      } catch (_) {}
    }
  }

  // ==========================================================================
  // 6. BERANDA CATEGORIZATION & PERMANENT TRACK DELETE (ADMIN)
  // ==========================================================================
  function extractAlbumName(track) {
    if (track.file_path && typeof track.file_path === 'string') {
      const parts = track.file_path.split('/').filter(Boolean);
      if (parts.length >= 2) {
        const parentFolder = parts[parts.length - 2];
        if (
          parentFolder &&
          parentFolder !== 'senandung' &&
          parentFolder !== 'tracks' &&
          parentFolder !== 'hdd1' &&
          parentFolder !== 'Music'
        ) {
          return parentFolder;
        }
      }
    }
    const cleanArtist = (track.artist || 'Koleksi Lokal').trim();
    return cleanArtist === 'Koleksi Lokal' || cleanArtist === 'Koleksi STB'
      ? 'Album Koleksi Lokal'
      : `Terbaik ${cleanArtist}`;
  }

  function extractBandName(track) {
    const rawArtist = (track.artist || '').trim();
    if (
      rawArtist &&
      rawArtist !== 'Koleksi Lokal' &&
      rawArtist !== 'Koleksi STB' &&
      rawArtist !== 'YouTube Music'
    ) {
      return rawArtist.replace(/\s+Official$/i, '').trim();
    }
    if (track.title && track.title.includes(' - ')) {
      return track.title.split(' - ')[0].trim();
    }
    return 'Koleksi Lokal';
  }

  function renderHomeCategories() {
    renderHomeAlbumsSection();
    renderHomeBandsSection();
    renderHomeHistorySection();
    renderHomeAllSongsSection();
    if (typeof renderSettingsTab === 'function') renderSettingsTab();
  }

  function renderHomeAlbumsSection() {
    dom.homeAlbumCarousel.innerHTML = '';
    const albumMap = new Map();

    state.libraryTracks.forEach((tr) => {
      const albumTitle = extractAlbumName(tr);
      if (!albumMap.has(albumTitle)) {
        albumMap.set(albumTitle, []);
      }
      albumMap.get(albumTitle).push(tr);
    });

    if (albumMap.size === 0) {
      dom.homeSecAlbum.classList.add('hidden');
      return;
    }
    const showAlbumSec = state.homeFilter === 'all' || state.homeFilter === 'album';
    dom.homeSecAlbum.classList.toggle('hidden', !showAlbumSec);

    albumMap.forEach((tracksInAlbum, albumTitle) => {
      const card = document.createElement('article');
      card.className = 'ox-shelf-card';

      const coverBox = document.createElement('div');
      coverBox.className = 'ox-shelf-cover';

      const coverBtn = document.createElement('button');
      coverBtn.type = 'button';
      coverBtn.className = 'ox-shelf-cover-btn';
      coverBtn.setAttribute('aria-label', `Putar Album ${albumTitle}`);
      coverBtn.addEventListener('click', () => {
        handleUserPlayTrack(tracksInAlbum[0], tracksInAlbum);
      });

      if (tracksInAlbum.length >= 4) {
        const grid = document.createElement('div');
        grid.className = 'ox-shelf-collage';
        [0, 1, 2, 3].forEach((offset) => {
          const tr = tracksInAlbum[offset % tracksInAlbum.length];
          const im = document.createElement('img');
          im.src = tr.thumbnail_url || DEFAULT_ARTWORK_SVG;
          im.alt = '';
          im.width = 90;
          im.height = 90;
          im.loading = 'lazy';
          im.addEventListener('error', () => {
            im.src = DEFAULT_ARTWORK_SVG;
          });
          grid.appendChild(im);
        });
        coverBtn.appendChild(grid);
      } else {
        const im = document.createElement('img');
        im.className = 'ox-shelf-single';
        im.src = tracksInAlbum[0].thumbnail_url || DEFAULT_ARTWORK_SVG;
        im.alt = '';
        im.width = 180;
        im.height = 180;
        im.loading = 'lazy';
        im.addEventListener('error', () => {
          im.src = DEFAULT_ARTWORK_SVG;
        });
        coverBtn.appendChild(im);
      }

      const scrim = document.createElement('span');
      scrim.className = 'ox-scrim-foot';
      scrim.setAttribute('aria-hidden', 'true');
      coverBtn.appendChild(scrim);

      const badge = document.createElement('span');
      badge.className = 'ox-shelf-tag';
      badge.textContent = `${tracksInAlbum.length} lagu`;
      coverBtn.appendChild(badge);

      const onArt = document.createElement('div');
      onArt.className = 'ox-shelf-on-art';
      const titleEl = document.createElement('h3');
      titleEl.className = 'ox-shelf-cover-title';
      titleEl.textContent = albumTitle;
      onArt.appendChild(titleEl);
      coverBtn.appendChild(onArt);

      const playOverlay = document.createElement('button');
      playOverlay.type = 'button';
      playOverlay.className = 'ox-shelf-play-btn';
      playOverlay.setAttribute('aria-label', `Putar cepat ${albumTitle}`);
      playOverlay.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z"/></svg>`;
      playOverlay.addEventListener('click', (ev) => {
        ev.stopPropagation();
        handleUserPlayTrack(tracksInAlbum[0], tracksInAlbum);
      });

      coverBox.appendChild(coverBtn);
      coverBox.appendChild(playOverlay);

      const subEl = document.createElement('p');
      subEl.className = 'ox-shelf-sub';
      subEl.textContent = `Album · ${extractBandName(tracksInAlbum[0])}`;

      card.appendChild(coverBox);
      card.appendChild(subEl);
      dom.homeAlbumCarousel.appendChild(card);
    });
  }

  function renderHomeBandsSection() {
    dom.homeBandCarousel.innerHTML = '';
    const bandMap = new Map();

    state.libraryTracks.forEach((tr) => {
      const band = extractBandName(tr);
      if (!bandMap.has(band)) {
        bandMap.set(band, []);
      }
      bandMap.get(band).push(tr);
    });

    const playlistEntries = Object.entries(state.customPlaylists || {}).filter(
      ([, list]) => Array.isArray(list) && list.filter((t) => t && t.id !== '__init__').length > 0
    );

    if (bandMap.size === 0 && playlistEntries.length === 0) {
      dom.homeSecBand.classList.add('hidden');
      return;
    }
    const showBandSec = state.homeFilter === 'all' || state.homeFilter === 'band';
    dom.homeSecBand.classList.toggle('hidden', !showBandSec);

    let artIdx = 0;

    // 1. Custom Playlist Highlight Cards (4:5 Poster Style)
    playlistEntries.forEach(([plName, rawTracks]) => {
      const tracks = rawTracks.filter((t) => t && t.id !== '__init__');
      artIdx = (artIdx % 4) + 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ox-poster-card ox-art-${artIdx}`;

      const thumbUrl = tracks[0] && tracks[0].thumbnail_url;
      if (thumbUrl && !thumbUrl.startsWith('data:image/svg+xml')) {
        const img = document.createElement('img');
        img.className = 'ox-poster-img';
        img.src = thumbUrl;
        img.alt = '';
        img.width = 220;
        img.height = 275;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          img.remove();
        });
        btn.appendChild(img);
      }

      const scrim = document.createElement('span');
      scrim.className = 'ox-poster-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      btn.appendChild(scrim);

      const badge = document.createElement('span');
      badge.className = 'ox-poster-badge';
      badge.textContent = 'Playlist';
      btn.appendChild(badge);

      const body = document.createElement('span');
      body.className = 'ox-poster-body';
      const titleEl = document.createElement('span');
      titleEl.className = 'ox-poster-title';
      titleEl.textContent = plName;
      const subEl = document.createElement('span');
      subEl.className = 'ox-poster-sub';
      subEl.textContent = `${tracks.length} lagu · Koleksi Pilihan`;
      body.appendChild(titleEl);
      body.appendChild(subEl);
      btn.appendChild(body);

      btn.addEventListener('click', () => {
        state.activeCustomPlaylistName = plName;
        if (tracks.length > 0) {
          handleUserPlayTrack(tracks[0], tracks);
        }
        switchTab('playlist');
      });

      dom.homeBandCarousel.appendChild(btn);
    });

    // 2. Real Artist / Band Poster Cards
    bandMap.forEach((tracksByBand, bandName) => {
      artIdx = (artIdx % 4) + 1;
      const isSelected = state.selectedBandFilter === bandName;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ox-poster-card ox-art-${artIdx}${isSelected ? ' active-band' : ''}`;
      btn.setAttribute('aria-pressed', String(isSelected));

      const thumbUrl = tracksByBand[0] && tracksByBand[0].thumbnail_url;
      if (thumbUrl && !thumbUrl.startsWith('data:image/svg+xml')) {
        const img = document.createElement('img');
        img.className = 'ox-poster-img';
        img.src = thumbUrl;
        img.alt = '';
        img.width = 220;
        img.height = 275;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          img.remove();
        });
        btn.appendChild(img);
      }

      const scrim = document.createElement('span');
      scrim.className = 'ox-poster-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      btn.appendChild(scrim);

      const badge = document.createElement('span');
      badge.className = 'ox-poster-badge';
      badge.textContent = isSelected ? 'Dipilih' : 'Grup Band';
      btn.appendChild(badge);

      const body = document.createElement('span');
      body.className = 'ox-poster-body';
      const nameEl = document.createElement('span');
      nameEl.className = 'ox-poster-title';
      nameEl.textContent = bandName;
      const countEl = document.createElement('span');
      countEl.className = 'ox-poster-sub';
      countEl.textContent = `${tracksByBand.length} lagu · Putar & Saring`;
      body.appendChild(nameEl);
      body.appendChild(countEl);
      btn.appendChild(body);

      btn.addEventListener('click', () => {
        if (state.selectedBandFilter === bandName) {
          state.selectedBandFilter = '';
          dom.localSongFilterInput.value = '';
          state.localSearchKeyword = '';
          dom.btnClearBandFilter.classList.add('hidden');
        } else {
          state.selectedBandFilter = bandName;
          dom.localSongFilterInput.value = bandName;
          state.localSearchKeyword = bandName;
          dom.btnClearBandFilter.classList.remove('hidden');
          handleUserPlayTrack(tracksByBand[0], tracksByBand);
        }
        renderHomeBandsSection();
        renderHomeAllSongsSection();
      });

      dom.homeBandCarousel.appendChild(btn);
    });
  }

  function loadHistoryFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.playHistory = parsed;
        }
      }
    } catch (_) {}
  }

  function recordTrackToHistory(track) {
    if (!track || !track.id) return;
    state.playHistory = state.playHistory.filter((t) => t.id !== track.id);
    state.playHistory.unshift({
      id: track.id,
      youtube_id: track.youtube_id || track.id,
      title: track.title,
      artist: track.artist,
      duration_sec: track.duration_sec || 0,
      thumbnail_url: track.thumbnail_url || DEFAULT_ARTWORK_SVG
    });
    if (state.playHistory.length > 30) {
      state.playHistory = state.playHistory.slice(0, 30);
    }
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.playHistory));
    } catch (_) {}
    renderHomeHistorySection();
  }

  function renderHomeHistorySection() {
    dom.homeHistoryCarousel.innerHTML = '';
    if (dom.settingsHistoryCount) {
      dom.settingsHistoryCount.textContent = `${state.playHistory.length} lagu`;
    }
    if (!state.playHistory.length) {
      dom.historyEmptyState.classList.remove('hidden');
      return;
    }
    dom.historyEmptyState.classList.add('hidden');

    state.playHistory.slice(0, 6).forEach((track, idx) => {
      const isCurrent = state.loadedTrackId === track.id;
      const row = createSongTableRow(track, idx + 1, {
        isActive: isCurrent,
        onPlay: () => handleUserPlayTrack(track, state.playHistory),
        onAddPlaylist: () => addTrackToActiveCustomPlaylist(track),
        onAddRoom: (btnEl) => addTrackToCurrentRoom(track, btnEl)
      });
      dom.homeHistoryCarousel.appendChild(row);
    });
  }

  async function deleteTrackPermanently(track) {
    if (!track || !track.id) return;
    if (
      !window.confirm(
        `Hapus lagu "${track.title}" secara permanen dari penyimpanan disk dan database? Tindakan ini tidak bisa dibatalkan.`
      )
    ) {
      return;
    }

    const resp = await adminFetch(`/api/v1/tracks/${encodeURIComponent(track.id)}`, {
      method: 'DELETE'
    });
    if (!resp) return;

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      showToast(errData.error || 'Gagal menghapus lagu dari server.', 'error');
      return;
    }

    if (state.loadedTrackId === track.id) {
      state.audioEl.pause();
      state.audioEl.removeAttribute('src');
      state.loadedTrackId = null;
      state.currentTrack = null;
      updateNowPlayingBar(null, false);
    }

    state.libraryTracks = state.libraryTracks.filter((t) => t.id !== track.id);
    state.soloQueue = state.soloQueue.filter((t) => t.id !== track.id);
    state.roomPlaylist = state.roomPlaylist.filter((t) => t.id !== track.id);
    state.playHistory = state.playHistory.filter((t) => t.id !== track.id);
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.playHistory));
    } catch (_) {}

    Object.keys(state.customPlaylists).forEach((name) => {
      state.customPlaylists[name] = (state.customPlaylists[name] || []).filter((t) => t.id !== track.id);
    });
    saveCustomPlaylistsLocalCache();

    renderHomeCategories();
    renderRoomPlaylistTab();
    if (state.activeTab === 'playlist') renderCustomPlaylistsTab();
    showToast(`Lagu "${track.title}" dihapus permanen.`, 'success');
  }

  function renderHomeAllSongsSection() {
    if (dom.libraryLoadingState) {
      dom.libraryLoadingState.classList.toggle('hidden', !state.libraryLoading);
    }
    if (dom.libraryErrorState) {
      dom.libraryErrorState.classList.toggle('hidden', !state.libraryError);
      if (dom.libraryErrorText && state.libraryError) {
        dom.libraryErrorText.textContent = state.libraryError;
      }
    }

    dom.serverLibraryList.innerHTML = '';
    const kw = (state.localSearchKeyword || '').trim().toLowerCase();

    const filtered = state.libraryTracks.filter((tr) => {
      if (!kw) return true;
      const titleMatch = (tr.title || '').toLowerCase().includes(kw);
      const artistMatch = (tr.artist || '').toLowerCase().includes(kw);
      const bandMatch = extractBandName(tr).toLowerCase().includes(kw);
      const albumMatch = extractAlbumName(tr).toLowerCase().includes(kw);
      return titleMatch || artistMatch || bandMatch || albumMatch;
    });

    state.filteredLibraryTracks = filtered;
    dom.libraryTotalCount.textContent = `${filtered.length} lagu`;

    if (filtered.length === 0 && !state.libraryLoading) {
      dom.libraryEmptyState.classList.remove('hidden');
      return;
    }
    dom.libraryEmptyState.classList.add('hidden');

    filtered.forEach((track, idx) => {
      const row = createSongTableRow(track, idx + 1, {
        isActive: state.loadedTrackId === track.id,
        onPlay: () => handleUserPlayTrack(track, filtered),
        onAddPlaylist: () => addTrackToActiveCustomPlaylist(track),
        onAddRoom: (btnEl) => addTrackToCurrentRoom(track, btnEl),
        onAdminDelete: state.adminUnlocked ? () => deleteTrackPermanently(track) : null
      });
      dom.serverLibraryList.appendChild(row);
    });
  }

  function openTrackActionSheet(track, opts, triggerEl) {
    if (!dom.trackActionSheet || !track) return;
    state.activeSheetTrigger = triggerEl || null;

    if (dom.trackSheetThumb) {
      dom.trackSheetThumb.src = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
      dom.trackSheetThumb.onerror = () => {
        dom.trackSheetThumb.src = DEFAULT_ARTWORK_SVG;
      };
    }
    if (dom.trackSheetSongTitle) {
      dom.trackSheetSongTitle.textContent = track.title || 'Tanpa Judul';
    }
    if (dom.trackSheetSongArtist) {
      dom.trackSheetSongArtist.textContent = `${extractBandName(track)} · ${extractAlbumName(track)}`;
    }

    if (dom.trackSheetActions) {
      dom.trackSheetActions.innerHTML = '';

      const addSheetAction = (label, onClick, isDanger = false) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ox-sheet-action-btn${isDanger ? ' danger' : ''}`;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          closeTrackActionSheet();
          onClick();
        });
        dom.trackSheetActions.appendChild(btn);
      };

      addSheetAction('Putar Sekarang', () => opts.onPlay());

      const isFav = (state.customPlaylists.Favorit || []).some((t) => t.id === track.id);
      addSheetAction(isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit', () => {
        toggleFavoriteTrack(track);
      });

      if (opts.onAddPlaylist) {
        const activePl = state.activeCustomPlaylistName || 'Favorit';
        addSheetAction(`Tambah ke Playlist "${activePl}"`, () => {
          opts.onAddPlaylist();
          showToast(`"${track.title}" ditambahkan ke ${activePl}.`, 'success');
        });
      }

      if (opts.onAddRoom) {
        const roomLabel = opts.roomActionLabel === 'Keluarkan'
          ? 'Keluarkan dari Daftar Ini'
          : 'Tambah ke Live Room';
        addSheetAction(roomLabel, () => opts.onAddRoom(null));
      }

      if (opts.onAdminDelete) {
        addSheetAction('Hapus Lagu Permanen (Admin)', () => opts.onAdminDelete(), true);
      }
    }

    dom.trackActionSheet.classList.remove('hidden');
    if (dom.btnCloseTrackSheet) dom.btnCloseTrackSheet.focus();
  }

  function closeTrackActionSheet() {
    if (!dom.trackActionSheet || dom.trackActionSheet.classList.contains('hidden')) return;
    dom.trackActionSheet.classList.add('hidden');
    if (state.activeSheetTrigger && typeof state.activeSheetTrigger.focus === 'function') {
      state.activeSheetTrigger.focus();
    }
    state.activeSheetTrigger = null;
  }

  function createSongTableRow(track, numberLabel, opts) {
    const row = document.createElement('div');
    row.className = `ox-song-row${opts.isActive ? ' active-playing' : ''}`;
    row.setAttribute('data-track-id', track.id);

    const left = document.createElement('button');
    left.type = 'button';
    left.className = 'ox-song-row-left';
    left.setAttribute('aria-label', `Putar ${track.title || 'lagu'}`);

    const num = document.createElement('span');
    num.className = 'ox-song-num';
    num.textContent = opts.isActive && state.isPlaying ? '▶' : String(numberLabel);

    const thumb = document.createElement('img');
    thumb.className = 'ox-song-thumb';
    thumb.src = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
    thumb.alt = '';
    thumb.width = 52;
    thumb.height = 52;
    thumb.loading = 'lazy';
    thumb.addEventListener('error', () => {
      thumb.src = DEFAULT_ARTWORK_SVG;
    });

    const meta = document.createElement('span');
    meta.className = 'ox-song-meta';

    const titleEl = document.createElement('span');
    titleEl.className = 'ox-song-title';
    titleEl.textContent = track.title;

    const subEl = document.createElement('span');
    subEl.className = 'ox-song-sub';
    subEl.textContent = `${extractBandName(track)} · ${extractAlbumName(track)} · ${formatSeconds(track.duration_sec)}`;

    meta.appendChild(titleEl);
    meta.appendChild(subEl);

    left.appendChild(num);
    left.appendChild(thumb);
    left.appendChild(meta);
    left.addEventListener('click', opts.onPlay);

    const actions = document.createElement('div');
    actions.className = 'ox-song-actions';

    const btnPlay = document.createElement('button');
    btnPlay.type = 'button';
    btnPlay.className = 'ox-primary-btn ox-btn-sm';
    btnPlay.textContent = opts.isActive && state.isPlaying ? 'Diputar' : 'Putar';
    btnPlay.addEventListener('click', opts.onPlay);
    actions.appendChild(btnPlay);

    if (opts.onAddPlaylist) {
      const btnPl = document.createElement('button');
      btnPl.type = 'button';
      btnPl.className = 'ox-pill-btn ox-btn-sm';
      btnPl.textContent = '+ Playlist';
      btnPl.addEventListener('click', () => {
        opts.onAddPlaylist();
        btnPl.textContent = 'Tersimpan';
        setTimeout(() => {
          btnPl.textContent = '+ Playlist';
        }, 1500);
      });
      actions.appendChild(btnPl);
    }

    if (opts.onAddRoom) {
      const btnRoom = document.createElement('button');
      btnRoom.type = 'button';
      btnRoom.className = 'ox-pill-btn ox-btn-sm';
      btnRoom.textContent = opts.roomActionLabel || '+ Room';
      btnRoom.addEventListener('click', () => opts.onAddRoom(btnRoom));
      actions.appendChild(btnRoom);
    }

    if (opts.onAdminDelete) {
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'ox-danger-btn ox-btn-sm';
      btnDel.textContent = 'Hapus Permanen';
      btnDel.addEventListener('click', opts.onAdminDelete);
      actions.appendChild(btnDel);
    }

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'ox-row-more-btn';
    moreBtn.setAttribute('aria-label', `Opsi untuk ${track.title || 'lagu'}`);
    moreBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`;
    moreBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openTrackActionSheet(track, opts, moreBtn);
    });

    row.appendChild(left);
    row.appendChild(actions);
    row.appendChild(moreBtn);
    return row;
  }

  function createWideMediaCard(track, options) {
    const card = document.createElement('article');
    card.className = `ox-media-card${options.isActive ? ' active-playing' : ''}`;
    card.setAttribute('data-track-id', track.id || track.youtube_id || '');

    const thumbBox = document.createElement('div');
    thumbBox.className = 'ox-media-thumb-box';

    const img = document.createElement('img');
    img.src = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
    img.alt = track.title;
    img.width = 280;
    img.height = 158;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.src = DEFAULT_ARTWORK_SVG;
    });

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'ox-play-overlay-btn';
    playBtn.setAttribute('aria-label', `Putar ${track.title}`);
    playBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z"/></svg>`;

    const badge = document.createElement('span');
    badge.className = 'ox-card-badge-corner';
    badge.textContent = options.cornerBadge || formatSeconds(track.duration_sec);

    thumbBox.appendChild(img);
    thumbBox.appendChild(playBtn);
    thumbBox.appendChild(badge);

    const meta = document.createElement('div');
    meta.className = 'ox-media-meta';

    const textCol = document.createElement('div');
    textCol.className = 'ox-media-text';

    const titleEl = document.createElement('h3');
    titleEl.className = 'ox-card-title';
    titleEl.textContent = track.title;

    const subEl = document.createElement('p');
    subEl.className = 'ox-card-sub';
    subEl.textContent = options.subtitle || track.artist;

    textCol.appendChild(titleEl);
    textCol.appendChild(subEl);
    meta.appendChild(textCol);

    let secBtn = null;
    if (options.secondaryLabel && options.onSecondaryClick) {
      secBtn = document.createElement('button');
      secBtn.type = 'button';
      secBtn.className = 'ox-card-action-btn';
      secBtn.textContent = options.secondaryLabel;
      secBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        options.onSecondaryClick(secBtn);
      });
      meta.appendChild(secBtn);
    }

    playBtn.addEventListener('click', () => options.onPrimaryClick(secBtn || playBtn));

    card.appendChild(thumbBox);
    card.appendChild(meta);
    return card;
  }

  // ==========================================================================
  // 7. CUSTOM PLAYLISTS TAB (Clean POST + Admin DELETE)
  // ==========================================================================
  async function loadCustomPlaylists() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_PL);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state.customPlaylists = parsed;
        }
      }
    } catch (_) {}
    if (!Array.isArray(state.customPlaylists.Favorit)) {
      state.customPlaylists.Favorit = [];
    }

    try {
      const resp = await fetch('/api/v1/playlists');
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.playlists && typeof data.playlists === 'object') {
          const serverKeys = Object.keys(data.playlists);
          const localKeys = Object.keys(state.customPlaylists);
          const hasLocalData = localKeys.some((k) => (state.customPlaylists[k] || []).length > 0);

          if (serverKeys.length <= 1 && hasLocalData && (!data.playlists.Favorit || data.playlists.Favorit.length === 0)) {
            await migrateLocalPlaylistsToServer(state.customPlaylists);
          } else {
            state.customPlaylists = data.playlists;
            if (!Array.isArray(state.customPlaylists.Favorit)) {
              state.customPlaylists.Favorit = [];
            }
            saveCustomPlaylistsLocalCache();
          }
        }
      }
    } catch (_) {}

    if (state.currentTrack) refreshLikeButtonState(state.currentTrack);
    if (state.activeTab === 'playlist') {
      renderCustomPlaylistsTab();
    }
  }

  function saveCustomPlaylistsLocalCache() {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_PL, JSON.stringify(state.customPlaylists));
    } catch (_) {}
  }

  async function migrateLocalPlaylistsToServer(localPlaylists) {
    try {
      const resp = await fetch('/api/v1/migrate-playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localPlaylists)
      });
      if (resp.ok) {
        saveCustomPlaylistsLocalCache();
      }
    } catch (_) {}
  }

  async function addTrackToPlaylist(track, plName) {
    const targetName = plName || state.activeCustomPlaylistName || 'Favorit';
    if (!Array.isArray(state.customPlaylists[targetName])) {
      state.customPlaylists[targetName] = [];
    }
    if (!state.customPlaylists[targetName].some((t) => t.id === track.id)) {
      state.customPlaylists[targetName].push(track);
      saveCustomPlaylistsLocalCache();
      renderCustomPlaylistsTab();
      renderHomeBandsSection();
      try {
        await fetch(`/api/v1/playlists/${encodeURIComponent(targetName)}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(track)
        });
      } catch (_) {}
    }
    refreshLikeButtonState(state.currentTrack);
  }

  async function removeTrackFromPlaylist(trackId, plName) {
    const targetName = plName || state.activeCustomPlaylistName || 'Favorit';
    state.customPlaylists[targetName] = (state.customPlaylists[targetName] || []).filter(
      (t) => t.id !== trackId
    );
    saveCustomPlaylistsLocalCache();
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    try {
      await fetch(
        `/api/v1/playlists/${encodeURIComponent(targetName)}/tracks/${encodeURIComponent(trackId)}`,
        { method: 'DELETE' }
      );
    } catch (_) {}
    refreshLikeButtonState(state.currentTrack);
  }

  async function addTrackToActiveCustomPlaylist(track) {
    await addTrackToPlaylist(track, state.activeCustomPlaylistName || 'Favorit');
  }

  async function toggleFavoriteTrack(track) {
    if (!track || !track.id) return;
    const isFav = (state.customPlaylists.Favorit || []).some((t) => t.id === track.id);
    if (isFav) {
      await removeTrackFromPlaylist(track.id, 'Favorit');
      showToast(`"${track.title}" dihapus dari Favorit.`, 'info');
    } else {
      await addTrackToPlaylist(track, 'Favorit');
      showToast(`"${track.title}" disimpan ke Favorit.`, 'success');
    }
  }

  async function createNewCustomPlaylistPrompt() {
    const name = window.prompt('Masukkan nama Playlist baru:', 'Playlist Santai');
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!state.customPlaylists[clean]) {
      state.customPlaylists[clean] = [];
      saveCustomPlaylistsLocalCache();
      try {
        const resp = await fetch('/api/v1/playlists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: clean })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.playlists) {
            state.customPlaylists = data.playlists;
            saveCustomPlaylistsLocalCache();
          }
        }
      } catch (_) {}
    }
    state.activeCustomPlaylistName = clean;
    switchTab('playlist');
  }

  function updatePlaylistAdminButton() {
    if (!dom.btnDeleteActivePlaylist) return;
    if (!state.adminUnlocked) {
      dom.btnDeleteActivePlaylist.classList.add('hidden');
      return;
    }
    dom.btnDeleteActivePlaylist.classList.remove('hidden');
    dom.btnDeleteActivePlaylist.textContent =
      state.activeCustomPlaylistName === 'Favorit' ? 'Kosongkan Favorit' : 'Hapus Playlist';
  }

  async function deleteActivePlaylistAsAdmin() {
    const plName = state.activeCustomPlaylistName;
    if (!plName) return;
    const msg =
      plName === 'Favorit'
        ? 'Kosongkan seluruh lagu di playlist Favorit?'
        : `Hapus playlist "${plName}" secara permanen?`;
    if (!window.confirm(msg)) return;

    const resp = await adminFetch(`/api/v1/playlists/${encodeURIComponent(plName)}`, {
      method: 'DELETE'
    });
    if (!resp) return;
    if (!resp.ok) {
      const d = await resp.json().catch(() => ({}));
      showToast(d.error || 'Gagal menghapus playlist.', 'error');
      return;
    }

    if (plName === 'Favorit') {
      state.customPlaylists.Favorit = [];
      showToast('Playlist Favorit dikosongkan.', 'success');
    } else {
      delete state.customPlaylists[plName];
      state.activeCustomPlaylistName = 'Favorit';
      showToast(`Playlist "${plName}" dihapus.`, 'success');
    }
    saveCustomPlaylistsLocalCache();
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    refreshLikeButtonState(state.currentTrack);
  }

  function renderCustomPlaylistsTab() {
    dom.customPlaylistsBar.innerHTML = '';
    const names = Object.keys(state.customPlaylists);
    if (!names.includes(state.activeCustomPlaylistName)) {
      state.activeCustomPlaylistName = names[0] || 'Favorit';
    }

    names.forEach((name) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `ox-chip${name === state.activeCustomPlaylistName ? ' active' : ''}`;
      chip.textContent = `${name} (${(state.customPlaylists[name] || []).length})`;
      chip.addEventListener('click', () => {
        state.activeCustomPlaylistName = name;
        renderCustomPlaylistsTab();
      });
      dom.customPlaylistsBar.appendChild(chip);
    });

    updatePlaylistAdminButton();

    const tracks = (state.customPlaylists[state.activeCustomPlaylistName] || []).filter(
      (t) => t && t.id !== '__init__'
    );
    if (dom.btnPlayActivePlaylist) {
      dom.btnPlayActivePlaylist.disabled = tracks.length === 0;
    }
    dom.customPlaylistTracks.innerHTML = '';

    if (tracks.length === 0) {
      dom.customPlaylistEmpty.classList.remove('hidden');
      return;
    }
    dom.customPlaylistEmpty.classList.add('hidden');

    tracks.forEach((track, idx) => {
      const row = createSongTableRow(track, idx + 1, {
        isActive: state.loadedTrackId === track.id,
        onPlay: () => handleUserPlayTrack(track, tracks),
        roomActionLabel: 'Keluarkan',
        onAddRoom: () => removeTrackFromPlaylist(track.id, state.activeCustomPlaylistName)
      });
      dom.customPlaylistTracks.appendChild(row);
    });
  }

  // ==========================================================================
  // 8. EKSPLORASI TAB & DOWNLOAD QUEUE
  // ==========================================================================
  async function executeExploreSearch(rawQuery) {
    const clean = (rawQuery || '').trim();
    if (!clean) return;

    switchTab('eksplorasi');
    dom.exploreQueryInput.value = clean;
    dom.searchInput.value = clean;

    let effectiveQuery = clean;
    if (state.exploreSourceMode === 'official') {
      effectiveQuery = `${clean} official audio`;
    } else if (state.exploreSourceMode === 'lyrics') {
      effectiveQuery = `${clean} lirik lagu`;
    } else if (state.exploreSourceMode === 'live') {
      effectiveQuery = `${clean} live acoustic cover`;
    } else if (state.exploreSourceMode === 'fullalbum') {
      effectiveQuery = `${clean} full album`;
    }

    dom.searchEmptyState.classList.add('hidden');
    dom.searchErrorState.classList.add('hidden');
    dom.searchLoadingState.classList.remove('hidden');
    dom.searchResultsList.innerHTML = '';

    try {
      const resp = await fetch(`/api/v1/search?q=${encodeURIComponent(effectiveQuery)}`);
      const data = await resp.json();
      dom.searchLoadingState.classList.add('hidden');

      if (!resp.ok) {
        dom.searchErrorText.textContent = data.details || data.error || 'Pencarian gagal.';
        dom.searchErrorState.classList.remove('hidden');
        return;
      }

      const items = Array.isArray(data.results) ? data.results : [];
      if (items.length === 0) {
        dom.searchEmptyState.classList.remove('hidden');
        return;
      }

      items.forEach((item) => {
        const card = createWideMediaCard(item, {
          isActive: false,
          cornerBadge: item.duration_label || formatSeconds(item.duration_sec),
          subtitle: `${item.artist} · ${item.views_label || 'YouTube Music'}`,
          onPrimaryClick: (btnEl) => enqueueDownloadToRoom(item, btnEl),
          secondaryLabel: 'Unduh ke Server',
          onSecondaryClick: (btnEl) => enqueueDownloadToRoom(item, btnEl)
        });
        dom.searchResultsList.appendChild(card);
      });
    } catch (err) {
      dom.searchLoadingState.classList.add('hidden');
      dom.searchErrorText.textContent = `Gagal menghubungi server: ${err.message}`;
      dom.searchErrorState.classList.remove('hidden');
    }
  }

  async function enqueueDownloadToRoom(item, btnEl) {
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Mengunduh...';
    }

    try {
      const resp = await fetch('/api/v1/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          youtube_id: item.youtube_id || item.id,
          title: item.title,
          artist: item.artist,
          duration_sec: item.duration_sec,
          thumbnail_url: item.thumbnail_url,
          room_id: state.inRoom ? state.roomId : null,
          requested_by: state.deviceName
        })
      });

      if (resp.ok) {
        state.hasActiveDownloads = true;
        if (btnEl && btnEl.classList.contains('ox-card-action-btn')) {
          btnEl.textContent = 'Diantrekan';
        }
        if (typeof window.__senandungRefreshDownloads === 'function') {
          window.__senandungRefreshDownloads();
        }
      } else if (btnEl) {
        btnEl.disabled = false;
        if (btnEl.classList.contains('ox-card-action-btn')) {
          btnEl.textContent = 'Coba Lagi';
        }
      }
    } catch (_) {
      if (btnEl) {
        btnEl.disabled = false;
        if (btnEl.classList.contains('ox-card-action-btn')) {
          btnEl.textContent = 'Coba Lagi';
        }
      }
    }
  }

  // ==========================================================================
  // 9. WEBSOCKET LIVE ROOM HANDLER
  // ==========================================================================
  function connectWebSocket() {
    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    state.ws = ws;

    ws.addEventListener('open', () => {
      state.wsConnected = true;
      if (state.inRoom) {
        dom.wsStatusDot.classList.add('online');
        sendWsAction({
          action: 'join_room',
          room_id: state.roomId,
          device_name: state.deviceName,
          arch: state.arch,
          client_timestamp_ms: Date.now()
        });
      }
      sendRapidNtpPings();
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
    });

    ws.addEventListener('message', (ev) => {
      try {
        handleServerWsMessage(JSON.parse(ev.data));
      } catch (_) {}
    });

    ws.addEventListener('close', () => {
      state.wsConnected = false;
      dom.wsStatusDot.classList.remove('online');
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
      if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
      state.reconnectTimer = setTimeout(connectWebSocket, 3000);
    });
  }

  let ntpSamples = [];
  function sendRapidNtpPings() {
    ntpSamples = [];
    let count = 0;
    const interval = setInterval(() => {
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN || count >= 5) {
        clearInterval(interval);
        return;
      }
      sendWsAction({
        action: 'ntp_ping',
        client_timestamp_ms: Date.now()
      });
      count++;
    }, 50);
  }

  function sendWsAction(payload) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(payload));
    }
  }

  function handleServerWsMessage(msg) {
    if (msg.event === 'ntp_pong') {
      const now = Date.now();
      const rtt = now - msg.client_timestamp_ms;
      const estimatedServerNow = msg.server_timestamp_ms + Math.round(rtt / 2);
      const calculatedOffset = estimatedServerNow - now;

      ntpSamples.push(calculatedOffset);
      const sorted = ntpSamples.slice().sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      state.ntpOffsetMs = sorted.length % 2 === 1
        ? sorted[mid]
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);

      if (state.inRoom) {
        dom.ntpOffsetBadge.textContent = `NTP ${state.ntpOffsetMs >= 0 ? '+' : ''}${state.ntpOffsetMs}ms`;
      }
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
      return;
    }

    const data = msg.data || {};
    switch (msg.event) {
      case 'room_state_snapshot': {
        state.roomPlaylist = Array.isArray(data.playlist) ? data.playlist : [];
        state.roomTrackIndex = typeof data.current_track_index === 'number' ? data.current_track_index : 0;
        if (typeof data.shuffle_enabled === 'boolean') {
          state.roomShuffleEnabled = data.shuffle_enabled;
        }
        if (typeof data.repeat_mode === 'string') {
          state.roomRepeatMode = data.repeat_mode;
        }
        syncEffectivePlaybackModes();
        renderConnectedUsers(data.connected_users || []);
        renderRoomPlaylistTab();
        syncActiveRoomSummaryInList(Boolean(data.is_playing));

        // Flush any queued room track additions requested while joining
        if (state.pendingRoomAddTrackIds.length > 0) {
          const toAdd = state.pendingRoomAddTrackIds.splice(0);
          toAdd.forEach((tid) => sendWsAction({ action: 'add_track', track_id: tid }));
        }

        if (state.inRoom && state.roomPlaylist[state.roomTrackIndex]) {
          const activeTrack = state.roomPlaylist[state.roomTrackIndex];
          if (data.is_playing) {
            scheduleRoomPlay(
              activeTrack,
              data.play_timestamp || Date.now(),
              state.ntpOffsetMs,
              data.seek_position_sec || 0
            );
          } else {
            try {
              state.audioEl.pause();
            } catch (_) {}
            state.currentTrack = activeTrack;
            state.loadedTrackId = activeTrack.id;
            const streamUrl = `/api/v1/stream/${encodeURIComponent(activeTrack.id)}`;
            if (!state.audioEl.src || !state.audioEl.src.endsWith(streamUrl)) {
              state.audioEl.src = streamUrl;
            }
            const seekPos = typeof data.seek_position_sec === 'number' ? data.seek_position_sec : 0;
            const applySeek = () => {
              if (seekPos > 0 && Number.isFinite(seekPos)) {
                try {
                  state.audioEl.currentTime = seekPos;
                } catch (_) {}
              }
            };
            if (state.audioEl.readyState >= 1) {
              applySeek();
            } else {
              state.audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
            }
            updateNowPlayingBar(activeTrack, false);
          }
        }
        if (typeof window.__senandungSyncNpModal === 'function') {
          window.__senandungSyncNpModal();
        }
        break;
      }

      case 'playback_mode_updated': {
        if (typeof data.shuffle_enabled === 'boolean') {
          state.roomShuffleEnabled = data.shuffle_enabled;
        }
        if (typeof data.repeat_mode === 'string') {
          state.roomRepeatMode = data.repeat_mode;
        }
        syncEffectivePlaybackModes();
        if (typeof window.__senandungSyncNpModal === 'function') {
          window.__senandungSyncNpModal();
        }
        break;
      }

      case 'playlist_delta': {
        if (typeof data.current_track_index === 'number') {
          state.roomTrackIndex = data.current_track_index;
        }
        const delta = data.delta || {};
        if (delta.type === 'added' && delta.payload && delta.payload.track) {
          const t = delta.payload.track;
          if (!state.roomPlaylist.some((x) => x.id === t.id)) {
            state.roomPlaylist.push(t);
          }
        } else if (delta.type === 'removed' && delta.payload && delta.payload.track_id) {
          state.roomPlaylist = state.roomPlaylist.filter((x) => x.id !== delta.payload.track_id);
        } else if (delta.type === 'reordered' && delta.payload && Array.isArray(delta.payload.track_ids)) {
          const idMap = new Map(state.roomPlaylist.map((t) => [t.id, t]));
          state.roomPlaylist = delta.payload.track_ids.map((id) => idMap.get(id)).filter(Boolean);
        } else if (delta.type === 'index_changed' && delta.payload && typeof delta.payload.current_track_index === 'number') {
          state.roomTrackIndex = delta.payload.current_track_index;
        }
        renderRoomPlaylistTab();
        syncActiveRoomSummaryInList();
        if (typeof window.__senandungSyncNpModal === 'function') {
          window.__senandungSyncNpModal();
        }
        break;
      }

      case 'playlist_updated': {
        state.roomPlaylist = Array.isArray(data.playlist) ? data.playlist : [];
        state.roomTrackIndex = typeof data.current_track_index === 'number' ? data.current_track_index : 0;
        renderRoomPlaylistTab();
        syncActiveRoomSummaryInList();
        if (typeof window.__senandungSyncNpModal === 'function') {
          window.__senandungSyncNpModal();
        }
        break;
      }

      case 'playback_sync': {
        state.roomTrackIndex = typeof data.current_track_index === 'number' ? data.current_track_index : 0;
        renderRoomPlaylistTab();
        syncActiveRoomSummaryInList(Boolean(data.is_playing));
        if (!state.inRoom) break;

        const activeTrack = state.roomPlaylist[state.roomTrackIndex];
        if (!activeTrack) break;

        if (data.is_playing) {
          scheduleRoomPlay(
            activeTrack,
            data.play_timestamp || Date.now(),
            state.ntpOffsetMs,
            data.seek_position_sec || 0
          );
        } else {
          state.audioEl.pause();
          state.currentTrack = activeTrack;
          state.loadedTrackId = activeTrack.id;
          const streamUrl = `/api/v1/stream/${encodeURIComponent(activeTrack.id)}`;
          if (!state.audioEl.src || !state.audioEl.src.endsWith(streamUrl)) {
            state.audioEl.src = streamUrl;
          }
          if (typeof data.seek_position_sec === 'number') {
            try {
              state.audioEl.currentTime = data.seek_position_sec;
            } catch (_) {}
          }
          updateNowPlayingBar(activeTrack, false);
        }
        if (typeof window.__senandungSyncNpModal === 'function') {
          window.__senandungSyncNpModal();
        }
        break;
      }

      case 'users_updated': {
        renderConnectedUsers(data.connected_users || []);
        syncActiveRoomSummaryInList();
        break;
      }

      case 'download_progress': {
        handleDownloadProgressEvent(data);
        break;
      }

      case 'server_shutdown': {
        leaveLiveRoomToSolo(true);
        break;
      }

      case 'room_deleted': {
        if (state.inRoom && data.room_id === state.roomId) {
          leaveLiveRoomToSolo(false);
          showToast(`Room "${data.room_id}" dihapus oleh Admin. Anda kembali ke Mode Solo.`, 'info');
        }
        fetchRoomsList();
        break;
      }

      case 'join_denied': {
        leaveLiveRoomToSolo(true);
        showToast(data.reason || 'Room tidak ditemukan.', 'error');
        fetchRoomsList();
        break;
      }
    }
  }

  function renderConnectedUsers(users) {
    state.roomConnectedUsers = users;
    dom.listenerCountBadge.textContent = String(state.inRoom ? (users.length || 1) : 1);
    dom.connectedUsersList.innerHTML = '';

    if (!state.inRoom || !users.length) {
      const li = document.createElement('li');
      li.className = 'listener-chip';
      li.textContent = `${state.deviceName} (Mode Solo)`;
      dom.connectedUsersList.appendChild(li);
    } else {
      users.forEach((u) => {
        const li = document.createElement('li');
        li.className = 'listener-chip';
        const isSelf = u.device_name === state.deviceName;
        li.textContent = isSelf ? `${u.device_name} (Anda)` : `${u.device_name} [${u.arch}]`;
        dom.connectedUsersList.appendChild(li);
      });
    }
    if (typeof renderSettingsTab === 'function') renderSettingsTab();
  }

  function renderRoomPlaylistTab() {
    dom.roomPlaylistList.innerHTML = '';
    const count = state.roomPlaylist.length;
    dom.playlistCountLabel.textContent = `${count} lagu`;

    if (count === 0) {
      dom.playlistEmptyState.classList.remove('hidden');
      return;
    }
    dom.playlistEmptyState.classList.add('hidden');

    state.roomPlaylist.forEach((track, idx) => {
      const isCurrent = state.inRoom && idx === state.roomTrackIndex;
      const row = createSongTableRow(track, idx + 1, {
        isActive: isCurrent,
        onPlay: () => {
          if (!state.inRoom) {
            enterLiveRoom(state.roomId);
          }
          sendWsAction({
            action: 'select_track',
            track_index: idx
          });
          playTrackDirectly(track, 0);
        },
        roomActionLabel: 'Keluarkan',
        onAddRoom: () => {
          sendWsAction({
            action: 'remove_track',
            track_id: track.id
          });
        }
      });
      dom.roomPlaylistList.appendChild(row);
    });
  }

  // ==========================================================================
  // 10. TOAST NOTIFICATIONS
  // ==========================================================================
  let toastContainer = null;
  function getToastContainer() {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'ytm-toast-container';
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  function showToast(message, type = 'info', options = {}) {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `ytm-toast toast-${type}`;

    const msgSpan = document.createElement('span');
    msgSpan.className = 'ytm-toast-message';
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'ytm-toast-actions';

    if (options.retryLabel && typeof options.onRetry === 'function') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'ytm-toast-retry-btn';
      retryBtn.textContent = options.retryLabel;
      retryBtn.addEventListener('click', () => {
        removeToast(toast);
        options.onRetry();
      });
      actionsDiv.appendChild(retryBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ytm-toast-close-btn';
    closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => removeToast(toast));
    actionsDiv.appendChild(closeBtn);

    toast.appendChild(actionsDiv);
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    const duration = options.duration || 5000;
    toast._timer = setTimeout(() => removeToast(toast), duration);

    return toast;
  }

  function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    if (toast._timer) clearTimeout(toast._timer);
    toast.classList.remove('show');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 250);
  }

  function handleDownloadProgressEvent(data) {
    if (typeof window.__senandungRefreshDownloads === 'function') {
      window.__senandungRefreshDownloads();
    }
    if (data.status === 'queued') {
      state.hasActiveDownloads = true;
      showToast(`Mengantrekan "${data.title}"...`, 'info', { duration: 3000 });
    } else if (data.status === 'downloading') {
      state.hasActiveDownloads = true;
      showToast(`Mengunduh "${data.title}" ke server...`, 'info', { duration: 4000 });
    } else if (data.status === 'completed') {
      showToast(`"${data.title}" berhasil diunduh dan siap diputar!`, 'success', { duration: 5000 });
      fetchServerLibrary().then(() => {
        if (!state.inRoom && !state.isPlaying && data.track) {
          handleUserPlayTrack(data.track, state.libraryTracks);
        }
      });
    } else if (data.status === 'failed') {
      showToast(`Unduhan "${data.title}" gagal: ${data.message || 'Periksa yt-dlp'}`, 'error', {
        duration: 7000,
        retryLabel: 'Coba Lagi',
        onRetry: () => {
          if (data.youtube_id) {
            enqueueDownloadToRoom({
              id: data.youtube_id,
              youtube_id: data.youtube_id,
              title: data.title,
              artist: 'YouTube Music',
              duration_sec: 0,
              thumbnail_url: ''
            });
          }
        }
      });
    }
  }

  // ==========================================================================
  // 11. SERVER API FETCH, THEME, VIEWPORT TOGGLE & SETTINGS TAB
  // ==========================================================================
  async function fetchServerHealth() {
    try {
      const resp = await fetch('/api/v1/health');
      if (!resp.ok) return;
      const info = await resp.json();
      state.serverHealth = info;
      if (dom.serverVersionBadge) dom.serverVersionBadge.textContent = `v${info.version}`;
      if (dom.storageStatusBar) dom.storageStatusBar.textContent = info.music_storage_path;
      renderSettingsTab();
    } catch (_) {}
  }

  async function fetchServerLibrary() {
    state.libraryLoading = true;
    state.libraryError = '';
    renderHomeAllSongsSection();

    try {
      const resp = await fetch('/api/v1/tracks');
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      const tracks = Array.isArray(data.tracks) ? data.tracks : [];
      state.libraryTracks = tracks;
      state.libraryLoading = false;
      state.libraryError = '';
      if (!state.soloQueue.length && tracks.length > 0) {
        state.soloQueue = tracks.slice();
      }
      renderHomeCategories();
    } catch (err) {
      state.libraryLoading = false;
      state.libraryError = `Gagal memindai koleksi lagu: ${err.message}`;
      renderHomeAllSongsSection();
      renderSettingsTab();
    }
  }

  function applyTheme(theme) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    state.theme = normalized;
    document.documentElement.setAttribute('data-theme', normalized);
    if (dom.metaThemeColor) {
      dom.metaThemeColor.setAttribute('content', normalized === 'light' ? '#fbf7f7' : '#060606');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, normalized);
    } catch (_) {}

    const isDark = normalized === 'dark';
    if (dom.btnThemeToggle) {
      dom.btnThemeToggle.setAttribute('aria-checked', String(isDark));
    }
    if (dom.themeSwitchVisual) {
      dom.themeSwitchVisual.classList.toggle('ox-switch--on', isDark);
    }
    if (dom.settingsThemeValue) {
      dom.settingsThemeValue.textContent = isDark ? 'Mode Gelap' : 'Mode Terang';
    }
  }

  function initTheme() {
    let saved = 'dark';
    try {
      const raw = localStorage.getItem(STORAGE_KEY_THEME);
      if (raw === 'light' || raw === 'dark') saved = raw;
    } catch (_) {}
    applyTheme(saved);
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  function applyViewMode(mode) {
    const normalized = mode === 'mobile' || mode === 'desktop' ? mode : 'auto';
    state.viewMode = normalized;
    dom.body.classList.remove('mobile', 'desktop', 'force-mobile', 'force-desktop');
    if (normalized === 'mobile') {
      dom.body.classList.add('force-mobile');
    } else if (normalized === 'desktop') {
      dom.body.classList.add('force-desktop');
    }

    const labelText =
      normalized === 'mobile' ? 'Ponsel' : normalized === 'desktop' ? 'Desktop' : 'Otomatis';
    const isMobileVisual = normalized === 'mobile' || (normalized === 'auto' && window.innerWidth < 768);

    if (dom.iconViewDesktop && dom.iconViewMobile) {
      dom.iconViewDesktop.classList.toggle('hidden', isMobileVisual);
      dom.iconViewMobile.classList.toggle('hidden', !isMobileVisual);
    }
    if (dom.viewModeLabel) dom.viewModeLabel.textContent = labelText;
    if (dom.settingsViewValue) dom.settingsViewValue.textContent = labelText;
  }

  function initViewMode() {
    let savedMode = 'auto';
    try {
      const raw = localStorage.getItem(STORAGE_KEY_VIEW);
      if (raw === 'mobile' || raw === 'desktop' || raw === 'auto') {
        savedMode = raw;
      }
    } catch (_) {}
    applyViewMode(savedMode);
  }

  function syncSleepTimerUI() {
    const mins = state.sleepTimerMinutes || 0;
    if (mins === 0) {
      if (dom.btnSleepTimer) {
        dom.btnSleepTimer.classList.add('hidden');
        dom.btnSleepTimer.title = 'Sleep Timer: Mati';
      }
      if (dom.sleepTimerBadge) dom.sleepTimerBadge.classList.add('hidden');
      if (dom.settingsSleepValue) dom.settingsSleepValue.textContent = 'Mati';
    } else {
      if (dom.btnSleepTimer) {
        dom.btnSleepTimer.classList.remove('hidden');
        dom.btnSleepTimer.title = `Sleep Timer: ${mins} menit`;
      }
      if (dom.sleepTimerBadge) {
        dom.sleepTimerBadge.textContent = `${mins}m`;
        dom.sleepTimerBadge.classList.remove('hidden');
      }
      if (dom.settingsSleepValue) dom.settingsSleepValue.textContent = `${mins} menit`;
    }
  }

  function cycleSleepTimer() {
    const cycle = [0, 15, 30, 60];
    const nextIdx = (cycle.indexOf(state.sleepTimerMinutes) + 1) % cycle.length;
    state.sleepTimerMinutes = cycle[nextIdx];

    if (state.sleepTimerHandle) {
      clearTimeout(state.sleepTimerHandle);
      state.sleepTimerHandle = null;
    }

    if (state.sleepTimerMinutes > 0) {
      state.sleepTimerHandle = setTimeout(() => {
        state.audioEl.pause();
        state.sleepTimerMinutes = 0;
        syncSleepTimerUI();
        showToast('Sleep Timer selesai. Pemutaran dijeda.', 'info');
      }, state.sleepTimerMinutes * 60 * 1000);
      showToast(`Sleep Timer diatur ke ${state.sleepTimerMinutes} menit.`, 'info');
    } else {
      showToast('Sleep Timer dimatikan.', 'info');
    }
    syncSleepTimerUI();
  }

  function renderSettingsTab() {
    const avObj = RETRO_AVATARS[state.avatarIndex] || RETRO_AVATARS[0];
    if (dom.settingsAvatarPreview) dom.settingsAvatarPreview.innerHTML = avObj.svg;
    if (dom.settingsDeviceName) dom.settingsDeviceName.textContent = state.deviceName || 'Perangkat Lokal';
    if (dom.settingsDeviceSub) {
      dom.settingsDeviceSub.textContent = `Token ${state.deviceToken || '-'} · ${state.arch || 'Web'}`;
    }

    if (dom.settingsRoomStatusSub) {
      dom.settingsRoomStatusSub.textContent = state.inRoom
        ? `Live Room Aktif: ${state.roomId}`
        : 'Mode Solo (Pemutar Mandiri)';
    }
    if (dom.btnSettingsRoomAction) {
      dom.btnSettingsRoomAction.textContent = state.inRoom ? 'Keluar Room' : 'Pilih Live Room';
    }

    if (dom.settingsConnectedDevices) {
      dom.settingsConnectedDevices.innerHTML = '';
      const users = state.inRoom && Array.isArray(state.roomConnectedUsers) && state.roomConnectedUsers.length > 0
        ? state.roomConnectedUsers
        : [{ device_name: state.deviceName || 'Perangkat Ini', arch: state.arch || 'Web', isSelfSolo: true }];

      users.forEach((u) => {
        const row = document.createElement('div');
        row.className = 'ox-row ox-device-row';

        const iconWrap = document.createElement('span');
        iconWrap.className = 'ox-settings-disc';
        iconWrap.setAttribute('aria-hidden', 'true');
        const archLower = String(u.arch || '').toLowerCase();
        const isMobileArch = archLower.includes('android') || archLower.includes('ios') || archLower.includes('mobile');
        iconWrap.innerHTML = isMobileArch
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17 1.01 7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/></svg>`;

        const textWrap = document.createElement('div');
        textWrap.className = 'ox-settings-text';
        const titleEl = document.createElement('span');
        titleEl.className = 'ox-settings-label';
        const isSelf = u.isSelfSolo || u.device_name === state.deviceName;
        titleEl.textContent = isSelf ? `${u.device_name} (Perangkat Ini)` : u.device_name;
        const subEl = document.createElement('span');
        subEl.className = 'ox-settings-desc';
        subEl.textContent = state.inRoom
          ? `Tersinkronisasi di Room ${state.roomId} · ${u.arch || 'Web'}`
          : `Mode Solo · ${u.arch || 'Web'}`;

        textWrap.appendChild(titleEl);
        textWrap.appendChild(subEl);

        const badge = document.createElement('span');
        badge.className = 'ox-device-badge';
        badge.textContent = state.inRoom ? 'Room' : 'Solo';

        row.appendChild(iconWrap);
        row.appendChild(textWrap);
        row.appendChild(badge);
        dom.settingsConnectedDevices.appendChild(row);
      });
    }

    if (dom.settingsStoragePath && state.serverHealth) {
      const fbLabel = state.serverHealth.music_storage_fallback ? ' (Cadangan)' : '';
      dom.settingsStoragePath.textContent = `${state.serverHealth.music_storage_path}${fbLabel}`;
    }
    if (dom.settingsTrackCount) {
      dom.settingsTrackCount.textContent = `${state.libraryTracks.length} lagu`;
    }
    if (dom.settingsHistoryCount) {
      dom.settingsHistoryCount.textContent = `${state.playHistory.length} lagu`;
    }
    if (dom.settingsAdminValue) {
      if (!state.adminStatus.configured) {
        dom.settingsAdminValue.textContent = 'Belum Diatur';
      } else {
        dom.settingsAdminValue.textContent = state.adminUnlocked ? 'Terbuka' : 'Terkunci';
      }
    }
    if (dom.settingsSyncValue) {
      if (!state.wsConnected) {
        dom.settingsSyncValue.textContent = 'Menyambung ulang...';
      } else if (state.inRoom) {
        dom.settingsSyncValue.textContent = `Room · NTP ${state.ntpOffsetMs >= 0 ? '+' : ''}${state.ntpOffsetMs}ms`;
      } else {
        dom.settingsSyncValue.textContent = 'Terhubung (Solo)';
      }
    }
    if (state.serverHealth) {
      if (dom.settingsServerVersion) dom.settingsServerVersion.textContent = `v${state.serverHealth.version}`;
      if (dom.settingsServerArch) dom.settingsServerArch.textContent = `Host ${state.serverHealth.host} · ${state.serverHealth.arch}`;
    }
    syncSleepTimerUI();
  }

  // ==========================================================================
  // 12. UI EVENT BINDINGS
  // ==========================================================================
  function bindUiControls() {
    if (dom.btnSidebarToggle && dom.sidebar) {
      dom.btnSidebarToggle.addEventListener('click', () => {
        const w = window.innerWidth;
        if (w >= 768 && w <= 1099 && state.viewMode === 'auto') {
          const isExp = dom.sidebar.classList.toggle('expanded-tablet');
          dom.btnSidebarToggle.setAttribute('aria-expanded', String(isExp));
        } else {
          const isCol = dom.sidebar.classList.toggle('collapsed');
          dom.btnSidebarToggle.setAttribute('aria-expanded', String(!isCol));
        }
      });
    }

    dom.brandHomeLink.addEventListener('click', (ev) => {
      ev.preventDefault();
      switchTab('beranda');
    });

    if (dom.btnThemeToggle) {
      dom.btnThemeToggle.addEventListener('click', toggleTheme);
    }

    if (dom.btnViewToggle) {
      dom.btnViewToggle.addEventListener('click', () => {
        const order = ['auto', 'desktop', 'mobile'];
        const nextIdx = (order.indexOf(state.viewMode) + 1) % order.length;
        const next = order[nextIdx];
        try {
          localStorage.setItem(STORAGE_KEY_VIEW, next);
        } catch (_) {}
        applyViewMode(next);
      });
    }

    document.querySelectorAll('.ox-nav-item, .ox-tabbar-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab') || 'beranda';
        switchTab(tab);
      });
    });

    function applyHomeFilter(filter) {
      const next = filter || 'all';
      state.homeFilter = next;
      document.querySelectorAll('[data-home-filter]').forEach((c) => {
        const isActive = c.getAttribute('data-home-filter') === next;
        c.classList.toggle('active', isActive);
        c.setAttribute('aria-selected', String(isActive));
      });

      const hasAlbums = dom.homeAlbumCarousel && dom.homeAlbumCarousel.children.length > 0;
      const hasBands = dom.homeBandCarousel && dom.homeBandCarousel.children.length > 0;

      if (dom.homeSecAlbum) {
        dom.homeSecAlbum.classList.toggle('hidden', !(hasAlbums && (next === 'all' || next === 'album')));
      }
      if (dom.homeSecBand) {
        dom.homeSecBand.classList.toggle('hidden', !(hasBands && (next === 'all' || next === 'band')));
      }
      if (dom.homeSecHistory) {
        dom.homeSecHistory.classList.toggle('hidden', !(next === 'all' || next === 'history'));
      }
      if (dom.homeSecAllSongs) {
        dom.homeSecAllSongs.classList.toggle('hidden', !(next === 'all' || next === 'all-songs'));
      }
      if (next === 'all-songs' && dom.localSongFilterInput) {
        dom.localSongFilterInput.focus();
      }
    }

    document.querySelectorAll('[data-home-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        applyHomeFilter(chip.getAttribute('data-home-filter'));
      });
    });

    dom.localSongFilterInput.addEventListener('input', () => {
      state.localSearchKeyword = dom.localSongFilterInput.value;
      renderHomeAllSongsSection();
    });

    if (dom.homeMobileSearchInput && dom.homeMobileSearchForm) {
      dom.homeMobileSearchInput.addEventListener('input', () => {
        const val = dom.homeMobileSearchInput.value;
        state.localSearchKeyword = val;
        if (dom.localSongFilterInput) dom.localSongFilterInput.value = val;
        if (dom.searchInput) dom.searchInput.value = val;
        if (dom.btnHomeMobileSearchClear) {
          dom.btnHomeMobileSearchClear.classList.toggle('hidden', !val.trim());
        }
        if (val.trim() && state.homeFilter !== 'all' && state.homeFilter !== 'all-songs') {
          applyHomeFilter('all');
        }
        renderHomeAllSongsSection();
      });

      if (dom.btnHomeMobileSearchClear) {
        dom.btnHomeMobileSearchClear.addEventListener('click', () => {
          dom.homeMobileSearchInput.value = '';
          if (dom.localSongFilterInput) dom.localSongFilterInput.value = '';
          state.localSearchKeyword = '';
          dom.btnHomeMobileSearchClear.classList.add('hidden');
          renderHomeAllSongsSection();
          dom.homeMobileSearchInput.focus();
        });
      }

      dom.homeMobileSearchForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const q = dom.homeMobileSearchInput.value.trim();
        if (q) executeExploreSearch(q);
      });
    }

    dom.btnPlayAllFiltered.addEventListener('click', () => {
      const list = state.filteredLibraryTracks.length ? state.filteredLibraryTracks : state.libraryTracks;
      if (list.length > 0) {
        handleUserPlayTrack(list[0], list);
      }
    });

    dom.btnClearBandFilter.addEventListener('click', () => {
      state.selectedBandFilter = '';
      state.localSearchKeyword = '';
      dom.localSongFilterInput.value = '';
      dom.btnClearBandFilter.classList.add('hidden');
      renderHomeBandsSection();
      renderHomeAllSongsSection();
    });

    const clearHistoryAction = () => {
      state.playHistory = [];
      localStorage.removeItem(STORAGE_KEY_HISTORY);
      renderHomeHistorySection();
      renderSettingsTab();
      showToast('Riwayat pemutaran dibersihkan.', 'info');
    };
    dom.btnClearHistory.addEventListener('click', clearHistoryAction);
    if (dom.btnSettingsClearHistory) {
      dom.btnSettingsClearHistory.addEventListener('click', clearHistoryAction);
    }

    dom.btnRefreshLibrary.addEventListener('click', fetchServerLibrary);
    if (dom.btnSettingsRescan) {
      dom.btnSettingsRescan.addEventListener('click', () => {
        fetchServerLibrary().then(() => {
          showToast('Pustaka folder musik selesai dipindai ulang.', 'success');
        });
      });
    }

    const handleRetryAudio = () => {
      dom.roomErrorBanner.classList.add('hidden');
      state.audioUnlocked = true;
      const targetTrack = state.currentTrack || state.soloQueue[state.soloTrackIndex] || state.libraryTracks[0];
      if (targetTrack) {
        playTrackDirectly(targetTrack, state.audioEl.currentTime || 0);
      } else {
        fetchServerLibrary().then(() => {
          if (state.libraryTracks.length) {
            playTrackDirectly(state.libraryTracks[0], 0);
          }
        });
      }
    };
    if (dom.btnRetryWs) {
      dom.btnRetryWs.addEventListener('click', (ev) => {
        ev.stopPropagation();
        handleRetryAudio();
      });
    }
    if (dom.roomErrorBanner) {
      dom.roomErrorBanner.style.cursor = 'pointer';
      dom.roomErrorBanner.addEventListener('click', handleRetryAudio);
    }

    dom.searchInput.addEventListener('input', () => {
      dom.btnSearchClear.classList.toggle('hidden', !dom.searchInput.value.trim());
    });

    dom.btnSearchClear.addEventListener('click', () => {
      dom.searchInput.value = '';
      dom.btnSearchClear.classList.add('hidden');
      dom.searchInput.focus();
    });

    dom.searchForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      executeExploreSearch(dom.searchInput.value);
    });

    dom.exploreInlineForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      executeExploreSearch(dom.exploreQueryInput.value);
    });

    document.querySelectorAll('[data-explore-source]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('[data-explore-source]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.exploreSourceMode = chip.getAttribute('data-explore-source') || 'ytm';
        const q = dom.exploreQueryInput.value.trim() || dom.searchInput.value.trim();
        if (q) executeExploreSearch(q);
      });
    });

    dom.btnNewCustomPlaylist.addEventListener('click', createNewCustomPlaylistPrompt);
    dom.btnCreatePlaylistMain.addEventListener('click', createNewCustomPlaylistPrompt);
    if (dom.btnPlayActivePlaylist) {
      dom.btnPlayActivePlaylist.addEventListener('click', () => {
        const tracks = (state.customPlaylists[state.activeCustomPlaylistName] || []).filter(
          (t) => t && t.id !== '__init__'
        );
        if (tracks.length > 0) {
          handleUserPlayTrack(tracks[0], tracks);
        }
      });
    }
    if (dom.btnDeleteActivePlaylist) {
      dom.btnDeleteActivePlaylist.addEventListener('click', deleteActivePlaylistAsAdmin);
    }

    dom.btnLikeCurrent.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const activeTrack =
        state.currentTrack ||
        (state.inRoom ? state.roomPlaylist[state.roomTrackIndex] : state.soloQueue[state.soloTrackIndex]) ||
        state.libraryTracks[0];
      if (activeTrack) {
        toggleFavoriteTrack(activeTrack);
      }
    });

    document.querySelectorAll('.ox-arrow-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-scroll-target');
        const dir = parseInt(btn.getAttribute('data-dir') || '1', 10);
        const container = document.getElementById(targetId);
        if (container) {
          container.scrollBy({ left: dir * 520, behavior: 'smooth' });
        }
      });
    });

    dom.btnPrevTrack.addEventListener('click', () => {
      if (state.audioEl.currentTime > 4) {
        state.audioEl.currentTime = 0;
        if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: 0 });
      } else if (state.inRoom) {
        sendWsAction({ action: 'prev_track' });
      } else if (state.soloQueue.length > 0) {
        prevSoloTrack();
      }
    });

    dom.btnPlayToggle.addEventListener('click', () => {
      if (!state.loadedTrackId) {
        const first = state.soloQueue[0] || state.libraryTracks[0];
        if (first) {
          handleUserPlayTrack(first, state.libraryTracks);
        }
        return;
      }

      if (state.isPlaying) {
        state.audioEl.pause();
        if (state.inRoom) {
          sendWsAction({
            action: 'pause',
            seek_position_sec: state.audioEl.currentTime || 0
          });
        }
      } else {
        if (!state.audioEl.src && state.currentTrack) {
          playTrackDirectly(state.currentTrack, 0);
        } else {
          state.audioEl.muted = false;
          state.audioEl.play().catch(() => {});
        }
        if (state.inRoom) {
          sendWsAction({
            action: 'play',
            track_index: state.roomTrackIndex,
            seek_position_sec: state.audioEl.currentTime || 0
          });
        }
      }
    });

    dom.btnNextTrack.addEventListener('click', () => {
      if (state.inRoom) {
        sendWsAction({ action: 'next_track' });
      } else if (state.soloQueue.length > 0) {
        advanceSoloTrack(true);
      }
    });

    dom.btnShuffleToggle.addEventListener('click', () => {
      toggleShuffleMode();
    });

    dom.btnRepeatToggle.addEventListener('click', () => {
      cycleRepeatMode();
    });

    dom.btnMuteToggle.addEventListener('click', () => {
      toggleAudioMute();
    });

    dom.volumeSlider.addEventListener('input', () => {
      setAudioVolume(parseFloat(dom.volumeSlider.value));
    });

    dom.progressRail.addEventListener('click', (ev) => {
      if (!state.audioEl.duration || !Number.isFinite(state.audioEl.duration)) return;
      const rect = dom.progressRail.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
      const seekSec = ratio * state.audioEl.duration;
      state.audioEl.currentTime = seekSec;
      if (state.inRoom) {
        sendWsAction({ action: 'seek', seek_position_sec: seekSec });
      }
    });

    if (dom.btnSleepTimer) dom.btnSleepTimer.addEventListener('click', cycleSleepTimer);
    if (dom.btnSettingsSleepTimer) dom.btnSettingsSleepTimer.addEventListener('click', cycleSleepTimer);

    // Room Modal & Tab Controls
    const openRoomModal = () => {
      fetchRoomsList();
      dom.roomModalBackdrop.classList.remove('hidden');
    };
    const closeRoomModal = () => {
      dom.roomModalBackdrop.classList.add('hidden');
    };

    dom.btnCastRoom.addEventListener('click', openRoomModal);
    dom.btnRoomTabJoin.addEventListener('click', openRoomModal);
    if (dom.btnSettingsRoomAction) {
      dom.btnSettingsRoomAction.addEventListener('click', () => {
        if (state.inRoom) {
          leaveLiveRoomToSolo(false);
        } else {
          openRoomModal();
        }
      });
    }
    if (dom.btnNpCast) {
      dom.btnNpCast.addEventListener('click', () => {
        if (typeof window.__senandungCloseNpModal === 'function') {
          window.__senandungCloseNpModal();
        }
        openRoomModal();
      });
    }
    dom.btnCloseRoomModal.addEventListener('click', closeRoomModal);
    dom.roomModalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === dom.roomModalBackdrop) closeRoomModal();
    });
    if (dom.btnModalGotoRoomTab) {
      dom.btnModalGotoRoomTab.addEventListener('click', () => {
        closeRoomModal();
        switchTab('room');
      });
    }
    if (dom.btnRefreshRooms) {
      dom.btnRefreshRooms.addEventListener('click', fetchRoomsList);
    }

    dom.btnTopbarLeaveRoom.addEventListener('click', () => leaveLiveRoomToSolo(false));
    dom.btnRoomTabLeave.addEventListener('click', () => leaveLiveRoomToSolo(false));
    dom.btnModalLeaveRoom.addEventListener('click', () => {
      leaveLiveRoomToSolo(false);
      closeRoomModal();
    });

    if (dom.roomCreateForm) {
      dom.roomCreateForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const name = dom.roomCreateInput.value.trim();
        if (!name) return;
        const resp = await adminFetch('/api/v1/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room_id: name })
        });
        if (!resp) return;
        if (resp.ok) {
          dom.roomCreateInput.value = '';
          showToast(`Live Room "${name}" berhasil dibuat.`, 'success');
          fetchRoomsList();
        } else {
          const d = await resp.json().catch(() => ({}));
          showToast(d.error || 'Gagal membuat room.', 'error');
        }
      });
    }

    // Admin Modal Controls
    if (dom.btnAdminModal) {
      dom.btnAdminModal.addEventListener('click', () => openAdminModal());
    }
    if (dom.btnCloseAdminModal) {
      dom.btnCloseAdminModal.addEventListener('click', closeAdminModal);
    }
    if (dom.adminModalBackdrop) {
      dom.adminModalBackdrop.addEventListener('click', (ev) => {
        if (ev.target === dom.adminModalBackdrop) closeAdminModal();
      });
    }

    if (dom.adminSetupForm) {
      dom.adminSetupForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAdminFeedback('');
        const pin = dom.adminSetupPin.value.trim();
        const confirm = dom.adminSetupConfirm.value.trim();
        const questionId = dom.adminSetupQuestion.value;
        const answer = dom.adminSetupAnswer.value.trim();

        if (pin !== confirm) {
          showAdminFeedback('Konfirmasi Admin PIN tidak cocok.', false);
          return;
        }
        try {
          const resp = await fetch('/api/v1/admin/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin, question_id: questionId, answer })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            showAdminFeedback(data.error || 'Gagal menyimpan setup Admin.', false);
            return;
          }
          dom.adminSetupForm.reset();
          await fetchAdminStatus();
          setAdminSessionUnlocked(pin);
          switchAdminModalView('panel');
          showAdminFeedback('Admin PIN & pertanyaan keamanan berhasil disimpan.', true);
          showToast('Mode Admin aktif.', 'success');
        } catch (err) {
          showAdminFeedback(`Kesalahan jaringan: ${err.message}`, false);
        }
      });
    }

    if (dom.adminUnlockForm) {
      dom.adminUnlockForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAdminFeedback('');
        const pin = dom.adminUnlockPin.value.trim();
        if (!pin) return;
        try {
          const resp = await fetch('/api/v1/admin/verify', {
            method: 'POST',
            headers: { 'X-Admin-Pin': pin }
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            showAdminFeedback(data.error || 'Admin PIN salah.', false);
            return;
          }
          dom.adminUnlockForm.reset();
          state.adminStatus.configured = true;
          state.adminStatus.has_recovery = Boolean(data.has_recovery);
          setAdminSessionUnlocked(pin);
          switchAdminModalView('panel');
          showAdminFeedback('Mode Admin berhasil dibuka.', true);
        } catch (err) {
          showAdminFeedback(`Kesalahan jaringan: ${err.message}`, false);
        }
      });
    }

    if (dom.btnAdminForgot) {
      dom.btnAdminForgot.addEventListener('click', async () => {
        showAdminFeedback('');
        await fetchAdminStatus();
        switchAdminModalView('forgot');
      });
    }

    if (dom.btnAdminForgotBack) {
      dom.btnAdminForgotBack.addEventListener('click', () => {
        showAdminFeedback('');
        switchAdminModalView('unlock');
      });
    }

    if (dom.adminForgotForm) {
      dom.adminForgotForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAdminFeedback('');
        const answer = dom.adminForgotAnswer.value.trim();
        const newPin = dom.adminForgotNewPin.value.trim();
        const confirmPin = dom.adminForgotConfirmPin.value.trim();
        if (newPin !== confirmPin) {
          showAdminFeedback('Konfirmasi Admin PIN baru tidak cocok.', false);
          return;
        }
        try {
          const resp = await fetch('/api/v1/admin/reset-pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answer, new_pin: newPin })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            showAdminFeedback(data.error || 'Gagal mereset Admin PIN.', false);
            return;
          }
          dom.adminForgotForm.reset();
          setAdminSessionUnlocked(newPin);
          switchAdminModalView('panel');
          showAdminFeedback('Admin PIN berhasil direset dan Mode Admin aktif.', true);
          showToast('Admin PIN berhasil direset.', 'success');
        } catch (err) {
          showAdminFeedback(`Kesalahan jaringan: ${err.message}`, false);
        }
      });
    }

    if (dom.adminRecoverySetupForm) {
      dom.adminRecoverySetupForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAdminFeedback('');
        const questionId = dom.adminRecoveryQuestion.value;
        const answer = dom.adminRecoveryAnswer.value.trim();
        const resp = await adminFetch('/api/v1/admin/recovery-setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question_id: questionId, answer })
        });
        if (!resp) return;
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          showAdminFeedback(data.error || 'Gagal menyimpan pertanyaan keamanan.', false);
          return;
        }
        dom.adminRecoverySetupForm.reset();
        await fetchAdminStatus();
        switchAdminModalView('panel');
        showAdminFeedback('Pertanyaan keamanan berhasil disimpan.', true);
      });
    }

    if (dom.adminChangePinForm) {
      dom.adminChangePinForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAdminFeedback('');
        const newPin = dom.adminChangeNewPin.value.trim();
        const confirmPin = dom.adminChangeConfirmPin.value.trim();
        if (newPin !== confirmPin) {
          showAdminFeedback('Konfirmasi Admin PIN baru tidak cocok.', false);
          return;
        }
        const resp = await adminFetch('/api/v1/admin/change-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ new_pin: newPin })
        });
        if (!resp) return;
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          showAdminFeedback(data.error || 'Gagal mengubah Admin PIN.', false);
          return;
        }
        dom.adminChangePinForm.reset();
        setAdminSessionUnlocked(newPin);
        showAdminFeedback('Admin PIN berhasil diperbarui.', true);
      });
    }

    if (dom.btnAdminLock) {
      dom.btnAdminLock.addEventListener('click', () => {
        lockAdminSession();
        closeAdminModal();
        showToast('Mode Admin dikunci.', 'info');
      });
    }

    if (dom.btnSettingsAdmin) {
      dom.btnSettingsAdmin.addEventListener('click', () => openAdminModal());
    }

    // Device Avatar & Name Modal
    const openDeviceModal = () => {
      dom.deviceNameInput.value = state.deviceName;
      renderSelectableAvatarGrid();
      dom.deviceModalBackdrop.classList.remove('hidden');
      dom.deviceNameInput.focus();
    };
    const closeDeviceModal = () => {
      dom.deviceModalBackdrop.classList.add('hidden');
      dom.btnDeviceProfile.focus();
    };

    dom.btnDeviceProfile.addEventListener('click', openDeviceModal);
    if (dom.btnSettingsEditProfile) {
      dom.btnSettingsEditProfile.addEventListener('click', openDeviceModal);
    }
    dom.btnCloseModal.addEventListener('click', closeDeviceModal);
    dom.deviceModalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === dom.deviceModalBackdrop) closeDeviceModal();
    });

    if (dom.btnCloseTrackSheet) {
      dom.btnCloseTrackSheet.addEventListener('click', closeTrackActionSheet);
    }
    if (dom.trackActionSheet) {
      dom.trackActionSheet.addEventListener('click', (ev) => {
        if (ev.target === dom.trackActionSheet) closeTrackActionSheet();
      });
    }

    let renameDebounce = null;
    dom.deviceNameInput.addEventListener('input', () => {
      const val = dom.deviceNameInput.value.trim();
      if (!val) return;
      saveDeviceProfileByToken(val, state.avatarIndex);
      dom.deviceAutosaveStatus.textContent = `Nama "${val}" tersimpan otomatis di token ${state.deviceToken}`;
      if (renameDebounce) clearTimeout(renameDebounce);
      renameDebounce = setTimeout(() => {
        if (state.inRoom) {
          sendWsAction({ action: 'rename_device', device_name: val });
        }
      }, 300);
    });

    dom.btnResetDeviceName.addEventListener('click', () => {
      const autoName = generateAutoDeviceName();
      dom.deviceNameInput.value = autoName;
      saveDeviceProfileByToken(autoName, state.avatarIndex);
      if (state.inRoom) {
        sendWsAction({ action: 'rename_device', device_name: autoName });
      }
    });

    dom.deviceNameForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const val = dom.deviceNameInput.value.trim();
      if (val) {
        saveDeviceProfileByToken(val, state.avatarIndex);
        if (state.inRoom) {
          sendWsAction({ action: 'rename_device', device_name: val });
        }
      }
      closeDeviceModal();
    });

    window.addEventListener('resize', () => {
      if (state.viewMode === 'auto') applyViewMode('auto');
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (dom.trackActionSheet && !dom.trackActionSheet.classList.contains('hidden')) {
          closeTrackActionSheet();
        }
        if (!dom.deviceModalBackdrop.classList.contains('hidden')) closeDeviceModal();
        if (!dom.roomModalBackdrop.classList.contains('hidden')) closeRoomModal();
        if (dom.adminModalBackdrop && !dom.adminModalBackdrop.classList.contains('hidden')) {
          closeAdminModal();
        }
        if (dom.npModal && !dom.npModal.classList.contains('hidden')) {
          if (typeof window.__senandungCloseNpModal === 'function') {
            window.__senandungCloseNpModal();
          } else {
            dom.npModal.classList.add('hidden');
            document.body.style.overflow = '';
          }
        }
        if (dom.roomAddMusicModal && !dom.roomAddMusicModal.classList.contains('hidden')) {
          dom.roomAddMusicModal.classList.add('hidden');
        }
      }
    });
  }

  function formatSeconds(sec) {
    const total = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  // ==========================================================================
  // 13. DRIFT CORRECTION, DOWNLOAD QUEUE POPOVER & NOW PLAYING MODAL
  // ==========================================================================
  function initBetaEnhancements() {
    setInterval(() => {
      if (!state.inRoom || !state.audioEl || state.audioEl.paused || !state.roomSyncAnchor) return;
      const anchor = state.roomSyncAnchor;
      if (state.loadedTrackId !== anchor.trackId) return;
      const serverNow = Date.now() + (state.ntpOffsetMs || 0);
      let expectedSec = anchor.seekPositionSec + Math.max(0, (serverNow - anchor.playTimestamp) / 1000);
      if (Number.isFinite(state.audioEl.duration) && state.audioEl.duration > 0.5) {
        expectedSec = Math.min(expectedSec, state.audioEl.duration - 0.3);
      }
      const actualSec = state.audioEl.currentTime || 0;
      if (Number.isFinite(expectedSec) && Math.abs(actualSec - expectedSec) > 0.4) {
        try {
          state.audioEl.currentTime = expectedSec;
        } catch (_) {}
      }
    }, 2000);

    const dlBtn = document.getElementById('btn-explore-dl-queue');
    const dlPanel = document.getElementById('explore-dl-queue-panel');
    const dlBadge = document.getElementById('explore-dl-badge');
    const dlSummary = document.getElementById('explore-dl-summary');
    const dlList = document.getElementById('explore-dl-list');

    async function refreshDownloadQueueUI() {
      if (!dlList || !dlSummary || !dlBadge || !dlBtn) return;
      try {
        const res = await fetch('/api/v1/downloads');
        if (!res.ok) return;
        const jobs = await res.json();
        const list = Array.isArray(jobs) ? jobs : (jobs.jobs || []);
        const active = list.filter((j) => j.status === 'downloading' || j.status === 'queued' || j.status === 'pending');
        state.hasActiveDownloads = active.length > 0;

        if (active.length > 0) {
          dlBadge.textContent = String(active.length);
          dlBadge.classList.remove('hidden');
          dlBtn.classList.add('has-active');
          dlSummary.textContent = `${active.length} lagu sedang diproses`;
        } else {
          dlBadge.classList.add('hidden');
          dlBtn.classList.remove('has-active');
          dlSummary.textContent = list.length > 0 ? 'Semua unduhan selesai' : 'Tidak ada unduhan aktif';
        }
        dlList.innerHTML = '';
        if (list.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'ox-muted-sm';
          empty.textContent = 'Belum ada antrian unduhan.';
          dlList.appendChild(empty);
        } else {
          list.slice(0, 8).forEach((job) => {
            const item = document.createElement('div');
            item.className = 'ox-dl-item';
            const title = document.createElement('div');
            title.className = 'ox-dl-item-title';
            title.textContent = job.title || job.youtube_id || 'Unduhan YouTube';
            const st = document.createElement('div');
            st.className = 'ox-dl-item-status';
            const labelSpan = document.createElement('span');
            labelSpan.textContent = job.status || 'queued';
            const idSpan = document.createElement('span');
            idSpan.textContent = job.room_id ? `Room ${job.room_id}` : 'Mode Solo';
            st.appendChild(labelSpan);
            st.appendChild(idSpan);
            item.appendChild(title);
            item.appendChild(st);
            dlList.appendChild(item);
          });
        }
      } catch (_) {}
    }

    window.__senandungRefreshDownloads = refreshDownloadQueueUI;

    if (dlBtn && dlPanel) {
      dlBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = dlPanel.classList.toggle('hidden');
        state.downloadPanelOpen = !isHidden;
        dlBtn.setAttribute('aria-expanded', String(!isHidden));
        if (!isHidden) refreshDownloadQueueUI();
      });
      document.addEventListener('click', (e) => {
        if (!dlPanel.contains(e.target) && !dlBtn.contains(e.target)) {
          dlPanel.classList.add('hidden');
          state.downloadPanelOpen = false;
          dlBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    setInterval(() => {
      if (state.activeTab === 'eksplorasi' && (state.downloadPanelOpen || state.hasActiveDownloads)) {
        refreshDownloadQueueUI();
      }
    }, 4000);
    refreshDownloadQueueUI();

    // Full-Screen Cinematic Now Playing Focus Stage
    const playerTrigger = dom.playerNowTrigger;
    const btnOpenFocus = dom.btnOpenFocusView;
    const playerInnerBar = dom.playerBar ? dom.playerBar.querySelector('.ox-player-inner') : null;
    const npModal = dom.npModal;
    const btnCloseNp = document.getElementById('btn-close-np-modal');
    const npArt = document.getElementById('np-modal-art');
    const npTitle = document.getElementById('np-modal-title');
    const npArtist = document.getElementById('np-modal-artist');
    const npMode = document.getElementById('np-modal-mode');
    const npModeStatus = document.getElementById('np-mode-status-text');
    const npSeek = document.getElementById('np-modal-seek');
    const npCur = document.getElementById('np-modal-time-cur');
    const npDur = document.getElementById('np-modal-time-dur');
    const npPlayBtn = document.getElementById('btn-np-play');
    const npIconPlay = document.getElementById('np-icon-play');
    const npIconPause = document.getElementById('np-icon-pause');
    const npPrev = document.getElementById('btn-np-prev');
    const npNext = document.getElementById('btn-np-next');
    const npShuffle = document.getElementById('btn-np-shuffle');
    const npRepeat = document.getElementById('btn-np-repeat');
    const npLikeBtn = dom.btnNpLike || document.getElementById('btn-np-like');
    const npMuteBtn = dom.btnNpMute || document.getElementById('btn-np-mute');
    const npVolSlider = dom.npVolumeSlider || document.getElementById('np-volume-slider');
    const npTabQueue = document.getElementById('btn-np-tab-queue');
    const npLyricsToggle = document.getElementById('btn-np-lyrics-toggle');
    const npPanelQueue = document.getElementById('np-panel-queue');
    const npQueueList = document.getElementById('np-queue-list');
    const npQueueCount = document.getElementById('np-queue-count');
    const npDetailsPanel = document.getElementById('np-modal-details-panel');
    const npMeta = document.getElementById('np-modal-meta');
    const npLyrics = document.getElementById('np-modal-lyrics');

    function isYoutubeArtwork(track, artSrc) {
      if (!artSrc || artSrc.startsWith('data:image/svg+xml')) return false;
      if (artSrc.includes('/api/v1/thumbnail/') || artSrc.includes('ytimg.com')) return true;
      return Boolean(track && track.youtube_id && !String(track.youtube_id).startsWith('local_'));
    }

    function switchNpSideTab(tab) {
      const showDetails = tab === 'details';
      if (npTabQueue) {
        npTabQueue.classList.toggle('active', !showDetails);
        npTabQueue.setAttribute('aria-selected', String(!showDetails));
      }
      if (npLyricsToggle) {
        npLyricsToggle.classList.toggle('active', showDetails);
        npLyricsToggle.setAttribute('aria-selected', String(showDetails));
      }
      if (npPanelQueue) npPanelQueue.classList.toggle('hidden', showDetails);
      if (npDetailsPanel) npDetailsPanel.classList.toggle('hidden', !showDetails);
    }

    function renderNpQueueList(activeTrack) {
      if (!npQueueList) return;
      const queue = state.inRoom
        ? state.roomPlaylist
        : (state.soloQueue && state.soloQueue.length ? state.soloQueue : state.libraryTracks);
      const activeIdx = state.inRoom ? state.roomTrackIndex : state.soloTrackIndex;

      if (npQueueCount) npQueueCount.textContent = String(queue.length);
      npQueueList.innerHTML = '';

      if (!queue.length) {
        const empty = document.createElement('div');
        empty.className = 'ox-muted-sm';
        empty.textContent = state.inRoom
          ? 'Antrean Live Room masih kosong. Tambahkan lagu dari Beranda atau Eksplorasi.'
          : 'Belum ada lagu di antrean Solo.';
        npQueueList.appendChild(empty);
        return;
      }

      queue.forEach((item, idx) => {
        const isCurrent =
          (activeTrack && item.id === activeTrack.id && idx === activeIdx) ||
          idx === activeIdx;
        const rowBtn = document.createElement('button');
        rowBtn.type = 'button';
        rowBtn.className = `ytm-np-queue-item${isCurrent ? ' active' : ''}`;

        const idxEl = document.createElement('span');
        idxEl.className = 'ytm-np-queue-idx';
        idxEl.textContent = String(idx + 1);

        const thumb = document.createElement('img');
        thumb.className = 'ytm-np-queue-thumb';
        thumb.width = 40;
        thumb.height = 40;
        thumb.alt = '';
        thumb.src = item.thumbnail_url || DEFAULT_ARTWORK_SVG;
        thumb.onerror = () => {
          thumb.src = DEFAULT_ARTWORK_SVG;
        };

        const meta = document.createElement('div');
        meta.className = 'ytm-np-queue-meta';
        const titleEl = document.createElement('div');
        titleEl.className = 'ytm-np-queue-title';
        titleEl.textContent = item.title || 'Tanpa Judul';
        const subEl = document.createElement('div');
        subEl.className = 'ytm-np-queue-sub';
        const durText = item.duration_sec > 0 ? ` • ${formatSeconds(item.duration_sec)}` : '';
        subEl.textContent = `${item.artist || 'Koleksi Lokal'}${durText}`;
        meta.appendChild(titleEl);
        meta.appendChild(subEl);

        rowBtn.appendChild(idxEl);
        rowBtn.appendChild(thumb);
        rowBtn.appendChild(meta);

        if (isCurrent) {
          const badge = document.createElement('span');
          badge.className = 'ytm-np-queue-badge';
          badge.textContent = state.audioEl && !state.audioEl.paused ? 'Diputar' : 'Aktif';
          rowBtn.appendChild(badge);
        }

        rowBtn.addEventListener('click', () => {
          if (state.inRoom) {
            sendWsAction({ action: 'select_track', track_index: idx });
            playTrackDirectly(item, 0);
          } else {
            state.soloQueue = queue.slice();
            playSoloTrackAtIndex(idx);
          }
        });

        npQueueList.appendChild(rowBtn);
      });
    }

    function syncNpModal() {
      if (!npModal || npModal.classList.contains('hidden')) return;
      const track =
        state.currentTrack ||
        (state.inRoom ? state.roomPlaylist[state.roomTrackIndex] : state.soloQueue[state.soloTrackIndex]) ||
        state.libraryTracks.find((t) => t.id === state.loadedTrackId);
      const isPlaying = state.audioEl && !state.audioEl.paused;
      const effectiveDur = getEffectiveTrackDurationSec(track);

      if (track) {
        if (npTitle) npTitle.textContent = track.title || 'Tanpa Judul';
        if (npArtist) npArtist.textContent = track.artist || 'Artis Tidak Diketahui';
        if (npArt) {
          const artSrc = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
          if (npArt.getAttribute('src') !== artSrc) {
            npArt.src = artSrc;
          }
          npArt.onerror = () => {
            npArt.src = DEFAULT_ARTWORK_SVG;
            npArt.classList.remove('is-yt-art');
          };
          npArt.classList.toggle('is-yt-art', isYoutubeArtwork(track, artSrc));
          npArt.classList.toggle('playing', isPlaying);
        }
        if (npMeta) {
          npMeta.innerHTML = '';
          const entries = [
            ['Durasi', effectiveDur > 0 ? formatSeconds(effectiveDur) : '--:--'],
            ['Mode', state.inRoom ? `Room ${state.roomId}` : 'Mode Solo'],
            ['Sumber', track.youtube_id && !String(track.youtube_id).startsWith('local_') ? 'YouTube / Lokal' : 'Koleksi Lokal'],
            ['Status', isPlaying ? 'Memutar' : 'Jeda']
          ];
          entries.forEach(([k, v]) => {
            const div = document.createElement('div');
            const b = document.createElement('strong');
            b.textContent = `${k}: `;
            div.appendChild(b);
            div.appendChild(document.createTextNode(v));
            npMeta.appendChild(div);
          });
        }
        if (npLyrics) {
          npLyrics.textContent =
            `Lirik untuk "${track.title || 'Lagu ini'}" (${track.artist || 'Artis Tidak Diketahui'}) belum tersedia secara offline di server.\n` +
            `Gunakan tab Eksplorasi > Lirik & Karaoke untuk mencari versi lirik lagu ini.`;
        }
      } else {
        if (npTitle) npTitle.textContent = 'Pilih lagu di Beranda';
        if (npArtist) npArtist.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo Aktif';
        if (npArt) {
          npArt.src = DEFAULT_ARTWORK_SVG;
          npArt.classList.remove('is-yt-art', 'playing');
        }
        if (npMeta) npMeta.innerHTML = '';
        if (npLyrics) npLyrics.textContent = 'Pilih lagu untuk melihat detail dan lirik.';
      }

      if (npMode) npMode.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo';
      if (npModeStatus) npModeStatus.textContent = getPlaybackModeLabel();
      if (npIconPlay && npIconPause) {
        npIconPlay.classList.toggle('hidden', isPlaying);
        npIconPause.classList.toggle('hidden', !isPlaying);
      }

      const cur = state.audioEl ? state.audioEl.currentTime || 0 : 0;
      if (npCur) npCur.textContent = formatSeconds(cur);
      if (npDur) npDur.textContent = formatSeconds(effectiveDur);
      if (npSeek) {
        npSeek.value = effectiveDur > 0 ? String(Math.min(100, Math.round((cur / effectiveDur) * 100))) : '0';
      }

      if (npMuteBtn) npMuteBtn.classList.toggle('active-mode', Boolean(state.audioEl && state.audioEl.muted));
      if (npVolSlider && state.audioEl) npVolSlider.value = String(state.audioEl.volume);
      refreshLikeButtonState(track || null);
      updatePlaybackModeButtonsUI();
      renderNpQueueList(track || null);
    }

    function openFocusModal() {
      if (!npModal) return;
      npModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      syncNpModal();
      if (btnCloseNp) btnCloseNp.focus();
    }

    function closeFocusModal() {
      if (!npModal || npModal.classList.contains('hidden')) return;
      npModal.classList.add('hidden');
      document.body.style.overflow = '';
      if (btnOpenFocus) {
        btnOpenFocus.focus();
      } else if (playerTrigger) {
        playerTrigger.focus();
      }
    }

    window.__senandungSyncNpModal = syncNpModal;
    window.__senandungCloseNpModal = closeFocusModal;

    if (playerTrigger && npModal) {
      playerTrigger.addEventListener('click', openFocusModal);
      playerTrigger.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openFocusModal();
        }
      });
    }
    if (btnOpenFocus && npModal) {
      btnOpenFocus.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openFocusModal();
      });
    }
    if (playerInnerBar && npModal) {
      playerInnerBar.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('button, input, [role="slider"], #player-now-trigger')) {
          return;
        }
        openFocusModal();
      });
    }
    if (btnCloseNp && npModal) {
      btnCloseNp.addEventListener('click', closeFocusModal);
      npModal.addEventListener('click', (e) => {
        if (e.target === npModal) closeFocusModal();
      });
    }
    if (npPlayBtn && dom.btnPlayToggle) {
      npPlayBtn.addEventListener('click', () => {
        dom.btnPlayToggle.click();
        setTimeout(syncNpModal, 80);
      });
    }
    if (npPrev && dom.btnPrevTrack) {
      npPrev.addEventListener('click', () => {
        dom.btnPrevTrack.click();
        setTimeout(syncNpModal, 120);
      });
    }
    if (npNext && dom.btnNextTrack) {
      npNext.addEventListener('click', () => {
        dom.btnNextTrack.click();
        setTimeout(syncNpModal, 120);
      });
    }
    if (npShuffle) {
      npShuffle.addEventListener('click', () => {
        toggleShuffleMode();
        syncNpModal();
      });
    }
    if (npRepeat) {
      npRepeat.addEventListener('click', () => {
        cycleRepeatMode();
        syncNpModal();
      });
    }
    if (npLikeBtn) {
      npLikeBtn.addEventListener('click', () => {
        const activeTrack =
          state.currentTrack ||
          (state.inRoom ? state.roomPlaylist[state.roomTrackIndex] : state.soloQueue[state.soloTrackIndex]) ||
          state.libraryTracks[0];
        if (activeTrack) toggleFavoriteTrack(activeTrack);
      });
    }
    if (npMuteBtn) {
      npMuteBtn.addEventListener('click', () => {
        toggleAudioMute();
        syncNpModal();
      });
    }
    if (npVolSlider) {
      npVolSlider.addEventListener('input', () => {
        setAudioVolume(parseFloat(npVolSlider.value));
      });
    }
    if (npSeek) {
      npSeek.addEventListener('input', () => {
        if (state.audioEl && Number.isFinite(state.audioEl.duration) && state.audioEl.duration > 0) {
          const target = (Number(npSeek.value) / 100) * state.audioEl.duration;
          state.audioEl.currentTime = target;
          if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: target });
        }
      });
    }
    if (npTabQueue) {
      npTabQueue.addEventListener('click', () => switchNpSideTab('queue'));
    }
    if (npLyricsToggle) {
      npLyricsToggle.addEventListener('click', () => {
        const alreadyDetails = npLyricsToggle.classList.contains('active');
        switchNpSideTab(alreadyDetails ? 'queue' : 'details');
      });
    }
    if (state.audioEl) {
      state.audioEl.addEventListener('timeupdate', syncNpModal);
      state.audioEl.addEventListener('play', syncNpModal);
      state.audioEl.addEventListener('pause', syncNpModal);
      state.audioEl.addEventListener('loadedmetadata', syncNpModal);
    }
  }

  function initRoomAddMusicModal() {
    const btnOpen = document.getElementById('btn-room-add-music');
    const modal = dom.roomAddMusicModal;
    const btnClose = document.getElementById('btn-close-room-add-music');
    const searchInput = document.getElementById('room-add-music-search');
    const listEl = document.getElementById('room-add-music-list');
    if (!btnOpen || !modal || !listEl) return;

    const renderList = (query = '') => {
      const q = query.trim().toLowerCase();
      const tracks = (state.libraryTracks || []).filter((t) => {
        if (!q) return true;
        return (t.title || '').toLowerCase().includes(q) || (t.artist || '').toLowerCase().includes(q);
      });
      listEl.innerHTML = '';
      if (tracks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ox-muted-sm';
        empty.textContent = 'Tidak ada lagu yang cocok.';
        listEl.appendChild(empty);
        return;
      }
      tracks.slice(0, 50).forEach((track) => {
        const row = document.createElement('div');
        row.className = 'ox-room-add-row';

        const info = document.createElement('div');
        info.className = 'ox-room-add-info';

        const title = document.createElement('div');
        title.className = 'ox-room-add-name';
        title.textContent = track.title || track.id;

        const artist = document.createElement('div');
        artist.className = 'ox-muted-sm';
        artist.textContent = track.artist || 'Koleksi Lokal';

        info.appendChild(title);
        info.appendChild(artist);

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'ox-pill-btn ox-btn-sm';
        addBtn.textContent = '+ Room';
        addBtn.addEventListener('click', () => {
          addTrackToCurrentRoom(track, addBtn);
        });

        row.appendChild(info);
        row.appendChild(addBtn);
        listEl.appendChild(row);
      });
    };

    btnOpen.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      renderList('');
      modal.classList.remove('hidden');
      if (searchInput) searchInput.focus();
    });
    if (btnClose) btnClose.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
    if (searchInput) {
      searchInput.addEventListener('input', () => renderList(searchInput.value));
    }
  }

  function init() {
    cleanupLegacyServiceWorkers();
    initTheme();
    initDeviceProfileAndAvatar();
    initViewMode();
    loadSoloPlaybackModes();
    loadHistoryFromStorage();
    loadCustomPlaylists();
    updateRoomModeUI();
    bindAutoExitRoomLifecycle();
    bindAudioEvents();
    bindUiControls();
    initBetaEnhancements();
    initRoomAddMusicModal();
    renderSettingsTab();
    fetchServerHealth();
    fetchServerLibrary();
    fetchRoomsList();
    fetchAdminStatus().then(() => restoreAdminSession());
    connectWebSocket();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
