// Senandung v3.5.3 Native Linux Edition:
// Synced Lyrics 60fps + Split Focus Drawer + Concert Poster Refresh + Smart Categorization + 7-Step Anti-Overlap Tour
(() => {
  'use strict';

  const STORAGE_KEY_TOKEN = 'senandung_device_token';
  const STORAGE_KEY_DEVICE = 'senandung_device_name';
  const STORAGE_KEY_AVATAR = 'senandung_avatar_index';
  const STORAGE_KEY_VIEW = 'senandung_view_mode';
  const STORAGE_KEY_THEME = 'senandung_theme';
  const STORAGE_KEY_SOLO_STATE = 'senandung_solo_state_v3';
  const SESSION_KEY_ADMIN_PIN = 'senandung_admin_pin_session';
  const STORAGE_KEY_PLAYBACK_MODES = 'senandung_playback_modes_v3';
  const STORAGE_KEY_LYRICS_PREFS = 'senandung_lyrics_prefs_v2';
  const STORAGE_KEY_LYRICS_PREFS_OLD = 'senandung_lyrics_prefs_v1';
  const STORAGE_KEY_LYRICS_TRACK_OFFSETS = 'senandung_lyrics_track_offsets_v1';
  const STORAGE_KEY_LAST_VERSION = 'senandung_last_seen_version';
  const STORAGE_KEY_ACTIVE_ROOM = 'senandung_active_room_v1';
  const STORAGE_KEY_SESSION_TOKEN = 'senandung_session_token_v1';
  const STORAGE_KEY_GUEST_PL = 'senandung_guest_playlists_v1';
  const STORAGE_KEY_GUEST_HISTORY = 'senandung_guest_history_v1';

  const LYRICS_PROVIDERS = [
    { id: 'local', label: 'Lokal (.lrc)', desc: 'File .lrc valid atau Enhanced LRC di folder musik server' },
    { id: 'youtube_music', label: 'YouTube Music', desc: 'Default online #1 (timed ANDROID_MUSIC + fallback WEB_REMIX)' },
    { id: 'better_lyrics', label: 'Better Lyrics', desc: 'Lirik sinkron suku kata dan kata TTML' },
    { id: 'unison', label: 'Unison', desc: 'Fallback lirik komunitas sinkron' },
    { id: 'binilyrics', label: 'BiniLyrics', desc: 'Penyedia lirik sinkron multi-bahasa' },
    { id: 'lrclib', label: 'LRCLib', desc: 'Pustaka lirik sinkron baris terbuka' },
    { id: 'netease', label: 'NetEase Cloud Music', desc: 'Mendukung terjemahan dan romanisasi bawaan' },
    { id: 'kugou', label: 'KuGou (Legato)', desc: 'Lirik KRC/LRC lagu Asia dan internasional' },
    { id: 'qq_music', label: 'QQ Music (Portato)', desc: 'Sumber tambahan katalog lagu internasional' }
  ];

  const APP_RELEASE_GUIDE = {
    version: '3.5.3',
    type: 'patch', // 'major' | 'minor' | 'patch'
    title: 'Pembaruan & Penyegaran Senandung v3.5.3',
    subtitle: 'Sinkronisasi lirik 60fps dengan offset per-lagu dan tombol Paskan, pemisahan layar Fokus Musik dan Panel Detail, penyegaran visual Poster Konser, pengelompokan cerdas Grup Band dan Album, serta panduan 7 langkah anti-tumpang-tindih.',
    changes: [
      {
        title: 'Sinkronisasi Lirik Real-Time 60fps & Offset Per-Lagu (Paskan)',
        desc: 'Prioritas lirik sinkron asli (suku kata/kata/baris), pembersih tag metadata [ti:]/[ar:]/.lrc, koreksi tanda [offset:], pembaruan highlight 60fps, serta kontrol -250ms/+250ms dan tombol Paskan per lagu.'
      },
      {
        title: 'Mode Fokus Musik Terpisah & Panel Detail dengan Bar Pemicu',
        desc: 'Di ponsel, layar Fokus Musik kini tampil penuh dengan bar penghubung Lirik | Antrean | Info di bawah. Ketuk atau geser ke atas untuk membuka panel detail penuh lengkap dengan mini-header; di desktop tersedia tombol perluas panel.'
      },
      {
        title: 'Penyegaran Visual Ekspresif Poster Konser & Auto-Crop 4:3',
        desc: 'Palet ambien 2 warna dinamis dari sampul lagu (tanpa halo ungu bawaan), animasi spring pegas halus, tipografi poster lebih tegas, serta crop otomatis thumbnail YouTube 4:3 agar bebas garis hitam.'
      },
      {
        title: 'Pengelompokan Cerdas Grup Band & Album di Beranda',
        desc: 'Menggabungkan variasi nama seperti GuyonWaton Official dan Guyon Waton menjadi satu kategori, menyaring nama label/channel umum (mis. NAGASWARA), dan menampilkan banner kategori aktif dengan tombol Putar Semua.'
      },
      {
        title: 'Perbaikan Antrean Live Room & Penyempurnaan Mode Terang/Gelap',
        desc: 'Mengetuk lagu di antrean Live Room kini langsung menunggu komando server agar tidak desync, sementara mode Gelap dan Terang menjaga kontras WCAG AA.'
      },
      {
        title: 'Panduan Interaktif 7 Langkah Anti-Tumpang-Tindih',
        desc: 'Saat menyorot tombol bawah seperti Player Bar atau tab Eksplorasi di ponsel, kartu tutorial selalu mengambang di atas tombol dengan panah penunjuk agar kontrol tidak pernah tertutup.'
      }
    ],
    minorTourSteps: [
      {
        tab: 'beranda',
        selector: '#home-sec-band',
        placement: 'below',
        protectTarget: false,
        title: 'Kategori Grup Band & Album Lebih Rapi',
        body: 'Nama artis yang mirip kini digabung otomatis menjadi satu kartu. Ketuk kartu Band atau Album untuk menyaring daftar lagu lewat banner kategori aktif.'
      },
      {
        tab: 'beranda',
        selector: '#player-bar',
        placement: 'above',
        protectTarget: true,
        title: 'Player Bar & Mode Fokus Terpisah',
        body: 'Ketuk pemutar bawah untuk membuka layar Fokus Musik penuh. Di ponsel, bar Lirik | Antrean | Info berada di bawah dan bisa digeser ke atas.'
      },
      {
        tab: 'beranda',
        selector: '#btn-toggle-batch-select',
        placement: 'below',
        protectTarget: true,
        title: 'Pilih Banyak Lagu ke Playlist',
        body: 'Aktifkan Pilih Banyak di Beranda untuk mencentang beberapa lagu sekaligus dan memasukkannya ke playlist.'
      },
      {
        tab: 'pengaturan',
        selector: '#btn-open-account-modal',
        placement: 'below',
        protectTarget: true,
        title: 'Akun Sinkron & Mode Guest Lokal',
        body: 'Atur akun Username + PIN 6 digit untuk sinkronisasi playlist dan riwayat antar perangkat, atau tetap memakai Mode Guest lokal.'
      }
    ],
    fullTourSteps: [
      {
        tab: 'beranda',
        selector: '#home-sec-band, #home-sec-album, #home-sec-all-songs',
        placement: 'below',
        protectTarget: false,
        title: 'Beranda & Kategori Grup Band/Album',
        body: 'Lagu dikelompokkan otomatis per Grup Band dan Album agar tidak terpecah karena nama channel atau label. Ketuk kartu untuk menyaring dan putar semua.'
      },
      {
        tab: 'beranda',
        selector: '#player-bar',
        placement: 'above',
        protectTarget: true,
        title: 'Kontrol Pemutar Bawah',
        body: 'Kendalikan putar/jeda, geser progres lagu, atau ketuk area judul untuk masuk ke layar Fokus Musik penuh.'
      },
      {
        tab: 'beranda',
        selector: '#btn-open-focus-view, #player-now-trigger',
        placement: 'above',
        protectTarget: true,
        title: 'Mode Fokus & Bar Pemicu Detail',
        body: 'Layar Fokus menampilkan sampul dan kontrol penuh. Gunakan bar Lirik | Antrean | Info di bawah untuk membuka lirik sinkron 60fps, tombol Paskan, serta offset per lagu.'
      },
      {
        tab: 'eksplorasi',
        selector: '#mobile-tabbar [data-tab="eksplorasi"], .ox-sidebar [data-tab="eksplorasi"]',
        placement: 'above',
        protectTarget: true,
        title: 'Tab Eksplorasi & Unduh Otomatis',
        body: 'Cari lagu YouTube dan unduh langsung ke server lengkap dengan fallback 4 opsi x 3 percobaan serta pengambilan lirik .lrc otomatis.'
      },
      {
        tab: 'playlist',
        selector: '#mobile-tabbar [data-tab="playlist"], #btn-playlist-add-many, .ox-sidebar [data-tab="playlist"]',
        placement: 'above',
        protectTarget: true,
        title: 'Playlist Pribadi & Tambah Banyak',
        body: 'Kelola Favorit dan playlist buatan sendiri, lalu gunakan tombol + Tambah Banyak untuk memasukkan puluhan lagu sekaligus.'
      },
      {
        tab: 'room',
        selector: '#mobile-tabbar [data-tab="room"], #tab-view-room',
        placement: 'above',
        protectTarget: true,
        title: 'Live Room Dengar Bersama',
        body: 'Buat atau masuk ke Live Room untuk mendengarkan musik sinkron lintas perangkat dengan waktu SNTP yang presisi.'
      },
      {
        tab: 'pengaturan',
        selector: '#btn-open-account-modal, #mobile-tabbar [data-tab="pengaturan"]',
        placement: 'below',
        protectTarget: true,
        title: 'Pengaturan, Tema & Akun',
        body: 'Sesuaikan tema Gelap/Terang, sumber lirik, tata letak Ponsel/Tablet/Desktop, atau masuk akun untuk sinkronisasi riwayat.'
      }
    ]
  };

  function defaultLyricsPrefs() {
    return {
      romanize: false,
      romanizeOnly: false,
      translate: false,
      targetLang: 'id',
      size: 'normal',
      align: 'left',
      blurInactive: true,
      animateScale: true,
      capsActiveWord: false,
      offsetMs: 0,
      sources: LYRICS_PROVIDERS.map((p) => ({ id: p.id, enabled: true }))
    };
  }

  function loadLyricsPrefs() {
    const base = defaultLyricsPrefs();
    try {
      let raw = localStorage.getItem(STORAGE_KEY_LYRICS_PREFS);
      let migratedFromOld = false;
      if (!raw) {
        raw = localStorage.getItem(STORAGE_KEY_LYRICS_PREFS_OLD);
        migratedFromOld = Boolean(raw);
      }
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      const validIds = new Set(LYRICS_PROVIDERS.map((p) => p.id));
      let mergedSources = [];
      if (migratedFromOld) {
        // In v3.5.1, migrate existing users to YouTube Music as #1 online source while keeping enabled flags
        const enabledMap = new Map();
        if (Array.isArray(parsed.sources)) {
          parsed.sources.forEach((s) => {
            if (s && validIds.has(s.id)) enabledMap.set(s.id, s.enabled !== false);
          });
        }
        mergedSources = LYRICS_PROVIDERS.map((p) => ({
          id: p.id,
          enabled: enabledMap.has(p.id) ? enabledMap.get(p.id) : true
        }));
      } else {
        const seen = new Set();
        if (Array.isArray(parsed.sources)) {
          parsed.sources.forEach((s) => {
            if (s && validIds.has(s.id) && !seen.has(s.id)) {
              mergedSources.push({ id: s.id, enabled: s.enabled !== false });
              seen.add(s.id);
            }
          });
        }
        LYRICS_PROVIDERS.forEach((p) => {
          if (!seen.has(p.id)) mergedSources.push({ id: p.id, enabled: true });
        });
      }
      const next = {
        romanize: Boolean(parsed.romanize),
        romanizeOnly: Boolean(parsed.romanizeOnly),
        translate: Boolean(parsed.translate),
        targetLang: typeof parsed.targetLang === 'string' ? parsed.targetLang : 'id',
        size: parsed.size === 'small' || parsed.size === 'large' ? parsed.size : 'normal',
        align: parsed.align === 'center' ? 'center' : 'left',
        blurInactive: parsed.blurInactive !== false,
        animateScale: parsed.animateScale !== false,
        capsActiveWord: Boolean(parsed.capsActiveWord),
        offsetMs: Math.max(-2000, Math.min(2000, Number(parsed.offsetMs) || 0)),
        sources: mergedSources
      };
      if (migratedFromOld) {
        localStorage.setItem(STORAGE_KEY_LYRICS_PREFS, JSON.stringify(next));
      }
      return next;
    } catch (_) {
      return base;
    }
  }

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
    ntpPingTimer: null,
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
    pendingRoomPlayTrackId: null,

    // Library & Solo Queue
    libraryTracks: [],
    filteredLibraryTracks: [],
    libraryLoading: false,
    libraryError: '',
    homeFilter: 'all',
    selectedBandFilter: '',
    selectedCategoryFilter: null,
    bandDisplayByKey: {},
    localSearchKeyword: '',
    soloQueue: [],
    soloTrackIndex: 0,
    playHistory: [],

    // Account & Guest Mode
    authUser: null,
    authSessionToken: '',
    authRegistrationOpen: true,
    authModalMode: 'login',

    // Batch Playlist Selection (Mode Solo)
    batchSelectMode: false,
    batchSelectedIds: new Set(),
    pickerTargetTracks: [],
    pickerSelectedNames: new Set(),
    addManySelectedIds: new Set(),

    // Custom Playlists (Tab 3)
    customPlaylists: {
      Favorit: []
    },
    activeCustomPlaylistName: 'Favorit',

    // Eksplorasi & Download Queue
    exploreSourceMode: 'ytm',
    exploreSearchAbort: null,
    exploreSearchSeq: 0,
    downloadPanelOpen: false,
    hasActiveDownloads: false,
    myDownloadTaskIds: new Set(),
    activeDownloadButtons: new Map(),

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

    // WebSocket & Direct HTML5 Audio Element (prefer dedicated DOM <audio> for iOS background playback)
    ws: null,
    wsConnected: false,
    reconnectTimer: null,
    scheduledPlayTimer: null,
    periodicNtpTimer: null,
    lastHardSeekAtMs: 0,
    lastMediaPosUpdateMs: 0,
    audioEl: document.getElementById('senandung-audio') || new Audio(),
    audioUnlocked: false,
    pendingPlayPromise: null,
    playGeneration: 0,
    activeSeekMetaHandler: null,
    isSeekingNp: false,
    npActiveTab: 'lyrics',
    npDrawerOpen: false,
    npDetailExpanded: false,

    // Lyrics State
    lyricsPrefs: loadLyricsPrefs(),
    lyricsTrackOffsets: loadLyricsTrackOffsets(),
    lyricsState: {
      trackId: null,
      data: null,
      loading: false,
      forcedSource: 'auto',
      activeIndex: -1,
      userScrollUntil: 0,
      translateReqId: 0,
      fetchSeq: 0,
      rafId: null
    },

    // Smart Tour State
    tourState: {
      active: false,
      steps: [],
      index: 0
    }
  };

  state.audioEl.preload = 'auto';
  state.audioEl.playsInline = true;
  state.audioEl.setAttribute('playsinline', '');
  state.audioEl.setAttribute('webkit-playsinline', '');
  state.audioEl.volume = 0.95;
  state.audioEl.muted = false;

  const SILENT_WAV_BASE64 = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAP8A';

  // Bug #20: only mark audio unlocked & strip listeners once unlock play() resolves
  let unlockAttemptInFlight = false;
  function unlockAudioContextOnGesture() {
    if (state.audioUnlocked || unlockAttemptInFlight) return;
    unlockAttemptInFlight = true;
    try {
      const origSrc = state.audioEl.src;
      if (!origSrc || !state.loadedTrackId) {
        state.audioEl.src = SILENT_WAV_BASE64;
      }
      const p = state.audioEl.play();
      if (p !== undefined) {
        p.then(() => {
          state.audioUnlocked = true;
          unlockAttemptInFlight = false;
          if (!state.loadedTrackId) {
            state.audioEl.pause();
            state.audioEl.currentTime = 0;
            state.audioEl.removeAttribute('src');
          }
          ['touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
            document.removeEventListener(evt, unlockAudioContextOnGesture, true);
          });
        }).catch(() => {
          unlockAttemptInFlight = false;
        });
      } else {
        unlockAttemptInFlight = false;
      }
    } catch (_) {
      unlockAttemptInFlight = false;
    }
  }
  ['touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
    document.addEventListener(evt, unlockAudioContextOnGesture, { capture: true, passive: true });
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

    settingsViewModeGroup: document.getElementById('settings-view-mode-group'),
    iconViewDesktop: document.getElementById('icon-view-desktop'),
    iconViewTablet: document.getElementById('icon-view-tablet'),
    iconViewMobile: document.getElementById('icon-view-mobile'),
    viewModeLabel: document.getElementById('view-mode-label'),

    btnPlayerLyrics: document.getElementById('btn-player-lyrics'),
    btnLyricsRomanize: document.getElementById('btn-lyrics-romanize'),
    lyricsRomanizeSwitchVisual: document.getElementById('lyrics-romanize-switch-visual'),
    btnLyricsRomanizeOnly: document.getElementById('btn-lyrics-romanize-only'),
    lyricsRomanizeOnlySwitchVisual: document.getElementById('lyrics-romanize-only-switch-visual'),
    btnLyricsTranslate: document.getElementById('btn-lyrics-translate'),
    lyricsTranslateSwitchVisual: document.getElementById('lyrics-translate-switch-visual'),
    selectLyricsTargetLang: document.getElementById('select-lyrics-target-lang'),
    selectLyricsSize: document.getElementById('select-lyrics-size'),
    selectLyricsAlign: document.getElementById('select-lyrics-align'),
    btnLyricsOffsetDec: document.getElementById('btn-lyrics-offset-dec'),
    btnLyricsOffsetReset: document.getElementById('btn-lyrics-offset-reset'),
    btnLyricsOffsetInc: document.getElementById('btn-lyrics-offset-inc'),
    lyricsOffsetValue: document.getElementById('lyrics-offset-value'),
    btnLyricsBlur: document.getElementById('btn-lyrics-blur'),
    lyricsBlurSwitchVisual: document.getElementById('lyrics-blur-switch-visual'),
    btnLyricsAnimate: document.getElementById('btn-lyrics-animate'),
    lyricsAnimateSwitchVisual: document.getElementById('lyrics-animate-switch-visual'),
    btnLyricsCapsActive: document.getElementById('btn-lyrics-caps-active'),
    lyricsCapsSwitchVisual: document.getElementById('lyrics-caps-switch-visual'),
    btnNpSleepTimer: document.getElementById('btn-np-sleep-timer'),
    npSleepTimerBadge: document.getElementById('np-sleep-timer-badge'),
    mobileTabbar: document.getElementById('mobile-tabbar'),
    mobileTabbarIndicator: document.getElementById('mobile-tabbar-indicator'),
    btnOpenLyricsSources: document.getElementById('btn-open-lyrics-sources'),
    settingsLyricsSourcesCount: document.getElementById('settings-lyrics-sources-count'),

    npLyricsStatus: document.getElementById('np-lyrics-status'),
    npLyricsScroll: document.getElementById('np-lyrics-scroll'),
    npLyricsLines: document.getElementById('np-lyrics-lines'),
    btnNpLyricsRecap: document.getElementById('btn-np-lyrics-recap'),
    npLyricsSourceSelect: document.getElementById('np-lyrics-source-select'),
    btnNpLyricsRoma: document.getElementById('btn-np-lyrics-roma'),
    btnNpLyricsTrans: document.getElementById('btn-np-lyrics-trans'),
    btnNpOffsetDec: document.getElementById('btn-np-offset-dec'),
    npOffsetLabel: document.getElementById('np-offset-label'),
    btnNpOffsetInc: document.getElementById('btn-np-offset-inc'),
    btnNpSyncHere: document.getElementById('btn-np-sync-here'),
    btnNpOpenLyricsSettings: document.getElementById('btn-np-open-lyrics-settings'),
    npStage: document.querySelector('#now-playing-modal .ox-np-stage'),
    npArtFrame: document.getElementById('np-art-frame'),
    npDetailDrawer: document.getElementById('np-detail-drawer'),
    npMiniHeader: document.getElementById('np-mini-header'),
    btnNpDrawerHandle: document.getElementById('btn-np-drawer-handle'),
    npMiniArt: document.getElementById('np-mini-art'),
    npMiniTitle: document.getElementById('np-mini-title'),
    npMiniArtist: document.getElementById('np-mini-artist'),
    btnNpMiniPlay: document.getElementById('btn-np-mini-play'),
    npMiniIconPlay: document.getElementById('np-mini-icon-play'),
    npMiniIconPause: document.getElementById('np-mini-icon-pause'),
    btnNpDrawerCollapse: document.getElementById('btn-np-drawer-collapse'),
    npDrawerTriggerBar: document.getElementById('np-drawer-trigger-bar'),
    btnNpExpandDetail: document.getElementById('btn-np-expand-detail'),

    lyricsSourcesModal: document.getElementById('lyrics-sources-modal'),
    lyricsSourcesList: document.getElementById('lyrics-sources-list'),
    btnCloseLyricsSources: document.getElementById('btn-close-lyrics-sources'),
    btnResetLyricsSources: document.getElementById('btn-reset-lyrics-sources'),
    btnDoneLyricsSources: document.getElementById('btn-done-lyrics-sources'),

    updateGuideModal: document.getElementById('update-guide-modal'),
    updateGuideBadge: document.getElementById('update-guide-badge'),
    updateGuideTitle: document.getElementById('update-guide-title'),
    updateGuideSubtitle: document.getElementById('update-guide-subtitle'),
    updateGuideChanges: document.getElementById('update-guide-changes'),
    btnCloseUpdateGuide: document.getElementById('btn-close-update-guide'),
    btnGuideStartMinor: document.getElementById('btn-guide-start-minor'),
    btnGuideStartFull: document.getElementById('btn-guide-start-full'),
    btnGuideDismiss: document.getElementById('btn-guide-dismiss'),
    btnOpenWhatsNew: document.getElementById('btn-open-whats-new'),
    btnReplayTutorial: document.getElementById('btn-replay-tutorial'),

    tourSpotlightOverlay: document.getElementById('tour-spotlight-overlay'),
    tourSpotlightRing: document.getElementById('tour-spotlight-ring'),
    tourCoachmarkCard: document.getElementById('tour-coachmark-card'),
    tourCardArrow: document.getElementById('tour-card-arrow'),
    tourStepBadge: document.getElementById('tour-step-badge'),
    tourStepTitle: document.getElementById('tour-step-title'),
    tourStepBody: document.getElementById('tour-step-body'),
    btnTourSkip: document.getElementById('btn-tour-skip'),
    btnTourPrev: document.getElementById('btn-tour-prev'),
    btnTourNext: document.getElementById('btn-tour-next'),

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
    homeCategoryBanner: document.getElementById('home-category-banner'),
    homeCategoryKicker: document.getElementById('home-category-kicker'),
    homeCategoryTitle: document.getElementById('home-category-title'),
    homeCategoryCount: document.getElementById('home-category-count'),
    btnCategoryPlayAll: document.getElementById('btn-category-play-all'),
    btnCategoryClear: document.getElementById('btn-category-clear'),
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
    btnSettingsLyricsBackfill: document.getElementById('btn-settings-lyrics-backfill'),
    settingsLyricsSummary: document.getElementById('settings-lyrics-summary'),
    settingsLyricsAction: document.getElementById('settings-lyrics-action'),
    settingsInfoGroupCap: document.getElementById('settings-info-group-cap'),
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
    btnAdminLock: document.getElementById('btn-admin-lock'),
    btnAdminToggleRegistration: document.getElementById('btn-admin-toggle-registration'),
    adminRegStatusLabel: document.getElementById('admin-reg-status-label'),
    adminRegSwitchVisual: document.getElementById('admin-reg-switch-visual'),

    btnToggleBatchSelect: document.getElementById('btn-toggle-batch-select'),
    btnPlaylistAddMany: document.getElementById('btn-playlist-add-many'),
    batchActionBar: document.getElementById('batch-action-bar'),
    batchSelectedCount: document.getElementById('batch-selected-count'),
    btnBatchSelectAll: document.getElementById('btn-batch-select-all'),
    btnBatchAddToPlaylist: document.getElementById('btn-batch-add-to-playlist'),
    btnBatchCancel: document.getElementById('btn-batch-cancel'),

    settingsAccountBadge: document.getElementById('settings-account-badge'),
    btnOpenAccountModal: document.getElementById('btn-open-account-modal'),
    accountModalBackdrop: document.getElementById('account-modal-backdrop'),
    btnCloseAccountModal: document.getElementById('btn-close-account-modal'),
    accountModalFeedback: document.getElementById('account-modal-feedback'),
    accountViewGuest: document.getElementById('account-view-guest'),
    btnAuthTabLogin: document.getElementById('btn-auth-tab-login'),
    btnAuthTabRegister: document.getElementById('btn-auth-tab-register'),
    accountAuthForm: document.getElementById('account-auth-form'),
    accountUsernameInput: document.getElementById('account-username-input'),
    accountPinInput: document.getElementById('account-pin-input'),
    accountRegClosedNote: document.getElementById('account-reg-closed-note'),
    btnAccountStayGuest: document.getElementById('btn-account-stay-guest'),
    btnAccountSubmit: document.getElementById('btn-account-submit'),
    accountViewSignedIn: document.getElementById('account-view-signed-in'),
    accountSignedName: document.getElementById('account-signed-name'),
    btnAccountMergeGuest: document.getElementById('btn-account-merge-guest'),
    btnAccountLogout: document.getElementById('btn-account-logout'),

    playlistPickerModal: document.getElementById('playlist-picker-modal'),
    playlistPickerTitle: document.getElementById('playlist-picker-title'),
    playlistPickerSubtitle: document.getElementById('playlist-picker-subtitle'),
    btnClosePlaylistPicker: document.getElementById('btn-close-playlist-picker'),
    playlistPickerNewForm: document.getElementById('playlist-picker-new-form'),
    playlistPickerNewName: document.getElementById('playlist-picker-new-name'),
    playlistPickerList: document.getElementById('playlist-picker-list'),
    btnCancelPlaylistPicker: document.getElementById('btn-cancel-playlist-picker'),
    btnConfirmPlaylistPicker: document.getElementById('btn-confirm-playlist-picker'),

    playlistAddManyModal: document.getElementById('playlist-add-many-modal'),
    playlistAddManyTitle: document.getElementById('playlist-add-many-title'),
    playlistAddManySubtitle: document.getElementById('playlist-add-many-subtitle'),
    btnClosePlaylistAddMany: document.getElementById('btn-close-playlist-add-many'),
    playlistAddManySearch: document.getElementById('playlist-add-many-search'),
    btnAddManySelectAll: document.getElementById('btn-add-many-select-all'),
    playlistAddManyList: document.getElementById('playlist-add-many-list'),
    btnCancelPlaylistAddMany: document.getElementById('btn-cancel-playlist-add-many'),
    btnConfirmPlaylistAddMany: document.getElementById('btn-confirm-playlist-add-many')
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
      dom.btnAdminModal.classList.toggle('hidden', !state.adminUnlocked);
      dom.btnAdminModal.classList.toggle('admin-unlocked', state.adminUnlocked);
    }
    if (dom.adminBtnLabel) {
      dom.adminBtnLabel.textContent = 'Admin Aktif';
    }
    if (dom.btnSettingsAdmin) {
      dom.btnSettingsAdmin.classList.toggle('hidden', !state.adminUnlocked);
    }
    if (dom.settingsInfoGroupCap) {
      dom.settingsInfoGroupCap.textContent = state.adminUnlocked
        ? 'Keamanan Admin & Info Server'
        : 'Panduan & Info Server';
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
    await Promise.all([fetchAdminStatus(), fetchAuthStatus()]);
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
      showToast('Aksi ini khusus Admin.', 'error');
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

  function updateMobileTabbarIndicator(instant = false) {
    const bar = dom.mobileTabbar;
    const ind = dom.mobileTabbarIndicator;
    if (!bar || !ind) return;
    const activeBtn = bar.querySelector('.ox-tabbar-item.active');
    if (!activeBtn || activeBtn.offsetWidth === 0) {
      ind.style.opacity = '0';
      return;
    }
    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    if (instant) ind.classList.add('no-transition');
    ind.style.opacity = '1';
    ind.style.width = `${w}px`;
    ind.style.transform = `translate3d(${x}px, 0, 0)`;
    if (instant) {
      void ind.offsetWidth;
      ind.classList.remove('no-transition');
    }
  }

  // ==========================================================================
  // 2B. ACCOUNT (USERNAME + 6-DIGIT PIN) & LOCAL GUEST STORAGE
  // ==========================================================================
  function isAccountLoggedIn() {
    return Boolean(state.authSessionToken && state.authUser && state.authUser.username);
  }

  function showAccountFeedback(msg, isSuccess = false, isInfo = false) {
    if (!dom.accountModalFeedback) return;
    if (!msg) {
      dom.accountModalFeedback.classList.add('hidden');
      dom.accountModalFeedback.textContent = '';
      return;
    }
    dom.accountModalFeedback.textContent = msg;
    dom.accountModalFeedback.classList.remove('hidden', 'ox-banner-error', 'ox-banner-success', 'ox-banner-info');
    if (isInfo) dom.accountModalFeedback.classList.add('ox-banner-info');
    else dom.accountModalFeedback.classList.add(isSuccess ? 'ox-banner-success' : 'ox-banner-error');
  }

  function getGuestPlaylists() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_GUEST_PL);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (!Array.isArray(parsed.Favorit)) parsed.Favorit = [];
          return parsed;
        }
      }
    } catch (_) {}
    return { Favorit: [] };
  }

  function saveGuestPlaylists(map) {
    try {
      localStorage.setItem(STORAGE_KEY_GUEST_PL, JSON.stringify(map));
    } catch (_) {}
  }

  function getGuestHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_GUEST_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function saveGuestHistory(arr) {
    try {
      localStorage.setItem(STORAGE_KEY_GUEST_HISTORY, JSON.stringify(arr));
    } catch (_) {}
  }

  function hasGuestDataToMerge() {
    const gPl = getGuestPlaylists();
    const hasPl = Object.keys(gPl).some((k) => {
      if (k !== 'Favorit') return true;
      return Array.isArray(gPl[k]) && gPl[k].length > 0;
    });
    const hasHist = getGuestHistory().length > 0;
    return hasPl || hasHist;
  }

  function clearGuestDataAfterMerge() {
    try {
      localStorage.removeItem(STORAGE_KEY_GUEST_PL);
      localStorage.removeItem(STORAGE_KEY_GUEST_HISTORY);
    } catch (_) {}
  }

  async function authFetch(url, options = {}) {
    if (!state.authSessionToken) return null;
    const headers = Object.assign({}, options.headers || {}, {
      'X-Session-Token': state.authSessionToken
    });
    const resp = await fetch(url, Object.assign({}, options, { headers }));
    if (resp.status === 401) {
      clearAccountSessionLocal();
      showToast('Sesi akun berakhir. Anda kembali ke Mode Guest lokal.', 'info');
      return null;
    }
    return resp;
  }

  function clearAccountSessionLocal() {
    state.authSessionToken = '';
    state.authUser = null;
    try {
      localStorage.removeItem(STORAGE_KEY_SESSION_TOKEN);
    } catch (_) {}
    state.customPlaylists = getGuestPlaylists();
    state.playHistory = getGuestHistory();
    renderAccountUI();
    renderHomeHistorySection();
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    refreshLikeButtonState(state.currentTrack);
  }

  function saveAccountSessionLocal(token, username, usernameDisplay) {
    state.authSessionToken = token;
    state.authUser = { username, username_display: usernameDisplay || username };
    try {
      localStorage.setItem(STORAGE_KEY_SESSION_TOKEN, token);
    } catch (_) {}
    renderAccountUI();
  }

  function renderAccountUI() {
    const signedIn = isAccountLoggedIn();
    if (dom.settingsAccountBadge) {
      dom.settingsAccountBadge.textContent = signedIn
        ? `Akun: ${state.authUser.username_display || state.authUser.username}`
        : 'Guest (Lokal)';
      dom.settingsAccountBadge.classList.toggle('is-signed-in', signedIn);
    }
    if (dom.btnOpenAccountModal) {
      dom.btnOpenAccountModal.textContent = signedIn ? 'Kelola Akun' : 'Masuk / Daftar Akun';
    }
    if (dom.accountViewGuest) {
      dom.accountViewGuest.classList.toggle('hidden', signedIn);
    }
    if (dom.accountViewSignedIn) {
      dom.accountViewSignedIn.classList.toggle('hidden', !signedIn);
    }
    if (dom.accountSignedName && signedIn) {
      dom.accountSignedName.textContent = state.authUser.username_display || state.authUser.username;
    }
    if (dom.btnAccountMergeGuest) {
      dom.btnAccountMergeGuest.classList.toggle('hidden', !(signedIn && hasGuestDataToMerge()));
    }
    syncAdminRegistrationToggleUI();
  }

  function syncAdminRegistrationToggleUI() {
    const open = Boolean(state.authRegistrationOpen);
    if (dom.btnAdminToggleRegistration) {
      dom.btnAdminToggleRegistration.setAttribute('aria-checked', String(open));
    }
    if (dom.adminRegSwitchVisual) {
      dom.adminRegSwitchVisual.classList.toggle('ox-switch--on', open);
    }
    if (dom.adminRegStatusLabel) {
      dom.adminRegStatusLabel.textContent = open
        ? 'Terbuka untuk pengguna baru'
        : 'Terkunci oleh Admin (hanya akun lama yang bisa masuk)';
    }
    syncAccountAuthTabUI();
  }

  function syncAccountAuthTabUI() {
    const isRegister = state.authModalMode === 'register';
    if (dom.btnAuthTabLogin) {
      dom.btnAuthTabLogin.classList.toggle('active', !isRegister);
      dom.btnAuthTabLogin.setAttribute('aria-selected', String(!isRegister));
    }
    if (dom.btnAuthTabRegister) {
      dom.btnAuthTabRegister.classList.toggle('active', isRegister);
      dom.btnAuthTabRegister.setAttribute('aria-selected', String(isRegister));
    }
    if (dom.btnAccountSubmit) {
      dom.btnAccountSubmit.textContent = isRegister ? 'Daftar Akun' : 'Masuk Akun';
      dom.btnAccountSubmit.disabled = isRegister && !state.authRegistrationOpen;
    }
    if (dom.accountRegClosedNote) {
      dom.accountRegClosedNote.classList.toggle('hidden', !(isRegister && !state.authRegistrationOpen));
    }
  }

  async function fetchAuthStatus() {
    try {
      const resp = await fetch('/api/v1/auth/status');
      if (!resp.ok) return;
      const data = await resp.json();
      if (typeof data.registration_open === 'boolean') {
        state.authRegistrationOpen = data.registration_open;
      }
      syncAdminRegistrationToggleUI();
    } catch (_) {}
  }

  async function restoreAuthSession() {
    let saved = '';
    try {
      saved = localStorage.getItem(STORAGE_KEY_SESSION_TOKEN) || '';
    } catch (_) {}
    if (!saved) {
      renderAccountUI();
      return;
    }
    state.authSessionToken = saved;
    try {
      const resp = await fetch('/api/v1/auth/me', {
        headers: { 'X-Session-Token': saved }
      });
      if (!resp.ok) {
        clearAccountSessionLocal();
        return;
      }
      const data = await resp.json();
      if (data && data.authenticated && data.username) {
        saveAccountSessionLocal(saved, data.username, data.username_display);
        await Promise.all([loadCustomPlaylists(), loadHistoryFromStorage()]);
      } else {
        clearAccountSessionLocal();
      }
    } catch (_) {
      renderAccountUI();
    }
  }

  async function openAccountModal(defaultMode = 'login') {
    state.authModalMode = defaultMode === 'register' ? 'register' : 'login';
    showAccountFeedback('');
    await fetchAuthStatus();
    renderAccountUI();
    if (dom.accountModalBackdrop) dom.accountModalBackdrop.classList.remove('hidden');
    if (!isAccountLoggedIn() && dom.accountUsernameInput) {
      dom.accountUsernameInput.focus();
    }
  }

  function closeAccountModal() {
    if (dom.accountModalBackdrop) dom.accountModalBackdrop.classList.add('hidden');
    showAccountFeedback('');
  }

  async function mergeGuestDataIntoAccount() {
    if (!isAccountLoggedIn()) return;
    const gPl = getGuestPlaylists();
    const gHist = getGuestHistory();
    let mergedCount = 0;

    for (const [plName, tracks] of Object.entries(gPl)) {
      if (!Array.isArray(tracks) || (plName === 'Favorit' && tracks.length === 0)) continue;
      if (plName !== 'Favorit') {
        await authFetch('/api/v1/me/playlists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: plName })
        });
      }
      if (tracks.length > 0) {
        const resp = await authFetch(`/api/v1/me/playlists/${encodeURIComponent(plName)}/tracks/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracks })
        });
        if (resp && resp.ok) {
          const data = await resp.json().catch(() => ({}));
          mergedCount += Number(data.added_count) || 0;
        }
      }
    }

    for (const tr of gHist.slice(0, 30).reverse()) {
      await authFetch('/api/v1/me/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: tr })
      });
    }

    clearGuestDataAfterMerge();
    await Promise.all([loadCustomPlaylists(), loadHistoryFromStorage()]);
    renderAccountUI();
    showAccountFeedback(`Data Guest berhasil digabungkan (${mergedCount} lagu ditambahkan ke playlist).`, true);
    showToast('Data lokal Guest digabungkan ke akun Anda.', 'success');
  }

  // ==========================================================================
  // 3. NAVIGATION TABS
  // ==========================================================================
  function switchTab(tabName) {
    const allowed = ['beranda', 'eksplorasi', 'playlist', 'room', 'pengaturan'];
    const targetTab = allowed.includes(tabName) ? tabName : 'beranda';
    state.activeTab = targetTab;
    if (targetTab !== 'beranda' && state.batchSelectMode) {
      setBatchSelectMode(false);
    }

    document.querySelectorAll('.ox-nav-item, .ox-tabbar-item').forEach((btn) => {
      const isMatch = btn.getAttribute('data-tab') === targetTab;
      btn.classList.toggle('active', isMatch);
      if (isMatch) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
    updateMobileTabbarIndicator(false);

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
      refreshLyricsLibraryStatus();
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
      // Bug #16: pause Solo playback when entering a Live Room
      try {
        state.audioEl.pause();
      } catch (_) {}
      state.isPlaying = false;
      updateTransportButtonsUI(false);
    }

    if (state.scheduledPlayTimer) {
      clearTimeout(state.scheduledPlayTimer);
      state.scheduledPlayTimer = null;
    }

    state.inRoom = true;
    state.roomId = target;
    state.pendingRoomPlayTrackId = null;
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_ROOM, target);
    } catch (_) {}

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
      startPeriodicNtpPings();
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
    state.roomPlaylist = [];
    state.roomTrackIndex = 0;
    state.pendingRoomAddTrackIds = [];
    state.pendingRoomPlayTrackId = null;
    stopPeriodicNtpPings();
    try {
      localStorage.removeItem(STORAGE_KEY_ACTIVE_ROOM);
    } catch (_) {}
    syncEffectivePlaybackModes();

    if (state.scheduledPlayTimer) {
      clearTimeout(state.scheduledPlayTimer);
      state.scheduledPlayTimer = null;
    }

    // Stop room audio and restore normal speed immediately when leaving room
    try {
      state.audioEl.playbackRate = 1.0;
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
      attachOneShotSeek(restoredTime);
      updateNowPlayingBar(restoredTrack, false);
    } else {
      state.currentTrack = null;
      state.loadedTrackId = null;
      state.audioEl.removeAttribute('src');
      try {
        state.audioEl.load();
      } catch (_) {}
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
    // v3.5.2: Never kick users out of Live Room on screen lock, backgrounding, or page lifecycle.
    // Room exit only happens on explicit "Keluar Room", server_shutdown, room_deleted, or join_denied.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.inRoom) {
        if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
          connectWebSocket();
        } else {
          sendRapidNtpPings(false);
        }
      }
    });

    window.addEventListener('pageshow', () => {
      if (state.inRoom && (!state.ws || state.ws.readyState !== WebSocket.OPEN)) {
        connectWebSocket();
      }
    });
  }

  // ==========================================================================
  // 5. DIRECT HTML5 AUDIO ENGINE
  // ==========================================================================
  // Bug #15: centralized one-shot seek that cancels any prior loadedmetadata listener and accepts 0
  function attachOneShotSeek(targetSec) {
    if (state.activeSeekMetaHandler && state.audioEl) {
      state.audioEl.removeEventListener('loadedmetadata', state.activeSeekMetaHandler);
      state.activeSeekMetaHandler = null;
    }
    if (typeof targetSec !== 'number' || !Number.isFinite(targetSec) || targetSec < 0) return;
    const applySeek = () => {
      state.activeSeekMetaHandler = null;
      try {
        state.audioEl.currentTime = targetSec;
      } catch (_) {}
    };
    if (state.audioEl.readyState >= 1) {
      applySeek();
    } else {
      state.activeSeekMetaHandler = applySeek;
      state.audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
    }
  }

  function playTrackDirectly(track, startSeekSec) {
    if (!track || !track.id) return;

    const gen = ++state.playGeneration;
    state.audioUnlocked = true;
    state.currentTrack = track;
    const streamUrl = `/api/v1/stream/${encodeURIComponent(track.id)}`;
    // Bug #15: respect explicit user mute and 0 volume
    const sliderVol = parseFloat(dom.volumeSlider.value);
    if (Number.isFinite(sliderVol) && sliderVol >= 0) {
      state.audioEl.volume = Math.min(1, sliderVol);
    }

    const needsLoad = state.loadedTrackId !== track.id || !state.audioEl.src;
    if (needsLoad) {
      state.loadedTrackId = track.id;
      state.audioEl.src = streamUrl;
      dom.progressBufferedBar.style.width = '0%';
      dom.progressPlayedBar.style.width = '0%';
    }

    if (typeof startSeekSec === 'number' && startSeekSec >= 0) {
      attachOneShotSeek(startSeekSec);
    }

    recordTrackToHistory(track);
    updateNowPlayingBar(track, true);
    if (typeof window.__senandungSyncNpModal === 'function') {
      window.__senandungSyncNpModal();
    }

    try {
      const playPromise = state.audioEl.play();
      if (playPromise !== undefined) {
        state.pendingPlayPromise = playPromise;
        playPromise
          .then(() => {
            if (gen !== state.playGeneration) return;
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
            if (gen !== state.playGeneration) return;
            state.pendingPlayPromise = null;
            if (err && err.name === 'AbortError') {
              return;
            }
            state.isPlaying = false;
            updateTransportButtonsUI(false);
            dom.roomErrorText.textContent = `Klik di sini atau tombol Putar untuk mengaktifkan audio (${err.message}).`;
            dom.roomErrorBanner.classList.remove('hidden');
          });
      }
    } catch (err) {
      if (gen !== state.playGeneration) return;
      state.pendingPlayPromise = null;
      if (!err || err.name !== 'AbortError') {
        state.isPlaying = false;
        updateTransportButtonsUI(false);
        dom.roomErrorText.textContent = `Gagal memutar: ${err.message}`;
        dom.roomErrorBanner.classList.remove('hidden');
      }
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
    if (!track || !track.id) return;
    if (state.inRoom) {
      // Bug #14: keep Live Room authoritative; queue select_track after add_track lands
      const roomIdx = state.roomPlaylist.findIndex((t) => t.id === track.id || t.youtube_id === track.youtube_id);
      if (roomIdx !== -1) {
        state.pendingRoomPlayTrackId = null;
        unlockAudioContextOnGesture();
        sendWsAction({
          action: 'select_track',
          track_index: roomIdx
        });
        showToast(`Meminta Room ${state.roomId} memutar "${state.roomPlaylist[roomIdx].title}"...`, 'info', { duration: 1800 });
      } else {
        state.pendingRoomPlayTrackId = track.id;
        sendWsAction({
          action: 'add_track',
          track_id: track.id
        });
        showToast(`Menambahkan "${track.title || track.id}" ke Room ${state.roomId}...`, 'info', { duration: 2500 });
      }
      return;
    }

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

    const lateSec = rawDelayMs < 0 ? Math.abs(rawDelayMs) / 1000 : 0;
    const maxDur = track.duration_sec > 0 ? Math.max(0, track.duration_sec - 0.5) : Infinity;
    const expectedPosNow = Math.min(targetSeek + lateSec, maxDur);
    if (
      state.loadedTrackId === track.id &&
      state.audioEl &&
      !state.audioEl.paused &&
      Math.abs((state.audioEl.currentTime || 0) - expectedPosNow) < 1.8
    ) {
      updateNowPlayingBar(track, true);
      return;
    }

    if (rawDelayMs > 0 && rawDelayMs < 3000) {
      state.scheduledPlayTimer = setTimeout(() => {
        playTrackDirectly(track, targetSeek);
      }, rawDelayMs);
    } else {
      playTrackDirectly(track, expectedPosNow);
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
      dom.nowPlayingArtwork.classList.remove('is-yt-letterbox');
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
    dom.nowPlayingArtwork.onerror = () => {
      dom.nowPlayingArtwork.src = DEFAULT_ARTWORK_SVG;
      dom.nowPlayingArtwork.classList.remove('is-yt-letterbox');
    };
    if (typeof window.__senandungApplyArtworkCrop === 'function') {
      window.__senandungApplyArtworkCrop(dom.nowPlayingArtwork);
    }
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
      let artworkSrc = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
      if (artworkSrc && !artworkSrc.startsWith('data:')) {
        try {
          artworkSrc = new URL(artworkSrc, window.location.origin).href;
        } catch (_) {}
      }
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
      updateMediaSessionPosition(true);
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

  function updateMediaSessionPosition(force = false) {
    if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') {
      return;
    }
    const now = Date.now();
    if (!force && now - state.lastMediaPosUpdateMs < 1000) return;
    const duration = getEffectiveTrackDurationSec(state.currentTrack);
    if (!Number.isFinite(duration) || duration <= 0) return;
    const position = Math.min(Math.max(0, state.audioEl.currentTime || 0), duration);
    const rate = Number.isFinite(state.audioEl.playbackRate) && state.audioEl.playbackRate > 0
      ? state.audioEl.playbackRate
      : 1.0;
    try {
      navigator.mediaSession.setPositionState({ duration, playbackRate: rate, position });
      state.lastMediaPosUpdateMs = now;
    } catch (_) {}
  }

  function bindAudioEvents() {
    state.audioEl.addEventListener('waiting', () => {
      if (dom.bufferPercentLabel) dom.bufferPercentLabel.textContent = 'Menyiapkan...';
    });

    state.audioEl.addEventListener('stalled', () => {
      if (dom.bufferPercentLabel && state.isPlaying) {
        dom.bufferPercentLabel.textContent = 'Buffer lambat...';
      }
    });

    state.audioEl.addEventListener('canplay', () => {
      const audio = state.audioEl;
      if (audio.buffered && audio.buffered.length > 0 && audio.duration > 0) {
        const pct = Math.min(100, Math.max(0, (audio.buffered.end(audio.buffered.length - 1) / audio.duration) * 100));
        if (dom.bufferPercentLabel) dom.bufferPercentLabel.textContent = `Buffer ${Math.round(pct)}%`;
      }
    });

    state.audioEl.addEventListener('playing', () => {
      state.isPlaying = true;
      updateTransportButtonsUI(true);
      updateMediaSessionPosition(true);
      const audio = state.audioEl;
      if (audio.buffered && audio.buffered.length > 0 && audio.duration > 0 && dom.bufferPercentLabel) {
        const pct = Math.min(100, Math.max(0, (audio.buffered.end(audio.buffered.length - 1) / audio.duration) * 100));
        dom.bufferPercentLabel.textContent = `Buffer ${Math.round(pct)}%`;
      }
    });

    state.audioEl.addEventListener('seeked', () => updateMediaSessionPosition(true));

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
      updateMediaSessionPosition(true);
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
      updateMediaSessionPosition(false);
    });

    state.audioEl.addEventListener('play', () => {
      state.isPlaying = true;
      updateTransportButtonsUI(true);
      if (state.inRoom) syncActiveRoomSummaryInList(true);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
        updateMediaSessionPosition(true);
      }
    });

    state.audioEl.addEventListener('pause', () => {
      state.isPlaying = false;
      try {
        if (state.audioEl.playbackRate !== 1.0) state.audioEl.playbackRate = 1.0;
      } catch (_) {}
      updateTransportButtonsUI(false);
      if (state.inRoom) syncActiveRoomSummaryInList(false);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
        updateMediaSessionPosition(true);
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
            if (state.inRoom) {
              const roomTrack = state.roomPlaylist[state.roomTrackIndex];
              if (roomTrack) {
                sendWsAction({
                  action: 'play',
                  track_index: state.roomTrackIndex,
                  seek_position_sec: 0
                });
                playTrackDirectly(roomTrack, 0);
              }
              return;
            }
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
  const GENERIC_CHANNEL_PATTERNS = [
    /^koleksi\s*(lokal|stb)$/i,
    /^youtube\s*music$/i,
    /^unknown(\s*artist)?$/i,
    /\bnagaswara\b/i,
    /\bmusica\s*studio'?s?\b/i,
    /\baquarius\b/i,
    /\btrinity\s*optima\b/i,
    /\bsony\s*music\b/i,
    /\buniversal\s*music\b/i,
    /\bwarner\s*music\b/i,
    /\bhits\s*records\b/i,
    /\bpelangi\s*records\b/i,
    /\bfalcon\s*music\b/i,
    /\bpro-?m\b/i,
    /\bindomusikgram\b/i,
    /\bindonesian\s*music\s*channel\b/i,
    /\bofficial\s*music\s*video\b/i,
    /\bmusic\s*channel\b/i,
    /\bkaraoke\b/i,
    /\b(lyrics?|lirik)\b/i,
    /\bsmtown\b/i,
    /\bjyp(\s*entertainment)?\b/i,
    /\bhybe(\s*labels)?\b/i,
    /\byg\s*entertainment\b/i,
    /\bvevo\b/i,
    /\btopic\s*channel\b/i
  ];

  function isLabelOrGenericChannel(name) {
    const raw = String(name || '').trim();
    if (!raw) return true;
    return GENERIC_CHANNEL_PATTERNS.some((rx) => rx.test(raw));
  }

  function cleanArtistDisplayName(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s.replace(/\s+(?:feat\.?|ft\.?|featuring)\b.*$/i, '').trim();
    s = s.replace(/\s+x\s+.*$/i, '').trim();
    for (let i = 0; i < 2; i += 1) {
      s = s
        .replace(/\s*-\s*Topic$/i, '')
        .replace(/\s+Official\s+Music\s+Video$/i, '')
        .replace(/\s+Official\s+Video$/i, '')
        .replace(/\s+Official\s+Audio$/i, '')
        .replace(/\s+Official\s+Channel$/i, '')
        .replace(/\s+Official$/i, '')
        .replace(/\s+VEVO$/i, '')
        .replace(/\s+Music\s+Channel$/i, '')
        .replace(/\s+Records$/i, '')
        .replace(/\s+Channel$/i, '')
        .replace(/\s+TV$/i, '')
        .trim();
    }
    return s.replace(/\s{2,}/g, ' ').trim();
  }

  function canonicalBandKey(display) {
    const key = String(display || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return key || 'koleksilokal';
  }

  function formatPreferredBandDisplay(variants) {
    if (!Array.isArray(variants) || variants.length === 0) return 'Koleksi Lokal';
    const counts = new Map();
    variants.forEach((v) => {
      const clean = String(v || '').trim();
      if (!clean) return;
      counts.set(clean, (counts.get(clean) || 0) + 1);
    });
    const ranked = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const withSpace = ranked.find(([label]) => /\s/.test(label));
    if (withSpace) return withSpace[0];
    const base = ranked[0] ? ranked[0][0] : 'Koleksi Lokal';
    // Split CamelCase words like "GuyonWaton" -> "Guyon Waton" while preserving "d'Masiv" / "iKON"
    return base.replace(/([a-z]{2,})([A-Z][a-z]{2,})/g, '$1 $2');
  }

  function extractRawBandCandidate(track) {
    const rawArtist = String((track && track.artist) || '').trim();
    if (rawArtist && !isLabelOrGenericChannel(rawArtist)) {
      const cleaned = cleanArtistDisplayName(rawArtist);
      if (cleaned && !isLabelOrGenericChannel(cleaned)) return cleaned;
    }
    const rawTitle = String((track && track.title) || '').trim();
    if (rawTitle.includes(' - ')) {
      const parts = rawTitle.split(' - ').map((p) => p.trim()).filter(Boolean);
      for (let i = 0; i < parts.length - 1; i += 1) {
        if (!isLabelOrGenericChannel(parts[i])) {
          const cleaned = cleanArtistDisplayName(parts[i]);
          if (cleaned && !isLabelOrGenericChannel(cleaned)) return cleaned;
        }
      }
    }
    if (rawArtist && !/^koleksi\s*(lokal|stb)$/i.test(rawArtist) && !/^youtube\s*music$/i.test(rawArtist)) {
      const fallback = cleanArtistDisplayName(rawArtist);
      if (fallback) return fallback;
    }
    return 'Koleksi Lokal';
  }

  function rebuildBandDisplayCache() {
    const variantsByKey = new Map();
    (state.libraryTracks || []).forEach((tr) => {
      const candidate = extractRawBandCandidate(tr);
      const key = canonicalBandKey(candidate);
      if (!variantsByKey.has(key)) variantsByKey.set(key, []);
      variantsByKey.get(key).push(candidate);
    });
    const resolved = {};
    variantsByKey.forEach((variants, key) => {
      resolved[key] = key === 'koleksilokal' ? 'Koleksi Lokal' : formatPreferredBandDisplay(variants);
    });
    state.bandDisplayByKey = resolved;
  }

  function extractBandInfo(track) {
    const candidate = extractRawBandCandidate(track);
    const key = canonicalBandKey(candidate);
    const mapped = state.bandDisplayByKey && state.bandDisplayByKey[key];
    return {
      key,
      display: mapped || (key === 'koleksilokal' ? 'Koleksi Lokal' : candidate)
    };
  }

  function extractBandName(track) {
    return extractBandInfo(track).display;
  }

  function extractAlbumInfo(track) {
    if (track && track.file_path && typeof track.file_path === 'string') {
      const parts = track.file_path.split('/').filter(Boolean);
      if (parts.length >= 2) {
        const parentFolder = parts[parts.length - 2];
        if (
          parentFolder &&
          !/^(senandung|tracks|hdd1|music|audio|downloads)$/i.test(parentFolder)
        ) {
          return {
            key: `folder:${parentFolder.toLowerCase()}`,
            label: parentFolder,
            bandDisplay: extractBandName(track)
          };
        }
      }
    }
    const band = extractBandInfo(track);
    return {
      key: `band:${band.key}`,
      label: band.key === 'koleksilokal' ? 'Album Koleksi Lokal' : `Terbaik ${band.display}`,
      bandDisplay: band.display
    };
  }

  function extractAlbumName(track) {
    return extractAlbumInfo(track).label;
  }

  function setActiveCategoryFilter(category) {
    const prev = state.selectedCategoryFilter;
    if (
      prev &&
      category &&
      prev.type === category.type &&
      prev.key === category.key
    ) {
      clearActiveCategoryFilter();
      return;
    }
    state.selectedCategoryFilter = category ? { ...category } : null;
    state.selectedBandFilter = category && category.type === 'band' ? category.key : '';
    state.localSearchKeyword = '';
    if (dom.localSongFilterInput) dom.localSongFilterInput.value = '';
    if (dom.btnClearBandFilter) {
      dom.btnClearBandFilter.classList.toggle('hidden', !state.selectedCategoryFilter);
    }
    if (
      state.selectedCategoryFilter &&
      state.homeFilter !== 'all' &&
      state.homeFilter !== 'all-songs' &&
      typeof window.__senandungApplyHomeFilter === 'function'
    ) {
      window.__senandungApplyHomeFilter('all');
    }
    renderHomeAlbumsSection();
    renderHomeBandsSection();
    renderHomeAllSongsSection();
    if (state.selectedCategoryFilter && dom.homeSecAllSongs && typeof dom.homeSecAllSongs.scrollIntoView === 'function') {
      dom.homeSecAllSongs.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function clearActiveCategoryFilter() {
    state.selectedCategoryFilter = null;
    state.selectedBandFilter = '';
    state.localSearchKeyword = '';
    if (dom.localSongFilterInput) dom.localSongFilterInput.value = '';
    if (dom.btnClearBandFilter) dom.btnClearBandFilter.classList.add('hidden');
    renderHomeAlbumsSection();
    renderHomeBandsSection();
    renderHomeAllSongsSection();
  }

  function renderHomeCategories() {
    rebuildBandDisplayCache();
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
      const info = extractAlbumInfo(tr);
      if (!albumMap.has(info.key)) {
        albumMap.set(info.key, { key: info.key, label: info.label, bandDisplay: info.bandDisplay, tracks: [] });
      }
      albumMap.get(info.key).tracks.push(tr);
    });

    if (albumMap.size === 0) {
      dom.homeSecAlbum.classList.add('hidden');
      return;
    }
    const showAlbumSec = state.homeFilter === 'all' || state.homeFilter === 'album';
    dom.homeSecAlbum.classList.toggle('hidden', !showAlbumSec);

    const sortedAlbums = Array.from(albumMap.values()).sort((a, b) => {
      if (b.tracks.length !== a.tracks.length) return b.tracks.length - a.tracks.length;
      return a.label.localeCompare(b.label, 'id');
    });

    sortedAlbums.forEach((group) => {
      const { key: albumKey, label: albumTitle, bandDisplay, tracks: tracksInAlbum } = group;
      const isSelected = Boolean(
        state.selectedCategoryFilter &&
        state.selectedCategoryFilter.type === 'album' &&
        state.selectedCategoryFilter.key === albumKey
      );
      const card = document.createElement('article');
      card.className = `ox-shelf-card${isSelected ? ' active-band' : ''}`;

      const coverBox = document.createElement('div');
      coverBox.className = 'ox-shelf-cover';

      const coverBtn = document.createElement('button');
      coverBtn.type = 'button';
      coverBtn.className = 'ox-shelf-cover-btn';
      coverBtn.setAttribute('aria-label', `Lihat lagu album ${albumTitle}`);
      coverBtn.setAttribute('aria-pressed', String(isSelected));
      coverBtn.addEventListener('click', () => {
        setActiveCategoryFilter({ type: 'album', key: albumKey, label: albumTitle });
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
          im.addEventListener('load', () => {
            if (typeof window.__senandungApplyArtworkCrop === 'function') window.__senandungApplyArtworkCrop(im);
          });
          im.addEventListener('error', () => {
            im.src = DEFAULT_ARTWORK_SVG;
            im.classList.remove('is-yt-letterbox');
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
        im.addEventListener('load', () => {
          if (typeof window.__senandungApplyArtworkCrop === 'function') window.__senandungApplyArtworkCrop(im);
        });
        im.addEventListener('error', () => {
          im.src = DEFAULT_ARTWORK_SVG;
          im.classList.remove('is-yt-letterbox');
        });
        coverBtn.appendChild(im);
      }

      const scrim = document.createElement('span');
      scrim.className = 'ox-scrim-foot';
      scrim.setAttribute('aria-hidden', 'true');
      coverBtn.appendChild(scrim);

      const badge = document.createElement('span');
      badge.className = 'ox-shelf-tag';
      badge.textContent = isSelected ? 'Dipilih' : `${tracksInAlbum.length} lagu`;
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
      subEl.textContent = `Album · ${bandDisplay}`;

      card.appendChild(coverBox);
      card.appendChild(subEl);
      dom.homeAlbumCarousel.appendChild(card);
    });
  }

  function renderHomeBandsSection() {
    dom.homeBandCarousel.innerHTML = '';
    const bandMap = new Map();

    state.libraryTracks.forEach((tr) => {
      const info = extractBandInfo(tr);
      if (!bandMap.has(info.key)) {
        bandMap.set(info.key, { key: info.key, display: info.display, tracks: [] });
      }
      bandMap.get(info.key).tracks.push(tr);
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
        img.addEventListener('load', () => {
          if (typeof window.__senandungApplyArtworkCrop === 'function') window.__senandungApplyArtworkCrop(img);
        });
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

    // 2. Normalized Artist / Band Poster Cards
    const sortedBands = Array.from(bandMap.values()).sort((a, b) => {
      if (b.tracks.length !== a.tracks.length) return b.tracks.length - a.tracks.length;
      return a.display.localeCompare(b.display, 'id');
    });

    sortedBands.forEach((group) => {
      const { key: bandKey, display: bandName, tracks: tracksByBand } = group;
      artIdx = (artIdx % 4) + 1;
      const isSelected = Boolean(
        state.selectedCategoryFilter &&
        state.selectedCategoryFilter.type === 'band' &&
        state.selectedCategoryFilter.key === bandKey
      );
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
        img.addEventListener('load', () => {
          if (typeof window.__senandungApplyArtworkCrop === 'function') window.__senandungApplyArtworkCrop(img);
        });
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
      countEl.textContent = `${tracksByBand.length} lagu · Saring`;
      body.appendChild(nameEl);
      body.appendChild(countEl);
      btn.appendChild(body);

      btn.addEventListener('click', () => {
        setActiveCategoryFilter({ type: 'band', key: bandKey, label: bandName });
      });

      dom.homeBandCarousel.appendChild(btn);
    });
  }

  async function loadHistoryFromStorage() {
    if (isAccountLoggedIn()) {
      try {
        const resp = await authFetch('/api/v1/me/history');
        if (resp && resp.ok) {
          const data = await resp.json();
          if (data && Array.isArray(data.history)) {
            state.playHistory = data.history;
            renderHomeHistorySection();
            return;
          }
        }
      } catch (_) {}
      return;
    }
    state.playHistory = getGuestHistory();
    renderHomeHistorySection();
  }

  function recordTrackToHistory(track) {
    if (!track || !track.id) return;
    const entry = {
      id: track.id,
      youtube_id: track.youtube_id || track.id,
      title: track.title,
      artist: track.artist,
      duration_sec: track.duration_sec || 0,
      thumbnail_url: track.thumbnail_url || DEFAULT_ARTWORK_SVG
    };
    state.playHistory = state.playHistory.filter((t) => t.id !== track.id);
    state.playHistory.unshift(entry);
    if (state.playHistory.length > 30) {
      state.playHistory = state.playHistory.slice(0, 30);
    }
    if (isAccountLoggedIn()) {
      authFetch('/api/v1/me/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: entry })
      }).catch(() => {});
    } else {
      saveGuestHistory(state.playHistory);
    }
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
        onAddPlaylist: () => openPlaylistPickerModal([track]),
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
      try {
        state.audioEl.load();
      } catch (_) {}
      state.loadedTrackId = null;
      state.currentTrack = null;
      updateNowPlayingBar(null, false);
    }

    const removedSoloIdx = state.soloQueue.findIndex((t) => t.id === track.id);
    state.libraryTracks = state.libraryTracks.filter((t) => t.id !== track.id);
    state.soloQueue = state.soloQueue.filter((t) => t.id !== track.id);
    if (removedSoloIdx !== -1) {
      if (state.soloQueue.length === 0) {
        state.soloTrackIndex = 0;
      } else if (removedSoloIdx < state.soloTrackIndex) {
        state.soloTrackIndex = Math.max(0, state.soloTrackIndex - 1);
      } else if (state.soloTrackIndex >= state.soloQueue.length) {
        state.soloTrackIndex = 0;
      }
      state.soloPlayedIndices.clear();
    }
    state.roomPlaylist = state.roomPlaylist.filter((t) => t.id !== track.id);
    state.playHistory = state.playHistory.filter((t) => t.id !== track.id);
    if (!isAccountLoggedIn()) {
      saveGuestHistory(state.playHistory);
    }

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
    const activeCat = state.selectedCategoryFilter;
    const kw = (state.localSearchKeyword || '').trim().toLowerCase();

    const filtered = state.libraryTracks.filter((tr) => {
      if (activeCat && activeCat.key) {
        if (activeCat.type === 'band') {
          if (extractBandInfo(tr).key !== activeCat.key) return false;
        } else if (activeCat.type === 'album') {
          if (extractAlbumInfo(tr).key !== activeCat.key) return false;
        }
      }
      if (!kw) return true;
      const titleMatch = (tr.title || '').toLowerCase().includes(kw);
      const artistMatch = (tr.artist || '').toLowerCase().includes(kw);
      const bandMatch = extractBandName(tr).toLowerCase().includes(kw);
      const albumMatch = extractAlbumName(tr).toLowerCase().includes(kw);
      return titleMatch || artistMatch || bandMatch || albumMatch;
    });

    if (dom.homeCategoryBanner) {
      const showBanner = Boolean(activeCat && activeCat.key);
      dom.homeCategoryBanner.classList.toggle('hidden', !showBanner);
      if (showBanner) {
        if (dom.homeCategoryKicker) {
          dom.homeCategoryKicker.textContent = activeCat.type === 'album' ? 'Album' : 'Grup Band';
        }
        if (dom.homeCategoryTitle) {
          dom.homeCategoryTitle.textContent = activeCat.label || '-';
        }
        if (dom.homeCategoryCount) {
          dom.homeCategoryCount.textContent = `${filtered.length} lagu`;
        }
      }
    }

    state.filteredLibraryTracks = filtered;
    dom.libraryTotalCount.textContent = `${filtered.length} lagu`;

    if (filtered.length === 0 && !state.libraryLoading) {
      dom.libraryEmptyState.classList.remove('hidden');
      syncBatchActionBarUI();
      return;
    }
    dom.libraryEmptyState.classList.add('hidden');

    filtered.forEach((track, idx) => {
      const isSelected = state.batchSelectMode && state.batchSelectedIds.has(track.id);
      const row = createSongTableRow(track, idx + 1, {
        isActive: state.loadedTrackId === track.id,
        selectable: state.batchSelectMode,
        selected: isSelected,
        onToggleSelect: (checked) => {
          if (checked) state.batchSelectedIds.add(track.id);
          else state.batchSelectedIds.delete(track.id);
          row.classList.toggle('is-batch-selected', checked);
          syncBatchActionBarUI();
        },
        onPlay: () => {
          if (state.batchSelectMode) {
            const next = !state.batchSelectedIds.has(track.id);
            if (next) state.batchSelectedIds.add(track.id);
            else state.batchSelectedIds.delete(track.id);
            row.classList.toggle('is-batch-selected', next);
            const cb = row.querySelector('.ox-batch-checkbox');
            if (cb) cb.checked = next;
            syncBatchActionBarUI();
            return;
          }
          handleUserPlayTrack(track, filtered);
        },
        onAddPlaylist: () => openPlaylistPickerModal([track]),
        onAddRoom: (btnEl) => addTrackToCurrentRoom(track, btnEl),
        onAdminDelete: state.adminUnlocked ? () => deleteTrackPermanently(track) : null
      });
      dom.serverLibraryList.appendChild(row);
    });
    syncBatchActionBarUI();
  }

  function setBatchSelectMode(enabled) {
    state.batchSelectMode = Boolean(enabled);
    if (!state.batchSelectMode) state.batchSelectedIds.clear();
    if (dom.btnToggleBatchSelect) {
      dom.btnToggleBatchSelect.classList.toggle('active', state.batchSelectMode);
      dom.btnToggleBatchSelect.setAttribute('aria-pressed', String(state.batchSelectMode));
      dom.btnToggleBatchSelect.textContent = state.batchSelectMode ? 'Selesai Pilih' : 'Pilih Banyak';
    }
    syncBatchActionBarUI();
    renderHomeAllSongsSection();
  }

  function syncBatchActionBarUI() {
    if (!dom.batchActionBar) return;
    dom.batchActionBar.classList.toggle('hidden', !state.batchSelectMode);
    const count = state.batchSelectedIds.size;
    if (dom.batchSelectedCount) {
      dom.batchSelectedCount.textContent = `${count} lagu dipilih`;
    }
    if (dom.btnBatchAddToPlaylist) {
      dom.btnBatchAddToPlaylist.disabled = count === 0;
    }
    if (dom.btnBatchSelectAll) {
      const visible = state.filteredLibraryTracks || [];
      const allChecked = visible.length > 0 && visible.every((t) => state.batchSelectedIds.has(t.id));
      dom.btnBatchSelectAll.textContent = allChecked ? 'Hapus Semua' : 'Pilih Semua';
    }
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
        addSheetAction('Masukkan ke Playlist...', () => {
          opts.onAddPlaylist();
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
    row.className = `ox-song-row${opts.isActive ? ' active-playing' : ''}${opts.selected ? ' is-batch-selected' : ''}`;
    row.setAttribute('data-track-id', track.id);

    if (opts.selectable) {
      const checkWrap = document.createElement('label');
      checkWrap.className = 'ox-batch-check-wrap';
      checkWrap.setAttribute('aria-label', `Pilih ${track.title || 'lagu'}`);
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'ox-batch-checkbox';
      cb.checked = Boolean(opts.selected);
      cb.addEventListener('change', (ev) => {
        ev.stopPropagation();
        if (typeof opts.onToggleSelect === 'function') opts.onToggleSelect(cb.checked);
      });
      checkWrap.appendChild(cb);
      row.appendChild(checkWrap);
    }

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
  // 7. CUSTOM PLAYLISTS TAB (Guest Local Storage & Account Cloud Sync + Batch)
  // ==========================================================================
  async function loadCustomPlaylists() {
    if (isAccountLoggedIn()) {
      try {
        const resp = await authFetch('/api/v1/me/playlists');
        if (resp && resp.ok) {
          const data = await resp.json();
          if (data && data.playlists && typeof data.playlists === 'object') {
            state.customPlaylists = data.playlists;
          }
        }
      } catch (_) {}
      if (!Array.isArray(state.customPlaylists.Favorit)) {
        state.customPlaylists.Favorit = [];
      }
    } else {
      state.customPlaylists = getGuestPlaylists();
    }

    if (state.currentTrack) refreshLikeButtonState(state.currentTrack);
    renderHomeBandsSection();
    if (state.activeTab === 'playlist') {
      renderCustomPlaylistsTab();
    }
  }

  function saveCustomPlaylistsLocalCache() {
    if (!isAccountLoggedIn()) {
      saveGuestPlaylists(state.customPlaylists);
    }
  }

  async function ensurePlaylistExists(cleanName) {
    const name = String(cleanName || '').trim();
    if (!name) return false;
    if (Array.isArray(state.customPlaylists[name])) return true;

    if (isAccountLoggedIn()) {
      const resp = await authFetch('/api/v1/me/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (!resp) return false;
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        showToast(data.error || 'Gagal membuat playlist baru di akun.', 'error');
        return false;
      }
      if (data && data.playlists) {
        state.customPlaylists = data.playlists;
      } else {
        state.customPlaylists[name] = [];
      }
    } else {
      state.customPlaylists[name] = [];
      saveGuestPlaylists(state.customPlaylists);
    }
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    return true;
  }

  async function addTrackToPlaylist(track, plName) {
    const targetName = plName || state.activeCustomPlaylistName || 'Favorit';
    if (!Array.isArray(state.customPlaylists[targetName])) {
      state.customPlaylists[targetName] = [];
    }
    if (!state.customPlaylists[targetName].some((t) => t.id === track.id)) {
      state.customPlaylists[targetName].push(track);
      if (isAccountLoggedIn()) {
        try {
          await authFetch(`/api/v1/me/playlists/${encodeURIComponent(targetName)}/tracks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(track)
          });
        } catch (_) {}
      } else {
        saveGuestPlaylists(state.customPlaylists);
      }
      renderCustomPlaylistsTab();
      renderHomeBandsSection();
    }
    refreshLikeButtonState(state.currentTrack);
  }

  async function addTracksBatchToPlaylist(plName, tracks) {
    const targetName = plName || state.activeCustomPlaylistName || 'Favorit';
    const valid = (Array.isArray(tracks) ? tracks : []).filter((t) => t && t.id);
    if (!valid.length) return 0;

    if (!Array.isArray(state.customPlaylists[targetName])) {
      state.customPlaylists[targetName] = [];
    }
    const existingIds = new Set(state.customPlaylists[targetName].map((t) => t.id));
    const toAdd = valid.filter((t) => !existingIds.has(t.id));
    if (!toAdd.length) return 0;

    state.customPlaylists[targetName].push(...toAdd);
    if (isAccountLoggedIn()) {
      try {
        const resp = await authFetch(`/api/v1/me/playlists/${encodeURIComponent(targetName)}/tracks/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            track_ids: toAdd.map((t) => t.id),
            tracks: toAdd
          })
        });
        if (resp && resp.ok) {
          const data = await resp.json().catch(() => ({}));
          if (data && data.playlists) {
            state.customPlaylists = data.playlists;
          }
        }
      } catch (_) {}
    } else {
      saveGuestPlaylists(state.customPlaylists);
    }
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    refreshLikeButtonState(state.currentTrack);
    return toAdd.length;
  }

  async function removeTrackFromPlaylist(trackId, plName) {
    const targetName = plName || state.activeCustomPlaylistName || 'Favorit';
    state.customPlaylists[targetName] = (state.customPlaylists[targetName] || []).filter(
      (t) => t.id !== trackId
    );
    if (isAccountLoggedIn()) {
      try {
        await authFetch(
          `/api/v1/me/playlists/${encodeURIComponent(targetName)}/tracks/${encodeURIComponent(trackId)}`,
          { method: 'DELETE' }
        );
      } catch (_) {}
    } else {
      saveGuestPlaylists(state.customPlaylists);
    }
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    refreshLikeButtonState(state.currentTrack);
  }

  async function addTrackToActiveCustomPlaylist(track) {
    await addTrackToPlaylist(track, state.activeCustomPlaylistName || 'Favorit');
  }

  function triggerHeartPop() {
    document.querySelectorAll('.ox-like-btn').forEach((btn) => {
      btn.classList.remove('is-popping');
      void btn.offsetWidth;
      btn.classList.add('is-popping');
      setTimeout(() => btn.classList.remove('is-popping'), 360);
    });
  }

  async function toggleFavoriteTrack(track) {
    if (!track || !track.id) return;
    const isFav = (state.customPlaylists.Favorit || []).some((t) => t.id === track.id);
    if (isFav) {
      await removeTrackFromPlaylist(track.id, 'Favorit');
      showToast(`"${track.title}" dihapus dari Favorit.`, 'info');
    } else {
      await addTrackToPlaylist(track, 'Favorit');
      triggerHeartPop();
      showToast(`"${track.title}" disimpan ke Favorit.`, 'success');
    }
  }

  async function createNewCustomPlaylistPrompt() {
    const name = window.prompt('Masukkan nama Playlist baru:', 'Playlist Santai');
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (state.customPlaylists[clean]) {
      state.activeCustomPlaylistName = clean;
      switchTab('playlist');
      return;
    }
    const ok = await ensurePlaylistExists(clean);
    if (ok) {
      state.activeCustomPlaylistName = clean;
      switchTab('playlist');
      showToast(
        isAccountLoggedIn()
          ? `Playlist "${clean}" tersimpan di akun Anda.`
          : `Playlist "${clean}" dibuat lokal (Mode Guest).`,
        'success'
      );
    }
  }

  function updatePlaylistAdminButton() {
    if (!dom.btnDeleteActivePlaylist) return;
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
        : `Hapus playlist "${plName}"?`;
    if (!window.confirm(msg)) return;

    if (isAccountLoggedIn()) {
      const resp = await authFetch(`/api/v1/me/playlists/${encodeURIComponent(plName)}`, {
        method: 'DELETE'
      });
      if (!resp) return;
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        showToast(d.error || 'Gagal menghapus playlist.', 'error');
        return;
      }
      const data = await resp.json().catch(() => ({}));
      if (data && data.playlists) {
        state.customPlaylists = data.playlists;
      }
    } else {
      if (plName === 'Favorit') {
        state.customPlaylists.Favorit = [];
      } else {
        delete state.customPlaylists[plName];
      }
      saveGuestPlaylists(state.customPlaylists);
    }

    if (plName === 'Favorit') {
      state.customPlaylists.Favorit = [];
      showToast('Playlist Favorit dikosongkan.', 'success');
    } else {
      delete state.customPlaylists[plName];
      state.activeCustomPlaylistName = 'Favorit';
      showToast(`Playlist "${plName}" dihapus.`, 'success');
    }
    renderCustomPlaylistsTab();
    renderHomeBandsSection();
    refreshLikeButtonState(state.currentTrack);
  }

  // --- Modal 10: Playlist Picker (Single & Batch) ---
  function renderPlaylistPickerList() {
    if (!dom.playlistPickerList) return;
    dom.playlistPickerList.innerHTML = '';
    const names = Object.keys(state.customPlaylists);
    if (!names.includes('Favorit')) names.unshift('Favorit');

    names.forEach((name) => {
      const tracks = state.customPlaylists[name] || [];
      const row = document.createElement('label');
      row.className = 'ox-check-row';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.pickerSelectedNames.has(name);
      cb.addEventListener('change', () => {
        if (cb.checked) state.pickerSelectedNames.add(name);
        else state.pickerSelectedNames.delete(name);
      });

      const meta = document.createElement('div');
      meta.className = 'ox-check-meta';
      const title = document.createElement('span');
      title.className = 'ox-check-title';
      title.textContent = name;
      const sub = document.createElement('span');
      sub.className = 'ox-check-sub';
      sub.textContent = `${tracks.length} lagu${isAccountLoggedIn() ? ' · Tersinkron Akun' : ' · Lokal Guest'}`;
      meta.appendChild(title);
      meta.appendChild(sub);

      row.appendChild(cb);
      row.appendChild(meta);
      dom.playlistPickerList.appendChild(row);
    });
  }

  function openPlaylistPickerModal(tracks) {
    const valid = (Array.isArray(tracks) ? tracks : []).filter((t) => t && t.id);
    if (!valid.length || !dom.playlistPickerModal) return;
    state.pickerTargetTracks = valid;
    state.pickerSelectedNames = new Set([state.activeCustomPlaylistName || 'Favorit']);
    if (dom.playlistPickerTitle) {
      dom.playlistPickerTitle.textContent =
        valid.length === 1 ? 'Masukkan ke Playlist' : `Masukkan ${valid.length} Lagu`;
    }
    if (dom.playlistPickerSubtitle) {
      dom.playlistPickerSubtitle.textContent =
        valid.length === 1
          ? `Pilih playlist tujuan untuk "${valid[0].title}"`
          : 'Centang satu atau lebih playlist tujuan sekaligus';
    }
    renderPlaylistPickerList();
    dom.playlistPickerModal.classList.remove('hidden');
    if (dom.playlistPickerNewName) dom.playlistPickerNewName.focus();
  }

  function closePlaylistPickerModal() {
    if (dom.playlistPickerModal) dom.playlistPickerModal.classList.add('hidden');
    state.pickerTargetTracks = [];
    state.pickerSelectedNames.clear();
  }

  // --- Modal 11: Add Many Songs into Active Playlist ---
  function syncAddManyConfirmButton() {
    const n = state.addManySelectedIds.size;
    if (dom.btnConfirmPlaylistAddMany) {
      dom.btnConfirmPlaylistAddMany.textContent = `Tambahkan ${n} Lagu`;
      dom.btnConfirmPlaylistAddMany.disabled = n === 0;
    }
    if (dom.btnAddManySelectAll) {
      const kw = (dom.playlistAddManySearch ? dom.playlistAddManySearch.value : '').trim().toLowerCase();
      const visible = state.libraryTracks.filter((tr) => {
        if (!kw) return true;
        return (tr.title || '').toLowerCase().includes(kw) || (tr.artist || '').toLowerCase().includes(kw);
      });
      const plIds = new Set((state.customPlaylists[state.activeCustomPlaylistName] || []).map((t) => t.id));
      const addable = visible.filter((t) => !plIds.has(t.id));
      const allChecked = addable.length > 0 && addable.every((t) => state.addManySelectedIds.has(t.id));
      dom.btnAddManySelectAll.textContent = allChecked ? 'Hapus Semua' : 'Pilih Semua';
    }
  }

  function renderPlaylistAddManyList(keyword = '') {
    if (!dom.playlistAddManyList) return;
    dom.playlistAddManyList.innerHTML = '';
    const plName = state.activeCustomPlaylistName || 'Favorit';
    const existingIds = new Set((state.customPlaylists[plName] || []).map((t) => t.id));
    const kw = String(keyword || '').trim().toLowerCase();
    const list = state.libraryTracks.filter((tr) => {
      if (!kw) return true;
      return (
        (tr.title || '').toLowerCase().includes(kw) ||
        (tr.artist || '').toLowerCase().includes(kw)
      );
    });

    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'ox-muted-sm';
      empty.textContent = 'Tidak ada lagu yang cocok dengan pencarian.';
      dom.playlistAddManyList.appendChild(empty);
      syncAddManyConfirmButton();
      return;
    }

    list.forEach((track) => {
      const alreadyIn = existingIds.has(track.id);
      const row = document.createElement('label');
      row.className = 'ox-check-row';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.disabled = alreadyIn;
      cb.checked = alreadyIn || state.addManySelectedIds.has(track.id);
      cb.addEventListener('change', () => {
        if (alreadyIn) return;
        if (cb.checked) state.addManySelectedIds.add(track.id);
        else state.addManySelectedIds.delete(track.id);
        syncAddManyConfirmButton();
      });

      const meta = document.createElement('div');
      meta.className = 'ox-check-meta';
      const title = document.createElement('span');
      title.className = 'ox-check-title';
      title.textContent = track.title || 'Tanpa Judul';
      const sub = document.createElement('span');
      sub.className = 'ox-check-sub';
      sub.textContent = `${extractBandName(track)} · ${formatSeconds(track.duration_sec)}`;
      meta.appendChild(title);
      meta.appendChild(sub);

      row.appendChild(cb);
      row.appendChild(meta);

      if (alreadyIn) {
        const badge = document.createElement('span');
        badge.className = 'ox-check-badge';
        badge.textContent = 'Sudah ada';
        row.appendChild(badge);
      }

      dom.playlistAddManyList.appendChild(row);
    });
    syncAddManyConfirmButton();
  }

  function openPlaylistAddManyModal() {
    if (!dom.playlistAddManyModal) return;
    state.addManySelectedIds.clear();
    const plName = state.activeCustomPlaylistName || 'Favorit';
    if (dom.playlistAddManyTitle) dom.playlistAddManyTitle.textContent = `Tambah Banyak ke "${plName}"`;
    if (dom.playlistAddManySearch) dom.playlistAddManySearch.value = '';
    renderPlaylistAddManyList('');
    dom.playlistAddManyModal.classList.remove('hidden');
    if (dom.playlistAddManySearch) dom.playlistAddManySearch.focus();
  }

  function closePlaylistAddManyModal() {
    if (dom.playlistAddManyModal) dom.playlistAddManyModal.classList.add('hidden');
    state.addManySelectedIds.clear();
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

    // Bug #17: cancel prior in-flight search and ignore stale responses
    if (state.exploreSearchAbort) {
      try {
        state.exploreSearchAbort.abort();
      } catch (_) {}
    }
    const controller = new AbortController();
    state.exploreSearchAbort = controller;
    const reqSeq = ++state.exploreSearchSeq;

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
      const resp = await fetch(`/api/v1/search?q=${encodeURIComponent(effectiveQuery)}`, {
        signal: controller.signal
      });
      const data = await resp.json();
      if (reqSeq !== state.exploreSearchSeq) return;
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
      if (err && err.name === 'AbortError') return;
      if (reqSeq !== state.exploreSearchSeq) return;
      dom.searchLoadingState.classList.add('hidden');
      dom.searchErrorText.textContent = `Gagal menghubungi server: ${err.message}`;
      dom.searchErrorState.classList.remove('hidden');
    }
  }

  async function enqueueDownloadToRoom(item, btnEl) {
    const ytId = item.youtube_id || item.id || '';
    if (ytId && state.activeDownloadButtons.has(ytId)) {
      const existingBtns = state.activeDownloadButtons.get(ytId);
      if (btnEl) existingBtns.add(btnEl);
      showToast(`"${item.title || ytId}" sudah ada di antrean unduhan.`, 'info', { duration: 2500 });
      return;
    }

    if (ytId) {
      const btnSet = new Set();
      if (btnEl) btnSet.add(btnEl);
      state.activeDownloadButtons.set(ytId, btnSet);
    }

    if (btnEl) {
      btnEl.disabled = true;
      if (btnEl.classList.contains('ox-card-action-btn')) {
        btnEl.textContent = 'Mengantrekan...';
      }
    }

    try {
      const resp = await fetch('/api/v1/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          youtube_id: ytId,
          title: item.title,
          artist: item.artist,
          duration_sec: item.duration_sec,
          thumbnail_url: item.thumbnail_url,
          room_id: state.inRoom ? state.roomId : null,
          requested_by: state.deviceName
        })
      });

      const respData = await resp.json().catch(() => ({}));
      if (resp.ok) {
        if (respData && respData.task_id) {
          state.myDownloadTaskIds.add(respData.task_id);
        }
        state.hasActiveDownloads = true;
        if (btnEl && btnEl.classList.contains('ox-card-action-btn')) {
          btnEl.textContent = 'Diantrekan';
        }
        if (typeof window.__senandungRefreshDownloads === 'function') {
          window.__senandungRefreshDownloads();
        }
      } else {
        if (ytId) state.activeDownloadButtons.delete(ytId);
        if (btnEl) {
          btnEl.disabled = false;
          if (btnEl.classList.contains('ox-card-action-btn')) {
            btnEl.textContent = 'Coba Lagi';
          }
        }
        showToast(respData.error || 'Gagal mengantrekan unduhan.', 'error');
      }
    } catch (_) {
      if (ytId) state.activeDownloadButtons.delete(ytId);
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
        startPeriodicNtpPings();
      }
      sendRapidNtpPings(true);
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
    });

    ws.addEventListener('message', (ev) => {
      try {
        handleServerWsMessage(JSON.parse(ev.data));
      } catch (_) {}
    });

    ws.addEventListener('close', () => {
      state.wsConnected = false;
      stopPeriodicNtpPings();
      dom.wsStatusDot.classList.remove('online');
      if (typeof renderSettingsTab === 'function') renderSettingsTab();
      if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
      state.reconnectTimer = setTimeout(connectWebSocket, 3000);
    });
  }

  let ntpSamples = [];
  function startPeriodicNtpPings() {
    stopPeriodicNtpPings();
    state.periodicNtpTimer = setInterval(() => {
      if (state.inRoom && state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
        sendWsAction({ action: 'ntp_ping', client_timestamp_ms: Date.now() });
      }
    }, 15000);
  }

  function stopPeriodicNtpPings() {
    if (state.periodicNtpTimer) {
      clearInterval(state.periodicNtpTimer);
      state.periodicNtpTimer = null;
    }
  }

  function sendRapidNtpPings(reset = true) {
    // Bug #19: prevent overlapping ping intervals and send first sample immediately
    if (state.ntpPingTimer) {
      clearInterval(state.ntpPingTimer);
      state.ntpPingTimer = null;
    }
    if (reset) ntpSamples = [];
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN) return;
    sendWsAction({ action: 'ntp_ping', client_timestamp_ms: Date.now() });
    let count = 1;
    state.ntpPingTimer = setInterval(() => {
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN || count >= 5) {
        clearInterval(state.ntpPingTimer);
        state.ntpPingTimer = null;
        return;
      }
      sendWsAction({
        action: 'ntp_ping',
        client_timestamp_ms: Date.now()
      });
      count++;
    }, 60);
  }

  function sendWsAction(payload) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(payload));
    }
  }

  function handleServerWsMessage(msg) {
    if (msg.event === 'ntp_pong') {
      const now = Date.now();
      const rtt = Math.max(0, now - Number(msg.client_timestamp_ms || now));
      if (rtt <= 2000) {
        const estimatedServerNow = Number(msg.server_timestamp_ms || now) + Math.round(rtt / 2);
        const calculatedOffset = estimatedServerNow - now;
        ntpSamples.push({ offset: calculatedOffset, rtt });
        ntpSamples.sort((a, b) => a.rtt - b.rtt);
        if (ntpSamples.length > 8) {
          ntpSamples = ntpSamples.slice(0, 8);
        }
        const best = ntpSamples.slice(0, Math.min(3, ntpSamples.length));
        const offsets = best.map((s) => s.offset).sort((a, b) => a - b);
        const mid = Math.floor(offsets.length / 2);
        state.ntpOffsetMs = offsets.length % 2 === 1
          ? offsets[mid]
          : Math.round((offsets[mid - 1] + offsets[mid]) / 2);
      }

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
        if (ntpSamples.length === 0) {
          if (typeof data.server_now_ms === 'number' && data.server_now_ms > 0) {
            state.ntpOffsetMs = data.server_now_ms - Date.now();
          } else if (typeof data.ntp_offset_ms === 'number') {
            state.ntpOffsetMs = data.ntp_offset_ms;
          }
          dom.ntpOffsetBadge.textContent = `NTP ${state.ntpOffsetMs >= 0 ? '+' : ''}${state.ntpOffsetMs}ms`;
        }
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
            if (state.scheduledPlayTimer) {
              clearTimeout(state.scheduledPlayTimer);
              state.scheduledPlayTimer = null;
            }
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
            attachOneShotSeek(seekPos);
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
        // Bug #14: flush pendingRoomPlayTrackId once track lands in roomPlaylist
        if (state.inRoom && state.pendingRoomPlayTrackId) {
          const pIdx = state.roomPlaylist.findIndex((x) => x.id === state.pendingRoomPlayTrackId);
          if (pIdx !== -1) {
            state.pendingRoomPlayTrackId = null;
            sendWsAction({ action: 'select_track', track_index: pIdx });
          }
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
        if (state.inRoom && state.pendingRoomPlayTrackId) {
          const pIdx = state.roomPlaylist.findIndex((x) => x.id === state.pendingRoomPlayTrackId);
          if (pIdx !== -1) {
            state.pendingRoomPlayTrackId = null;
            sendWsAction({ action: 'select_track', track_index: pIdx });
          }
        }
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

        if (state.scheduledPlayTimer) {
          clearTimeout(state.scheduledPlayTimer);
          state.scheduledPlayTimer = null;
        }

        const activeTrack = state.roomPlaylist[state.roomTrackIndex];
        if (!activeTrack) {
          // Bug #16: room emptied -> stop and clear audio cleanly
          try {
            state.audioEl.pause();
            state.audioEl.removeAttribute('src');
            state.audioEl.load();
          } catch (_) {}
          state.roomSyncAnchor = null;
          state.currentTrack = null;
          state.loadedTrackId = null;
          state.isPlaying = false;
          dom.progressBufferedBar.style.width = '0%';
          dom.progressPlayedBar.style.width = '0%';
          dom.timeCurrent.textContent = '0:00';
          dom.timeDuration.textContent = '0:00';
          updateNowPlayingBar(null, false);
          if (typeof window.__senandungSyncNpModal === 'function') {
            window.__senandungSyncNpModal();
          }
          break;
        }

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
          const seekPos = typeof data.seek_position_sec === 'number' ? data.seek_position_sec : 0;
          attachOneShotSeek(seekPos);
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

  function formatCompactDownloadProgress(msg) {
    const raw = String(msg || '');
    const optMatch = raw.match(/Opsi\s+\d+\/\d+/i);
    const tryMatch = raw.match(/Percobaan\s+\d+\/\d+/i);
    if (optMatch && tryMatch) return `${optMatch[0]} · ${tryMatch[0]}`;
    if (optMatch) return optMatch[0];
    return 'Mengunduh...';
  }

  function handleDownloadProgressEvent(data) {
    if (typeof window.__senandungRefreshDownloads === 'function') {
      window.__senandungRefreshDownloads();
    }
    const ytId = data.youtube_id || '';
    const btns = ytId ? state.activeDownloadButtons.get(ytId) : null;

    if (data.status === 'queued') {
      state.hasActiveDownloads = true;
      if (btns) {
        btns.forEach((b) => {
          b.disabled = true;
          if (b.classList.contains('ox-card-action-btn')) b.textContent = 'Diantrekan';
        });
      }
      if (state.myDownloadTaskIds.has(data.task_id)) {
        showToast(`Mengantrekan "${data.title}"...`, 'info', { duration: 3000 });
      }
    } else if (data.status === 'downloading') {
      state.hasActiveDownloads = true;
      if (btns) {
        const shortLabel = formatCompactDownloadProgress(data.message);
        btns.forEach((b) => {
          b.disabled = true;
          if (b.classList.contains('ox-card-action-btn')) b.textContent = shortLabel;
        });
      }
    } else if (data.status === 'completed') {
      if (btns) {
        btns.forEach((b) => {
          b.disabled = true;
          if (b.classList.contains('ox-card-action-btn')) b.textContent = 'Tersimpan';
        });
        state.activeDownloadButtons.delete(ytId);
      }
      const isMine = Boolean(data.task_id && state.myDownloadTaskIds.has(data.task_id));
      if (isMine) state.myDownloadTaskIds.delete(data.task_id);
      showToast(`"${data.title}" berhasil diunduh dan siap diputar!`, 'success', { duration: 5000 });
      fetchServerLibrary().then(() => {
        if (isMine && !state.inRoom && !state.isPlaying && data.track) {
          handleUserPlayTrack(data.track, state.libraryTracks);
        }
      });
    } else if (data.status === 'failed') {
      if (btns) {
        btns.forEach((b) => {
          b.disabled = false;
          if (b.classList.contains('ox-card-action-btn')) b.textContent = 'Coba Lagi';
        });
        state.activeDownloadButtons.delete(ytId);
      }
      if (data.task_id) state.myDownloadTaskIds.delete(data.task_id);
      showToast(`Unduhan "${data.title}" gagal: ${data.message || 'Periksa yt-dlp'}`, 'error', {
        duration: 8500,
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

  function isPhoneLandscapeViewport() {
    return (
      window.innerWidth > window.innerHeight &&
      window.innerWidth >= 560 &&
      window.innerHeight <= 520
    );
  }

  function applyViewMode(mode) {
    const normalized =
      mode === 'mobile' || mode === 'tablet' || mode === 'desktop' ? mode : 'auto';
    state.viewMode = normalized;
    const isPhoneLand = isPhoneLandscapeViewport();
    const autoTablet = (normalized === 'mobile' || normalized === 'auto') && isPhoneLand;

    dom.body.classList.remove(
      'mobile',
      'desktop',
      'force-mobile',
      'force-desktop',
      'force-tablet',
      'auto-landscape-tablet'
    );

    let effectiveMode = normalized;
    if (normalized === 'desktop') {
      dom.body.classList.add('force-desktop');
      effectiveMode = 'desktop';
    } else if (normalized === 'tablet') {
      dom.body.classList.add('force-tablet');
      effectiveMode = 'tablet';
    } else if (autoTablet) {
      dom.body.classList.add('force-tablet', 'auto-landscape-tablet');
      effectiveMode = 'tablet';
    } else if (normalized === 'mobile') {
      dom.body.classList.add('force-mobile');
      effectiveMode = 'mobile';
    } else {
      effectiveMode =
        window.innerWidth < 768
          ? 'mobile'
          : window.innerWidth <= 1099
            ? 'tablet'
            : 'desktop';
    }

    // Bug #21: clear conflicting sidebar classes across layout modes
    if (dom.sidebar) {
      if (effectiveMode === 'tablet') {
        dom.sidebar.classList.remove('collapsed');
      } else {
        dom.sidebar.classList.remove('expanded-tablet');
      }
    }

    let labelText = 'Otomatis';
    if (normalized === 'desktop') labelText = 'Desktop';
    else if (normalized === 'tablet') labelText = 'Tablet';
    else if (normalized === 'mobile') labelText = autoTablet ? 'Ponsel (Auto-Tablet)' : 'Ponsel';
    else if (autoTablet) labelText = 'Otomatis (Tablet)';

    if (dom.iconViewDesktop) dom.iconViewDesktop.classList.toggle('hidden', effectiveMode !== 'desktop');
    if (dom.iconViewTablet) dom.iconViewTablet.classList.toggle('hidden', effectiveMode !== 'tablet');
    if (dom.iconViewMobile) dom.iconViewMobile.classList.toggle('hidden', effectiveMode !== 'mobile');

    if (dom.viewModeLabel) dom.viewModeLabel.textContent = labelText;
    if (dom.settingsViewValue) dom.settingsViewValue.textContent = labelText;

    if (dom.settingsViewModeGroup) {
      dom.settingsViewModeGroup.querySelectorAll('[data-view-mode]').forEach((btn) => {
        const active = btn.getAttribute('data-view-mode') === normalized;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
  }

  function initViewMode() {
    let savedMode = 'auto';
    try {
      const raw = localStorage.getItem(STORAGE_KEY_VIEW);
      if (raw === 'mobile' || raw === 'tablet' || raw === 'desktop' || raw === 'auto') {
        savedMode = raw;
      }
    } catch (_) {}
    applyViewMode(savedMode);
  }

  function syncSleepTimerUI() {
    const mins = state.sleepTimerMinutes || 0;
    const isActive = mins > 0;
    [dom.btnSleepTimer, dom.btnNpSleepTimer].forEach((btn) => {
      if (!btn) return;
      btn.classList.remove('hidden');
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.title = isActive ? `Sleep Timer: ${mins} menit` : 'Sleep Timer: Mati';
    });
    [dom.sleepTimerBadge, dom.npSleepTimerBadge].forEach((badge) => {
      if (!badge) return;
      if (isActive) {
        badge.textContent = `${mins}m`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    });
    if (dom.settingsSleepValue) dom.settingsSleepValue.textContent = isActive ? `${mins} menit` : 'Mati';
  }

  let lyricsStatusPollTimer = null;
  async function refreshLyricsLibraryStatus() {
    if (!dom.settingsLyricsSummary) return;
    try {
      const resp = await fetch('/api/v1/lyrics/status');
      if (!resp.ok) return;
      const s = await resp.json();
      const scanningTag = s.scanning ? ' · Memindai...' : '';
      dom.settingsLyricsSummary.textContent = `${s.has_lyrics || 0} ada · ${s.pending || 0} belum · ${s.no_lyrics || 0} tanpa lirik${scanningTag}`;
      if (dom.settingsLyricsAction) {
        dom.settingsLyricsAction.textContent = s.scanning ? 'Proses...' : 'Cek Ulang';
      }
      if (s.scanning && state.activeTab === 'pengaturan') {
        clearTimeout(lyricsStatusPollTimer);
        lyricsStatusPollTimer = setTimeout(refreshLyricsLibraryStatus, 3500);
      }
    } catch (_) {
      dom.settingsLyricsSummary.textContent = 'Status lirik belum tersedia.';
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
    if (typeof renderAccountUI === 'function') renderAccountUI();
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
        const isTabletNow =
          dom.body.classList.contains('force-tablet') ||
          (w >= 768 && w <= 1099 && state.viewMode === 'auto');
        if (isTabletNow) {
          dom.sidebar.classList.remove('collapsed');
          const isExp = dom.sidebar.classList.toggle('expanded-tablet');
          dom.btnSidebarToggle.setAttribute('aria-expanded', String(isExp));
        } else {
          dom.sidebar.classList.remove('expanded-tablet');
          const isCol = dom.sidebar.classList.toggle('collapsed');
          dom.btnSidebarToggle.setAttribute('aria-expanded', String(!isCol));
        }
      });
    }

    let logoTapCount = 0;
    let logoTapTimer = null;
    dom.brandHomeLink.addEventListener('click', (ev) => {
      ev.preventDefault();
      logoTapCount += 1;
      clearTimeout(logoTapTimer);
      if (logoTapCount >= 5) {
        logoTapCount = 0;
        openAdminModal();
        showToast('Pintu masuk Mode Admin dibuka.', 'info');
        return;
      }
      logoTapTimer = setTimeout(() => {
        logoTapCount = 0;
      }, 3000);
      switchTab('beranda');
    });

    if (dom.btnThemeToggle) {
      dom.btnThemeToggle.addEventListener('click', toggleTheme);
    }

    if (dom.settingsViewModeGroup) {
      dom.settingsViewModeGroup.querySelectorAll('[data-view-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-view-mode') || 'auto';
          try {
            localStorage.setItem(STORAGE_KEY_VIEW, next);
          } catch (_) {}
          applyViewMode(next);
        });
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
    window.__senandungApplyHomeFilter = applyHomeFilter;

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

    if (dom.btnCategoryPlayAll) {
      dom.btnCategoryPlayAll.addEventListener('click', () => {
        const list = state.filteredLibraryTracks.length ? state.filteredLibraryTracks : state.libraryTracks;
        if (list.length > 0) {
          handleUserPlayTrack(list[0], list);
        }
      });
    }

    if (dom.btnCategoryClear) {
      dom.btnCategoryClear.addEventListener('click', () => {
        clearActiveCategoryFilter();
      });
    }

    dom.btnClearBandFilter.addEventListener('click', () => {
      clearActiveCategoryFilter();
    });

    const clearHistoryAction = async () => {
      state.playHistory = [];
      if (isAccountLoggedIn()) {
        try {
          await authFetch('/api/v1/me/history', { method: 'DELETE' });
        } catch (_) {}
      } else {
        try {
          localStorage.removeItem(STORAGE_KEY_GUEST_HISTORY);
        } catch (_) {}
      }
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
          refreshLyricsLibraryStatus();
          showToast('Pustaka folder musik selesai dipindai ulang.', 'success');
        });
      });
    }
    if (dom.btnSettingsLyricsBackfill) {
      dom.btnSettingsLyricsBackfill.addEventListener('click', async () => {
        try {
          const resp = await fetch('/api/v1/lyrics/backfill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reset_failed: true })
          });
          if (!resp.ok) {
            showToast('Gagal memulai pengecekan ulang lirik.', 'error');
            return;
          }
          const data = await resp.json();
          showToast(
            data.started
              ? 'Pengecekan ulang lirik dimulai di background.'
              : 'Pengecekan lirik sedang berjalan di background.',
            'info'
          );
          refreshLyricsLibraryStatus();
        } catch (_) {
          showToast('Tidak dapat terhubung ke server untuk cek lirik.', 'error');
        }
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

    if (dom.btnToggleBatchSelect) {
      dom.btnToggleBatchSelect.addEventListener('click', () => {
        setBatchSelectMode(!state.batchSelectMode);
      });
    }
    if (dom.btnBatchSelectAll) {
      dom.btnBatchSelectAll.addEventListener('click', () => {
        const visible = state.filteredLibraryTracks || [];
        const allChecked = visible.length > 0 && visible.every((t) => state.batchSelectedIds.has(t.id));
        if (allChecked) state.batchSelectedIds.clear();
        else visible.forEach((t) => state.batchSelectedIds.add(t.id));
        renderHomeAllSongsSection();
      });
    }
    if (dom.btnBatchCancel) {
      dom.btnBatchCancel.addEventListener('click', () => setBatchSelectMode(false));
    }
    if (dom.btnBatchAddToPlaylist) {
      dom.btnBatchAddToPlaylist.addEventListener('click', () => {
        const chosen = state.libraryTracks.filter((t) => state.batchSelectedIds.has(t.id));
        if (!chosen.length) return;
        openPlaylistPickerModal(chosen);
      });
    }

    if (dom.btnPlaylistAddMany) {
      dom.btnPlaylistAddMany.addEventListener('click', openPlaylistAddManyModal);
    }

    // Account modal bindings
    if (dom.btnOpenAccountModal) {
      dom.btnOpenAccountModal.addEventListener('click', () => openAccountModal('login'));
    }
    if (dom.btnCloseAccountModal) {
      dom.btnCloseAccountModal.addEventListener('click', closeAccountModal);
    }
    if (dom.btnAccountStayGuest) {
      dom.btnAccountStayGuest.addEventListener('click', closeAccountModal);
    }
    if (dom.accountModalBackdrop) {
      dom.accountModalBackdrop.addEventListener('click', (ev) => {
        if (ev.target === dom.accountModalBackdrop) closeAccountModal();
      });
    }
    if (dom.btnAuthTabLogin) {
      dom.btnAuthTabLogin.addEventListener('click', () => {
        state.authModalMode = 'login';
        showAccountFeedback('');
        syncAccountAuthTabUI();
      });
    }
    if (dom.btnAuthTabRegister) {
      dom.btnAuthTabRegister.addEventListener('click', () => {
        state.authModalMode = 'register';
        showAccountFeedback('');
        syncAccountAuthTabUI();
      });
    }
    if (dom.accountAuthForm) {
      dom.accountAuthForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        showAccountFeedback('');
        const username = (dom.accountUsernameInput.value || '').trim();
        const pin = (dom.accountPinInput.value || '').trim();
        if (!/^[a-zA-Z0-9._-]{3,24}$/.test(username)) {
          showAccountFeedback('Username 3-24 karakter (huruf, angka, titik, garis bawah, strip).', false);
          return;
        }
        if (!/^\d{6}$/.test(pin)) {
          showAccountFeedback('PIN akun wajib tepat 6 digit angka.', false);
          return;
        }
        const isReg = state.authModalMode === 'register';
        const url = isReg ? '/api/v1/auth/register' : '/api/v1/auth/login';
        try {
          const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, pin })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            showAccountFeedback(data.error || 'Gagal autentikasi akun.', false);
            return;
          }
          dom.accountAuthForm.reset();
          saveAccountSessionLocal(data.token, data.username, data.username_display);
          await Promise.all([loadCustomPlaylists(), loadHistoryFromStorage()]);
          renderAccountUI();
          if (data.legacy_imported) {
            showAccountFeedback('Akun dibuat dan playlist lama server otomatis dipindahkan ke akun pertama ini.', true);
          } else if (hasGuestDataToMerge()) {
            showAccountFeedback('Berhasil masuk! Data lokal Guest ditemukan. Klik "Gabungkan Data Guest" bila ingin menyatukannya.', false, true);
          } else {
            showAccountFeedback(`Berhasil masuk sebagai ${data.username_display || data.username}.`, true);
          }
          showToast(
            isReg ? `Akun ${data.username_display || data.username} aktif.` : `Selamat datang, ${data.username_display || data.username}!`,
            'success'
          );
        } catch (err) {
          showAccountFeedback(`Kesalahan jaringan: ${err.message}`, false);
        }
      });
    }
    if (dom.btnAccountMergeGuest) {
      dom.btnAccountMergeGuest.addEventListener('click', mergeGuestDataIntoAccount);
    }
    if (dom.btnAccountLogout) {
      dom.btnAccountLogout.addEventListener('click', async () => {
        if (state.authSessionToken) {
          try {
            await fetch('/api/v1/auth/logout', {
              method: 'POST',
              headers: { 'X-Session-Token': state.authSessionToken }
            });
          } catch (_) {}
        }
        clearAccountSessionLocal();
        closeAccountModal();
        showToast('Keluar dari akun. Anda kembali ke Mode Guest lokal.', 'info');
      });
    }

    // Admin registration lock toggle
    if (dom.btnAdminToggleRegistration) {
      dom.btnAdminToggleRegistration.addEventListener('click', async () => {
        const nextOpen = !state.authRegistrationOpen;
        const resp = await adminFetch('/api/v1/admin/registration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ registration_open: nextOpen })
        });
        if (!resp) return;
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          showAdminFeedback(data.error || 'Gagal mengubah status pendaftaran.', false);
          return;
        }
        state.authRegistrationOpen = Boolean(data.registration_open);
        syncAdminRegistrationToggleUI();
        showAdminFeedback(
          state.authRegistrationOpen
            ? 'Pendaftaran akun baru dibuka.'
            : 'Pendaftaran akun baru dikunci oleh Admin.',
          true
        );
      });
    }

    // Modal 10: Playlist picker
    if (dom.btnClosePlaylistPicker) dom.btnClosePlaylistPicker.addEventListener('click', closePlaylistPickerModal);
    if (dom.btnCancelPlaylistPicker) dom.btnCancelPlaylistPicker.addEventListener('click', closePlaylistPickerModal);
    if (dom.playlistPickerModal) {
      dom.playlistPickerModal.addEventListener('click', (ev) => {
        if (ev.target === dom.playlistPickerModal) closePlaylistPickerModal();
      });
    }
    if (dom.playlistPickerNewForm) {
      dom.playlistPickerNewForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const clean = (dom.playlistPickerNewName.value || '').trim();
        if (!clean) return;
        const ok = await ensurePlaylistExists(clean);
        if (ok) {
          state.pickerSelectedNames.add(clean);
          dom.playlistPickerNewName.value = '';
          renderPlaylistPickerList();
        }
      });
    }
    if (dom.btnConfirmPlaylistPicker) {
      dom.btnConfirmPlaylistPicker.addEventListener('click', async () => {
        const targets = Array.from(state.pickerSelectedNames);
        const tracks = state.pickerTargetTracks.slice();
        if (!targets.length) {
          showToast('Pilih minimal satu playlist tujuan.', 'info');
          return;
        }
        let totalAdded = 0;
        for (const plName of targets) {
          totalAdded += await addTracksBatchToPlaylist(plName, tracks);
        }
        closePlaylistPickerModal();
        if (state.batchSelectMode) setBatchSelectMode(false);
        if (totalAdded > 0) {
          showToast(`${totalAdded} entri lagu ditambahkan ke ${targets.length} playlist.`, 'success');
        } else {
          showToast('Semua lagu yang dipilih sudah ada di playlist tersebut.', 'info');
        }
      });
    }

    // Modal 11: Add many tracks into active playlist
    if (dom.btnClosePlaylistAddMany) dom.btnClosePlaylistAddMany.addEventListener('click', closePlaylistAddManyModal);
    if (dom.btnCancelPlaylistAddMany) dom.btnCancelPlaylistAddMany.addEventListener('click', closePlaylistAddManyModal);
    if (dom.playlistAddManyModal) {
      dom.playlistAddManyModal.addEventListener('click', (ev) => {
        if (ev.target === dom.playlistAddManyModal) closePlaylistAddManyModal();
      });
    }
    if (dom.playlistAddManySearch) {
      dom.playlistAddManySearch.addEventListener('input', () => {
        renderPlaylistAddManyList(dom.playlistAddManySearch.value);
      });
    }
    if (dom.btnAddManySelectAll) {
      dom.btnAddManySelectAll.addEventListener('click', () => {
        const plName = state.activeCustomPlaylistName || 'Favorit';
        const existingIds = new Set((state.customPlaylists[plName] || []).map((t) => t.id));
        const kw = (dom.playlistAddManySearch ? dom.playlistAddManySearch.value : '').trim().toLowerCase();
        const addable = state.libraryTracks.filter((tr) => {
          if (existingIds.has(tr.id)) return false;
          if (!kw) return true;
          return (tr.title || '').toLowerCase().includes(kw) || (tr.artist || '').toLowerCase().includes(kw);
        });
        const allChecked = addable.length > 0 && addable.every((t) => state.addManySelectedIds.has(t.id));
        if (allChecked) addable.forEach((t) => state.addManySelectedIds.delete(t.id));
        else addable.forEach((t) => state.addManySelectedIds.add(t.id));
        renderPlaylistAddManyList(dom.playlistAddManySearch ? dom.playlistAddManySearch.value : '');
      });
    }
    if (dom.btnConfirmPlaylistAddMany) {
      dom.btnConfirmPlaylistAddMany.addEventListener('click', async () => {
        const plName = state.activeCustomPlaylistName || 'Favorit';
        const tracks = state.libraryTracks.filter((t) => state.addManySelectedIds.has(t.id));
        const added = await addTracksBatchToPlaylist(plName, tracks);
        closePlaylistAddManyModal();
        if (added > 0) {
          showToast(`${added} lagu berhasil ditambahkan ke "${plName}".`, 'success');
        } else {
          showToast('Tidak ada lagu baru untuk ditambahkan.', 'info');
        }
      });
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
        if (state.inRoom) {
          const roomTrack = state.roomPlaylist[state.roomTrackIndex];
          if (roomTrack) {
            sendWsAction({
              action: 'play',
              track_index: state.roomTrackIndex,
              seek_position_sec: 0
            });
            playTrackDirectly(roomTrack, 0);
          } else {
            showToast('Antrean Live Room masih kosong. Tambahkan lagu terlebih dahulu.', 'info');
          }
          return;
        }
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

    const seekByClientX = (clientX) => {
      if (!state.audioEl.duration || !Number.isFinite(state.audioEl.duration)) return;
      const rect = dom.progressRail.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const seekSec = ratio * state.audioEl.duration;
      state.audioEl.currentTime = seekSec;
      if (state.inRoom) {
        sendWsAction({ action: 'seek', seek_position_sec: seekSec });
      }
    };
    dom.progressRail.addEventListener('click', (ev) => seekByClientX(ev.clientX));
    dom.progressRail.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'touch') seekByClientX(ev.clientX);
    });
    // Bug #23: accessible keyboard seeking on progress slider
    dom.progressRail.addEventListener('keydown', (ev) => {
      if (!state.audioEl.duration || !Number.isFinite(state.audioEl.duration)) return;
      const dur = state.audioEl.duration;
      let nextSec = null;
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
        nextSec = Math.max(0, (state.audioEl.currentTime || 0) - 5);
      } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
        nextSec = Math.min(dur, (state.audioEl.currentTime || 0) + 5);
      } else if (ev.key === 'Home') {
        nextSec = 0;
      } else if (ev.key === 'End') {
        nextSec = Math.max(0, dur - 0.5);
      }
      if (nextSec !== null) {
        ev.preventDefault();
        state.audioEl.currentTime = nextSec;
        dom.progressRail.setAttribute('aria-valuenow', String(Math.round((nextSec / dur) * 100)));
        if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: nextSec });
      }
    });

    if (dom.btnSleepTimer) dom.btnSleepTimer.addEventListener('click', cycleSleepTimer);
    if (dom.btnNpSleepTimer) dom.btnNpSleepTimer.addEventListener('click', cycleSleepTimer);
    if (dom.btnSettingsSleepTimer) dom.btnSettingsSleepTimer.addEventListener('click', cycleSleepTimer);
    window.addEventListener('resize', () => updateMobileTabbarIndicator(true));
    window.addEventListener('orientationchange', () => setTimeout(() => updateMobileTabbarIndicator(true), 80));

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

    const handleViewportLayoutChange = () => {
      applyViewMode(state.viewMode);
      if (state.tourState && state.tourState.active && typeof window.__senandungRepositionTour === 'function') {
        window.__senandungRepositionTour();
      }
    };
    window.addEventListener('resize', handleViewportLayoutChange);
    window.addEventListener('orientationchange', () => {
      setTimeout(handleViewportLayoutChange, 120);
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (state.tourState && state.tourState.active && typeof window.__senandungCloseTour === 'function') {
          window.__senandungCloseTour();
          return;
        }
        if (dom.updateGuideModal && !dom.updateGuideModal.classList.contains('hidden')) {
          if (typeof window.__senandungCloseUpdateGuide === 'function') {
            window.__senandungCloseUpdateGuide();
          } else {
            dom.updateGuideModal.classList.add('hidden');
          }
          return;
        }
        if (dom.lyricsSourcesModal && !dom.lyricsSourcesModal.classList.contains('hidden')) {
          if (typeof window.__senandungCloseLyricsSources === 'function') {
            window.__senandungCloseLyricsSources();
          } else {
            dom.lyricsSourcesModal.classList.add('hidden');
          }
          return;
        }
        if (state.downloadPanelOpen && typeof window.__senandungCloseDlQueue === 'function') {
          window.__senandungCloseDlQueue();
          return;
        }
        if (dom.trackActionSheet && !dom.trackActionSheet.classList.contains('hidden')) {
          closeTrackActionSheet();
        }
        if (!dom.deviceModalBackdrop.classList.contains('hidden')) closeDeviceModal();
        if (!dom.roomModalBackdrop.classList.contains('hidden')) closeRoomModal();
        if (dom.adminModalBackdrop && !dom.adminModalBackdrop.classList.contains('hidden')) {
          closeAdminModal();
        }
        if (dom.npModal && !dom.npModal.classList.contains('hidden')) {
          if (
            typeof window.__senandungIsMobileFocusLayout === 'function' &&
            window.__senandungIsMobileFocusLayout() &&
            state.npDrawerOpen &&
            typeof window.__senandungCollapseNpDrawer === 'function'
          ) {
            window.__senandungCollapseNpDrawer();
            return;
          }
          if (typeof window.__senandungCloseNpModal === 'function') {
            window.__senandungCloseNpModal();
          } else {
            dom.npModal.classList.add('hidden');
            document.body.style.overflow = '';
          }
          return;
        }
        if (dom.roomAddMusicModal && !dom.roomAddMusicModal.classList.contains('hidden')) {
          dom.roomAddMusicModal.classList.add('hidden');
        }
        if (dom.accountModalBackdrop && !dom.accountModalBackdrop.classList.contains('hidden')) {
          closeAccountModal();
          return;
        }
        if (dom.playlistPickerModal && !dom.playlistPickerModal.classList.contains('hidden')) {
          closePlaylistPickerModal();
          return;
        }
        if (dom.playlistAddManyModal && !dom.playlistAddManyModal.classList.contains('hidden')) {
          closePlaylistAddManyModal();
          return;
        }
        if (state.batchSelectMode) {
          setBatchSelectMode(false);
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
      const audio = state.audioEl;
      if (!state.inRoom || !audio || audio.paused || audio.seeking || audio.readyState < 3 || !state.roomSyncAnchor) {
        return;
      }
      const anchor = state.roomSyncAnchor;
      if (state.loadedTrackId !== anchor.trackId) return;
      const serverNow = Date.now() + (state.ntpOffsetMs || 0);
      let expectedSec = anchor.seekPositionSec + Math.max(0, (serverNow - anchor.playTimestamp) / 1000);
      if (Number.isFinite(audio.duration) && audio.duration > 0.5) {
        expectedSec = Math.min(expectedSec, audio.duration - 0.3);
      }
      if (!Number.isFinite(expectedSec)) return;
      const actualSec = audio.currentTime || 0;
      const driftSec = expectedSec - actualSec;
      const absDrift = Math.abs(driftSec);

      try {
        if (absDrift < 0.15) {
          if (audio.playbackRate !== 1.0) audio.playbackRate = 1.0;
        } else if (absDrift <= 1.8) {
          if ('preservesPitch' in audio) audio.preservesPitch = true;
          audio.playbackRate = driftSec > 0 ? 1.015 : 0.985;
        } else if (Date.now() - state.lastHardSeekAtMs > 5000) {
          audio.playbackRate = 1.0;
          audio.currentTime = expectedSec;
          state.lastHardSeekAtMs = Date.now();
        }
      } catch (_) {}
    }, 2500);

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
            const detail = job.progress_detail || job.error || job.status || 'queued';
            labelSpan.textContent = detail;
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

    const closeDlBtn = document.getElementById('btn-close-dl-queue');
    const closeDlPanel = () => {
      if (!dlPanel || !dlBtn) return;
      dlPanel.classList.add('hidden');
      state.downloadPanelOpen = false;
      dlBtn.setAttribute('aria-expanded', 'false');
    };
    window.__senandungCloseDlQueue = closeDlPanel;

    if (dlBtn && dlPanel) {
      dlBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = dlPanel.classList.toggle('hidden');
        state.downloadPanelOpen = !isHidden;
        dlBtn.setAttribute('aria-expanded', String(!isHidden));
        if (!isHidden) refreshDownloadQueueUI();
      });
      if (closeDlBtn) {
        closeDlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          closeDlPanel();
        });
      }
      document.addEventListener('click', (e) => {
        if (!dlPanel.contains(e.target) && !dlBtn.contains(e.target)) {
          closeDlPanel();
        }
      });
    }

    setInterval(() => {
      if (state.activeTab === 'eksplorasi' && (state.downloadPanelOpen || state.hasActiveDownloads)) {
        refreshDownloadQueueUI();
      }
    }, 3000);
    refreshDownloadQueueUI();

    // Full-Screen Cinematic Now Playing Focus Stage + Synced Lyrics
    const playerTrigger = dom.playerNowTrigger;
    const btnOpenFocus = dom.btnOpenFocusView;
    const btnPlayerLyrics = dom.btnPlayerLyrics;
    const playerInnerBar = dom.playerBar ? dom.playerBar.querySelector('.ox-player-inner') : null;
    const npModal = dom.npModal;
    const btnCloseNp = document.getElementById('btn-close-np-modal');
    const btnNpLyricsQuick = document.getElementById('btn-np-lyrics-quick');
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
    const npTabLyrics = document.getElementById('btn-np-tab-lyrics');
    const npTabQueue = document.getElementById('btn-np-tab-queue');
    const npTabInfo = document.getElementById('btn-np-tab-info');
    const npPanelLyrics = document.getElementById('np-panel-lyrics');
    const npPanelQueue = document.getElementById('np-panel-queue');
    const npQueueList = document.getElementById('np-queue-list');
    const npQueueCount = document.getElementById('np-queue-count');
    const npDetailsPanel = document.getElementById('np-modal-details-panel');
    const npMeta = document.getElementById('np-modal-meta');
    const npLyricsInfo = document.getElementById('np-modal-lyrics');

    function isYoutubeArtworkUrl(artSrc) {
      if (!artSrc || artSrc.startsWith('data:image/svg+xml')) return false;
      return artSrc.includes('/api/v1/thumbnail/') || artSrc.includes('ytimg.com');
    }

    function applyArtworkLetterboxCrop(imgEl) {
      if (!imgEl) return;
      const src = imgEl.getAttribute('src') || imgEl.src || '';
      if (!isYoutubeArtworkUrl(src)) {
        imgEl.classList.remove('is-yt-letterbox');
        return;
      }
      const checkRatio = () => {
        if (!imgEl.naturalWidth || !imgEl.naturalHeight) return;
        const ratio = imgEl.naturalWidth / imgEl.naturalHeight;
        imgEl.classList.toggle('is-yt-letterbox', Math.abs(ratio - 4 / 3) <= 0.08);
      };
      if (imgEl.complete && imgEl.naturalWidth > 0) {
        checkRatio();
      } else {
        imgEl.addEventListener('load', checkRatio, { once: true });
      }
    }
    window.__senandungApplyArtworkCrop = applyArtworkLetterboxCrop;

    function clampRgbChannel(v) {
      return Math.max(0, Math.min(255, Math.round(v)));
    }

    function boostVividRgb(r, g, b) {
      const avg = (r + g + b) / 3;
      const sat = 1.28;
      let br = avg + (r - avg) * sat;
      let bg = avg + (g - avg) * sat;
      let bb = avg + (b - avg) * sat;
      const lum = 0.299 * br + 0.587 * bg + 0.114 * bb;
      if (lum < 72 && lum > 0) {
        const gain = 72 / lum;
        br *= gain; bg *= gain; bb *= gain;
      } else if (lum > 205) {
        const gain = 205 / lum;
        br *= gain; bg *= gain; bb *= gain;
      }
      return [clampRgbChannel(br), clampRgbChannel(bg), clampRgbChannel(bb)];
    }

    function resetAmbientColors() {
      if (npModal) {
        npModal.style.setProperty('--ox-np-ambient-rgb', '255, 78, 67');
        npModal.style.setProperty('--ox-np-ambient-2-rgb', '216, 106, 47');
      }
      document.documentElement.style.setProperty('--ox-home-ambient-rgb', '255, 78, 67');
    }

    function updateAmbientColorFromArt(imgEl) {
      if (!npModal || !imgEl) return;
      const src = imgEl.getAttribute('src') || '';
      if (!src || src.startsWith('data:image/svg+xml')) {
        resetAmbientColors();
        return;
      }
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(imgEl, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        const buckets = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 26 || lum > 232) continue;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const chroma = maxC - minC;
          if (chroma < 18) continue;
          const key = `${Math.floor(r / 32)},${Math.floor(g / 32)},${Math.floor(b / 32)}`;
          const prev = buckets.get(key) || { r: 0, g: 0, b: 0, weight: 0, count: 0 };
          prev.r += r;
          prev.g += g;
          prev.b += b;
          prev.count += 1;
          prev.weight += 1 + chroma / 90;
          buckets.set(key, prev);
        }

        const sorted = Array.from(buckets.values())
          .map((bk) => ({
            rgb: boostVividRgb(bk.r / bk.count, bk.g / bk.count, bk.b / bk.count),
            weight: bk.weight
          }))
          .sort((a, b) => b.weight - a.weight);

        if (sorted.length === 0) {
          resetAmbientColors();
          return;
        }
        const primary = sorted[0].rgb;
        let secondary = null;
        for (let i = 1; i < sorted.length; i += 1) {
          const cand = sorted[i].rgb;
          const dist = Math.hypot(cand[0] - primary[0], cand[1] - primary[1], cand[2] - primary[2]);
          if (dist >= 68) {
            secondary = cand;
            break;
          }
        }
        if (!secondary) {
          secondary = [
            clampRgbChannel(primary[0] * 0.72 + 216 * 0.28),
            clampRgbChannel(primary[1] * 0.65 + 106 * 0.35),
            clampRgbChannel(primary[2] * 0.78 + 47 * 0.22)
          ];
        }
        const rgb1 = `${primary[0]}, ${primary[1]}, ${primary[2]}`;
        const rgb2 = `${secondary[0]}, ${secondary[1]}, ${secondary[2]}`;
        npModal.style.setProperty('--ox-np-ambient-rgb', rgb1);
        npModal.style.setProperty('--ox-np-ambient-2-rgb', rgb2);
        document.documentElement.style.setProperty('--ox-home-ambient-rgb', rgb1);
      } catch (_) {
        resetAmbientColors();
      }
    }

    function switchNpSideTab(tab) {
      const next = tab === 'queue' || tab === 'info' ? tab : 'lyrics';
      state.npActiveTab = next;
      const isLyrics = next === 'lyrics';
      const isQueue = next === 'queue';
      const isInfo = next === 'info';

      if (npTabLyrics) {
        npTabLyrics.classList.toggle('active', isLyrics);
        npTabLyrics.setAttribute('aria-selected', String(isLyrics));
      }
      if (npTabQueue) {
        npTabQueue.classList.toggle('active', isQueue);
        npTabQueue.setAttribute('aria-selected', String(isQueue));
      }
      if (npTabInfo) {
        npTabInfo.classList.toggle('active', isInfo);
        npTabInfo.setAttribute('aria-selected', String(isInfo));
      }
      if (btnNpLyricsQuick) {
        btnNpLyricsQuick.setAttribute('aria-pressed', String(isLyrics));
        btnNpLyricsQuick.classList.toggle('active-mode', isLyrics);
      }
      if (npPanelLyrics) npPanelLyrics.classList.toggle('hidden', !isLyrics);
      if (npPanelQueue) npPanelQueue.classList.toggle('hidden', !isQueue);
      if (npDetailsPanel) npDetailsPanel.classList.toggle('hidden', !isInfo);

      if (isLyrics) {
        state.lyricsState.userScrollUntil = 0;
        if (dom.btnNpLyricsRecap) dom.btnNpLyricsRecap.classList.add('hidden');
        updateActiveLyricLine(true);
      }
      if (typeof window.__senandungSyncLyricsRaf === 'function') {
        window.__senandungSyncLyricsRaf();
      }
    }

    function setNpDrawerOpen(open, tab) {
      if (tab) {
        switchNpSideTab(tab);
      }
      const nextOpen = Boolean(open && isMobileFocusLayout());
      state.npDrawerOpen = nextOpen;
      if (dom.npStage) {
        dom.npStage.classList.toggle('is-drawer-open', nextOpen);
      }
      if (dom.btnNpDrawerHandle) {
        dom.btnNpDrawerHandle.setAttribute('aria-expanded', String(nextOpen));
      }
      if (typeof window.__senandungSyncLyricsRaf === 'function') {
        window.__senandungSyncLyricsRaf();
      }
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
        const durText = item.duration_sec > 0 ? ` · ${formatSeconds(item.duration_sec)}` : '';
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
            unlockAudioContextOnGesture();
            sendWsAction({ action: 'select_track', track_index: idx });
          } else {
            state.soloQueue = queue.slice();
            playSoloTrackAtIndex(idx);
          }
        });

        npQueueList.appendChild(rowBtn);
      });
    }

    function getActiveNpTrack() {
      return (
        state.currentTrack ||
        (state.inRoom ? state.roomPlaylist[state.roomTrackIndex] : state.soloQueue[state.soloTrackIndex]) ||
        state.libraryTracks.find((t) => t.id === state.loadedTrackId) ||
        null
      );
    }

    // Bug #12: lightweight tick updater bound to timeupdate (NO DOM queue/meta rebuild)
    function syncNpProgress() {
      if (!npModal || npModal.classList.contains('hidden')) return;
      const track = getActiveNpTrack();
      const effectiveDur = getEffectiveTrackDurationSec(track);
      const cur = state.audioEl ? state.audioEl.currentTime || 0 : 0;
      if (!state.isSeekingNp) {
        if (npCur) npCur.textContent = formatSeconds(cur);
        if (npDur) npDur.textContent = formatSeconds(effectiveDur);
        if (npSeek) {
          npSeek.value = effectiveDur > 0 ? String(Math.min(100, Math.round((cur / effectiveDur) * 100))) : '0';
        }
      }
      if (state.npActiveTab === 'lyrics' && (!isMobileFocusLayout() || state.npDrawerOpen)) {
        updateActiveLyricLine(false);
      }
    }

    function syncNpModal() {
      if (!npModal || npModal.classList.contains('hidden')) return;
      const track = getActiveNpTrack();
      const isPlaying = Boolean(state.audioEl && !state.audioEl.paused);
      const effectiveDur = getEffectiveTrackDurationSec(track);

      if (dom.npArtFrame) {
        dom.npArtFrame.classList.toggle('playing', isPlaying);
      }

      if (track) {
        const displayTitle = track.title || 'Tanpa Judul';
        const displayArtist = track.artist || 'Artis Tidak Diketahui';
        const artSrc = track.thumbnail_url || DEFAULT_ARTWORK_SVG;
        if (npTitle) npTitle.textContent = displayTitle;
        if (npArtist) npArtist.textContent = displayArtist;
        if (dom.npMiniTitle) dom.npMiniTitle.textContent = displayTitle;
        if (dom.npMiniArtist) dom.npMiniArtist.textContent = displayArtist;

        if (npArt) {
          if (npArt.getAttribute('src') !== artSrc) {
            npArt.crossOrigin = 'anonymous';
            npArt.onload = () => {
              applyArtworkLetterboxCrop(npArt);
              updateAmbientColorFromArt(npArt);
            };
            npArt.src = artSrc;
          }
          npArt.onerror = () => {
            npArt.src = DEFAULT_ARTWORK_SVG;
            npArt.classList.remove('is-yt-letterbox');
            resetAmbientColors();
          };
          applyArtworkLetterboxCrop(npArt);
          if (npArt.complete && npArt.naturalWidth > 0) updateAmbientColorFromArt(npArt);
        }
        if (dom.npMiniArt) {
          if (dom.npMiniArt.getAttribute('src') !== artSrc) {
            dom.npMiniArt.src = artSrc;
          }
          dom.npMiniArt.onerror = () => {
            dom.npMiniArt.src = DEFAULT_ARTWORK_SVG;
            dom.npMiniArt.classList.remove('is-yt-letterbox');
          };
          applyArtworkLetterboxCrop(dom.npMiniArt);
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
        if (state.lyricsState.trackId !== track.id) {
          state.lyricsState.forcedSource = 'auto';
          if (dom.npLyricsSourceSelect) dom.npLyricsSourceSelect.value = 'auto';
          fetchLyricsForTrack(track, { forceSource: 'auto' });
        }
        if (npLyricsInfo) {
          const lData = state.lyricsState.data;
          npLyricsInfo.textContent = lData && lData.source_label
            ? `Sumber lirik aktif: ${lData.source_label} (${lData.sync_type || 'none'})${lData.cached ? ' · tersimpan di cache' : ''}.`
            : `Sedang memuat atau mencari lirik sinkron untuk "${displayTitle}".`;
        }
      } else {
        if (npTitle) npTitle.textContent = 'Pilih lagu di Beranda';
        if (npArtist) npArtist.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo Aktif';
        if (dom.npMiniTitle) dom.npMiniTitle.textContent = 'Pilih lagu di Beranda';
        if (dom.npMiniArtist) dom.npMiniArtist.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo Aktif';
        if (npArt) {
          npArt.src = DEFAULT_ARTWORK_SVG;
          npArt.classList.remove('is-yt-letterbox');
        }
        if (dom.npMiniArt) {
          dom.npMiniArt.src = DEFAULT_ARTWORK_SVG;
          dom.npMiniArt.classList.remove('is-yt-letterbox');
        }
        resetAmbientColors();
        if (npMeta) npMeta.innerHTML = '';
        if (npLyricsInfo) npLyricsInfo.textContent = 'Pilih lagu untuk melihat detail teknis dan informasi lirik.';
        state.lyricsState.trackId = null;
        state.lyricsState.data = null;
        renderLyricsLines();
      }

      if (npMode) npMode.textContent = state.inRoom ? `Live Room: ${state.roomId}` : 'Mode Solo';
      if (npModeStatus) npModeStatus.textContent = getPlaybackModeLabel();
      if (npIconPlay && npIconPause) {
        npIconPlay.classList.toggle('hidden', isPlaying);
        npIconPause.classList.toggle('hidden', !isPlaying);
      }
      if (dom.npMiniIconPlay && dom.npMiniIconPause) {
        dom.npMiniIconPlay.classList.toggle('hidden', isPlaying);
        dom.npMiniIconPause.classList.toggle('hidden', !isPlaying);
      }

      syncNpProgress();

      if (npMuteBtn) npMuteBtn.classList.toggle('active-mode', Boolean(state.audioEl && state.audioEl.muted));
      if (npVolSlider && state.audioEl) npVolSlider.value = String(state.audioEl.volume);
      refreshLikeButtonState(track || null);
      updatePlaybackModeButtonsUI();
      renderNpQueueList(track || null);
    }

    let focusCloseTimer = null;
    function openFocusModal(initialTab, opts = {}) {
      if (!npModal) return;
      clearTimeout(focusCloseTimer);
      npModal.classList.remove('hidden', 'is-closing');
      document.body.style.overflow = 'hidden';
      if (btnPlayerLyrics) {
        btnPlayerLyrics.classList.add('is-active');
        btnPlayerLyrics.setAttribute('aria-pressed', 'true');
      }
      const nextTab = initialTab || state.npActiveTab || 'lyrics';
      const shouldOpenDrawer = Boolean(opts && opts.openDrawer);
      setNpDrawerOpen(shouldOpenDrawer, nextTab);
      syncNpModal();
      void npModal.offsetHeight;
      requestAnimationFrame(() => {
        npModal.classList.add('is-open');
      });
      if (btnCloseNp) btnCloseNp.focus();
    }

    function closeFocusModal() {
      if (!npModal || npModal.classList.contains('hidden')) return;
      clearTimeout(focusCloseTimer);
      setNpDrawerOpen(false);
      if (typeof window.__senandungStopLyricsRaf === 'function') {
        window.__senandungStopLyricsRaf();
      }
      npModal.classList.remove('is-open');
      npModal.classList.add('is-closing');
      document.body.style.overflow = '';
      if (btnPlayerLyrics) {
        btnPlayerLyrics.classList.remove('is-active');
        btnPlayerLyrics.setAttribute('aria-pressed', 'false');
      }
      const prefersReduced =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const finishClose = () => {
        npModal.classList.add('hidden');
        npModal.classList.remove('is-closing');
        if (btnOpenFocus) {
          btnOpenFocus.focus();
        } else if (playerTrigger) {
          playerTrigger.focus();
        }
      };
      if (prefersReduced) {
        finishClose();
      } else {
        focusCloseTimer = setTimeout(finishClose, 290);
      }
    }

    window.__senandungSyncNpModal = syncNpModal;
    window.__senandungSyncNpProgress = syncNpProgress;
    window.__senandungCloseNpModal = closeFocusModal;
    window.__senandungOpenFocusModal = openFocusModal;
    window.__senandungCollapseNpDrawer = () => setNpDrawerOpen(false);
    window.__senandungIsMobileFocusLayout = isMobileFocusLayout;

    if (playerTrigger && npModal) {
      playerTrigger.addEventListener('click', () => openFocusModal('lyrics', { openDrawer: false }));
      playerTrigger.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openFocusModal('lyrics', { openDrawer: false });
        }
      });
    }
    if (btnOpenFocus && npModal) {
      btnOpenFocus.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openFocusModal('lyrics', { openDrawer: false });
      });
    }
    if (btnPlayerLyrics && npModal) {
      btnPlayerLyrics.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!npModal.classList.contains('hidden') && state.npActiveTab === 'lyrics' && (!isMobileFocusLayout() || state.npDrawerOpen)) {
          closeFocusModal();
        } else {
          openFocusModal('lyrics', { openDrawer: true });
        }
      });
    }
    if (btnNpLyricsQuick) {
      btnNpLyricsQuick.addEventListener('click', () => {
        if (isMobileFocusLayout()) {
          if (!state.npDrawerOpen) {
            setNpDrawerOpen(true, 'lyrics');
          } else if (state.npActiveTab === 'lyrics') {
            setNpDrawerOpen(false);
          } else {
            switchNpSideTab('lyrics');
          }
        } else {
          switchNpSideTab(state.npActiveTab === 'lyrics' ? 'queue' : 'lyrics');
        }
      });
    }
    if (playerInnerBar && npModal) {
      playerInnerBar.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('button, input, [role="slider"], #player-now-trigger')) {
          return;
        }
        openFocusModal('lyrics', { openDrawer: false });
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
    if (dom.btnNpMiniPlay && dom.btnPlayToggle) {
      dom.btnNpMiniPlay.addEventListener('click', () => {
        dom.btnPlayToggle.click();
        setTimeout(syncNpModal, 80);
      });
    }
    if (dom.btnNpDrawerHandle) {
      dom.btnNpDrawerHandle.addEventListener('click', () => setNpDrawerOpen(false));
    }
    if (dom.btnNpDrawerCollapse) {
      dom.btnNpDrawerCollapse.addEventListener('click', () => setNpDrawerOpen(false));
    }
    if (dom.btnNpExpandDetail && dom.npStage) {
      dom.btnNpExpandDetail.addEventListener('click', () => {
        state.npDetailExpanded = !state.npDetailExpanded;
        dom.npStage.classList.toggle('is-detail-expanded', state.npDetailExpanded);
        dom.btnNpExpandDetail.setAttribute('aria-pressed', String(state.npDetailExpanded));
      });
    }
    if (dom.npDrawerTriggerBar) {
      let startY = 0;
      dom.npDrawerTriggerBar.addEventListener('touchstart', (ev) => {
        if (ev.touches && ev.touches[0]) startY = ev.touches[0].clientY;
      }, { passive: true });
      dom.npDrawerTriggerBar.addEventListener('touchend', (ev) => {
        if (!isMobileFocusLayout() || !ev.changedTouches || !ev.changedTouches[0]) return;
        const deltaY = ev.changedTouches[0].clientY - startY;
        if (deltaY < -36 && !state.npDrawerOpen) {
          setNpDrawerOpen(true, state.npActiveTab || 'lyrics');
        }
      }, { passive: true });
    }
    if (dom.npMiniHeader) {
      let startY = 0;
      dom.npMiniHeader.addEventListener('touchstart', (ev) => {
        if (ev.touches && ev.touches[0]) startY = ev.touches[0].clientY;
      }, { passive: true });
      dom.npMiniHeader.addEventListener('touchend', (ev) => {
        if (!isMobileFocusLayout() || !ev.changedTouches || !ev.changedTouches[0]) return;
        const deltaY = ev.changedTouches[0].clientY - startY;
        if (deltaY > 36 && state.npDrawerOpen) {
          setNpDrawerOpen(false);
        }
      }, { passive: true });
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
        const activeTrack = getActiveNpTrack() || state.libraryTracks[0];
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
    // Bug #13: guard seeking state and commit WS seek only on change/release
    if (npSeek) {
      const commitNpSeek = () => {
        if (!state.audioEl || !Number.isFinite(state.audioEl.duration) || state.audioEl.duration <= 0) {
          state.isSeekingNp = false;
          return;
        }
        const target = (Number(npSeek.value) / 100) * state.audioEl.duration;
        state.audioEl.currentTime = target;
        if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: target });
        state.isSeekingNp = false;
        syncNpProgress();
      };
      npSeek.addEventListener('input', () => {
        state.isSeekingNp = true;
        const track = getActiveNpTrack();
        const dur = getEffectiveTrackDurationSec(track);
        if (dur > 0 && npCur) {
          npCur.textContent = formatSeconds((Number(npSeek.value) / 100) * dur);
        }
      });
      npSeek.addEventListener('change', commitNpSeek);
      npSeek.addEventListener('pointerup', () => {
        if (state.isSeekingNp) commitNpSeek();
      });
    }
    const handleBridgeTabClick = (tab) => {
      if (isMobileFocusLayout() && !state.npDrawerOpen) {
        setNpDrawerOpen(true, tab);
      } else {
        switchNpSideTab(tab);
      }
    };
    if (npTabLyrics) {
      npTabLyrics.addEventListener('click', () => handleBridgeTabClick('lyrics'));
    }
    if (npTabQueue) {
      npTabQueue.addEventListener('click', () => handleBridgeTabClick('queue'));
    }
    if (npTabInfo) {
      npTabInfo.addEventListener('click', () => handleBridgeTabClick('info'));
    }
    if (state.audioEl) {
      state.audioEl.addEventListener('timeupdate', syncNpProgress);
      state.audioEl.addEventListener('play', syncNpModal);
      state.audioEl.addEventListener('pause', syncNpModal);
    }
  }

  // ==========================================================================
  // 14. SYNCED LYRICS ENGINE, SETTINGS & 9-SOURCE MANAGER
  // ==========================================================================
  function loadLyricsTrackOffsets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LYRICS_TRACK_OFFSETS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveLyricsTrackOffsets() {
    try {
      const map = state.lyricsTrackOffsets || {};
      const keys = Object.keys(map);
      if (keys.length > 300) {
        const trimmed = {};
        keys.slice(keys.length - 300).forEach((k) => {
          trimmed[k] = map[k];
        });
        state.lyricsTrackOffsets = trimmed;
      }
      localStorage.setItem(STORAGE_KEY_LYRICS_TRACK_OFFSETS, JSON.stringify(state.lyricsTrackOffsets));
    } catch (_) {}
  }

  function getTrackLyricsOffsetMs(trackId) {
    if (!trackId || !state.lyricsTrackOffsets) return 0;
    const val = Math.round(Number(state.lyricsTrackOffsets[trackId]) || 0);
    return Math.max(-15000, Math.min(15000, val));
  }

  function getEffectiveLyricsOffsetMs(trackId) {
    return (Number(state.lyricsPrefs.offsetMs) || 0) + getTrackLyricsOffsetMs(trackId);
  }

  function setTrackLyricsOffsetMs(trackId, ms) {
    if (!trackId) return 0;
    const clamped = Math.max(-15000, Math.min(15000, Math.round(Number(ms) || 0)));
    if (!state.lyricsTrackOffsets || typeof state.lyricsTrackOffsets !== 'object') {
      state.lyricsTrackOffsets = {};
    }
    if (clamped === 0) {
      delete state.lyricsTrackOffsets[trackId];
    } else {
      state.lyricsTrackOffsets[trackId] = clamped;
    }
    saveLyricsTrackOffsets();
    syncLyricsSettingsUI();
    updateActiveLyricLine(false);
    return clamped;
  }

  function isMobileFocusLayout() {
    if (document.body.classList.contains('force-mobile')) return true;
    if (document.body.classList.contains('force-desktop') || document.body.classList.contains('force-tablet')) {
      return false;
    }
    return window.innerWidth <= 767;
  }

  function shouldRunLyricsRaf() {
    if (!dom.npModal || dom.npModal.classList.contains('hidden')) return false;
    if (state.npActiveTab !== 'lyrics') return false;
    if (!state.audioEl || state.audioEl.paused) return false;
    if (isMobileFocusLayout() && !state.npDrawerOpen) return false;
    return true;
  }

  function saveLyricsPrefs() {
    try {
      localStorage.setItem(STORAGE_KEY_LYRICS_PREFS, JSON.stringify(state.lyricsPrefs));
    } catch (_) {}
  }

  function formatOffsetMs(ms) {
    const val = Math.round(Number(ms) || 0);
    return `${val > 0 ? '+' : ''}${val}ms`;
  }

  function populateLyricsSourceDropdown() {
    if (!dom.npLyricsSourceSelect) return;
    const currentVal = state.lyricsState.forcedSource || 'auto';
    dom.npLyricsSourceSelect.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = 'Otomatis (Urutan Prioritas)';
    dom.npLyricsSourceSelect.appendChild(autoOpt);
    LYRICS_PROVIDERS.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      dom.npLyricsSourceSelect.appendChild(opt);
    });
    dom.npLyricsSourceSelect.value = currentVal;
  }

  function setSwitchUI(btn, visual, enabled) {
    if (btn) btn.setAttribute('aria-checked', String(Boolean(enabled)));
    if (visual) visual.classList.toggle('ox-switch--on', Boolean(enabled));
  }

  function syncLyricsSettingsUI() {
    const prefs = state.lyricsPrefs;
    setSwitchUI(dom.btnLyricsRomanize, dom.lyricsRomanizeSwitchVisual, prefs.romanize);
    setSwitchUI(dom.btnLyricsRomanizeOnly, dom.lyricsRomanizeOnlySwitchVisual, prefs.romanizeOnly);
    setSwitchUI(dom.btnLyricsTranslate, dom.lyricsTranslateSwitchVisual, prefs.translate);
    setSwitchUI(dom.btnLyricsBlur, dom.lyricsBlurSwitchVisual, prefs.blurInactive);
    setSwitchUI(dom.btnLyricsAnimate, dom.lyricsAnimateSwitchVisual, prefs.animateScale);
    setSwitchUI(dom.btnLyricsCapsActive, dom.lyricsCapsSwitchVisual, prefs.capsActiveWord);

    if (dom.selectLyricsTargetLang) dom.selectLyricsTargetLang.value = prefs.targetLang || 'id';
    if (dom.selectLyricsSize) dom.selectLyricsSize.value = prefs.size || 'normal';
    if (dom.selectLyricsAlign) dom.selectLyricsAlign.value = prefs.align || 'left';
    if (dom.lyricsOffsetValue) dom.lyricsOffsetValue.textContent = formatOffsetMs(prefs.offsetMs);

    const activeTrackId = state.lyricsState.trackId || (state.currentTrack && state.currentTrack.id);
    const effOff = getEffectiveLyricsOffsetMs(activeTrackId);
    const trackOff = getTrackLyricsOffsetMs(activeTrackId);
    if (dom.npOffsetLabel) {
      dom.npOffsetLabel.textContent = formatOffsetMs(effOff);
      dom.npOffsetLabel.classList.toggle('has-offset', trackOff !== 0 || effOff !== 0);
    }

    const activeCount = (prefs.sources || []).filter((s) => s.enabled).length;
    if (dom.settingsLyricsSourcesCount) {
      dom.settingsLyricsSourcesCount.textContent = `${activeCount} aktif`;
    }

    if (dom.btnNpLyricsRoma) {
      dom.btnNpLyricsRoma.setAttribute('aria-pressed', String(Boolean(prefs.romanize)));
      dom.btnNpLyricsRoma.classList.toggle('active', Boolean(prefs.romanize));
    }
    if (dom.btnNpLyricsTrans) {
      dom.btnNpLyricsTrans.setAttribute('aria-pressed', String(Boolean(prefs.translate)));
      dom.btnNpLyricsTrans.classList.toggle('active', Boolean(prefs.translate));
    }

    if (dom.npLyricsLines) {
      dom.npLyricsLines.classList.remove('size-small', 'size-normal', 'size-large');
      dom.npLyricsLines.classList.add(`size-${prefs.size || 'normal'}`);
      dom.npLyricsLines.classList.toggle('align-center', prefs.align === 'center');
      dom.npLyricsLines.classList.toggle('no-blur', !prefs.blurInactive);
      dom.npLyricsLines.classList.toggle('no-animate', !prefs.animateScale);
      dom.npLyricsLines.classList.toggle('caps-active-word', Boolean(prefs.capsActiveWord));
    }
  }

  function getEnabledSourceIds() {
    const enabled = (state.lyricsPrefs.sources || []).filter((s) => s.enabled).map((s) => s.id);
    return enabled.length > 0 ? enabled : LYRICS_PROVIDERS.map((p) => p.id);
  }

  async function fetchLyricsForTrack(track, opts = {}) {
    if (!track || !track.id) return;
    const seq = ++state.lyricsState.fetchSeq;
    const forceSource = opts.forceSource || state.lyricsState.forcedSource || 'auto';
    state.lyricsState.trackId = track.id;
    state.lyricsState.loading = true;
    state.lyricsState.activeIndex = -1;
    state.lyricsState.data = null;

    if (dom.npLyricsStatus) {
      dom.npLyricsStatus.textContent = forceSource === 'auto'
        ? 'Mencari lirik sinkron dari sumber prioritas...'
        : `Memuat lirik dari ${forceSource}...`;
    }
    if (dom.npLyricsLines) {
      dom.npLyricsLines.innerHTML = '<div class="ox-lyrics-empty">Memuat lirik lagu...</div>';
    }

    const params = new URLSearchParams();
    params.set('track_id', track.id);
    if (track.title) params.set('title', track.title);
    if (track.artist) params.set('artist', track.artist);
    const effDur = getEffectiveTrackDurationSec(track);
    if (effDur > 0) params.set('duration_sec', String(Math.round(effDur)));
    params.set('sources', getEnabledSourceIds().join(','));
    if (forceSource && forceSource !== 'auto') params.set('source', forceSource);
    if (opts.refresh) params.set('refresh', '1');

    try {
      const resp = await fetch(`/api/v1/lyrics?${params.toString()}`);
      if (seq !== state.lyricsState.fetchSeq) return;
      if (!resp.ok) {
        state.lyricsState.loading = false;
        if (dom.npLyricsStatus) dom.npLyricsStatus.textContent = 'Gagal memuat lirik dari server.';
        if (dom.npLyricsLines) dom.npLyricsLines.innerHTML = '<div class="ox-lyrics-empty">Server belum dapat memuat lirik saat ini.</div>';
        return;
      }
      const data = await resp.json();
      if (seq !== state.lyricsState.fetchSeq) return;
      state.lyricsState.loading = false;
      state.lyricsState.data = data;

      const syncLabel =
        data.sync_type === 'syllable' || data.sync_type === 'word'
          ? 'Kata/Suku Kata'
          : data.sync_type === 'line'
            ? 'Sinkron Baris'
            : data.sync_type === 'estimated'
              ? 'Estimasi Sinkron'
              : data.sync_type === 'plain'
                ? 'Teks Biasa'
                : 'Tidak Ditemukan';
      if (dom.npLyricsStatus) {
        dom.npLyricsStatus.textContent = data.source_id && data.source_id !== 'none'
          ? `${data.source_label || data.source_id} · ${syncLabel}${data.cached ? ' · Cache' : ''}`
          : 'Lirik belum tersedia di sumber aktif.';
      }
      const npLyricsInfo = document.getElementById('np-modal-lyrics');
      if (npLyricsInfo) {
        npLyricsInfo.textContent = data.source_id && data.source_id !== 'none'
          ? `Sumber lirik aktif: ${data.source_label || data.source_id} (${syncLabel})${data.cached ? ' · tersimpan di cache' : ''}.`
          : 'Lirik belum ditemukan pada sumber aktif. Coba ganti sumber di bawah tab Lirik atau aktifkan lebih banyak penyedia di Pengaturan.';
      }

      renderLyricsLines();
      syncLyricsSettingsUI();
      if (state.lyricsPrefs.romanize || state.lyricsPrefs.translate) {
        maybeEnrichLyricsTranslation();
      }
    } catch (_) {
      if (seq !== state.lyricsState.fetchSeq) return;
      state.lyricsState.loading = false;
      if (dom.npLyricsStatus) dom.npLyricsStatus.textContent = 'Tidak dapat terhubung ke layanan lirik.';
      if (dom.npLyricsLines) dom.npLyricsLines.innerHTML = '<div class="ox-lyrics-empty">Periksa koneksi jaringan atau tambahkan file .lrc lokal di samping audio.</div>';
    }
  }

  async function maybeEnrichLyricsTranslation() {
    const lData = state.lyricsState.data;
    if (!lData || !Array.isArray(lData.lines) || lData.lines.length === 0) return;
    const needRoma = Boolean(state.lyricsPrefs.romanize) && lData.lines.some((l) => !l.romanized);
    const needTrans = Boolean(state.lyricsPrefs.translate) && (
      lData._translatedLang !== state.lyricsPrefs.targetLang ||
      lData.lines.some((l) => !l.translated)
    );
    if (!needRoma && !needTrans) return;

    const reqId = ++state.lyricsState.translateReqId;
    const trackId = lData.track_id || state.lyricsState.trackId;
    const targetLang = state.lyricsPrefs.targetLang || 'id';

    try {
      const resp = await fetch('/api/v1/lyrics/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          track_id: trackId,
          target_lang: targetLang,
          lines: lData.lines.map((l) => l.text || ''),
          need_translation: needTrans,
          need_romanization: needRoma
        })
      });
      if (!resp.ok || reqId !== state.lyricsState.translateReqId) return;
      const result = await resp.json();
      if (reqId !== state.lyricsState.translateReqId || state.lyricsState.data !== lData) return;

      lData.lines.forEach((line, idx) => {
        if (needRoma && Array.isArray(result.romanizations) && result.romanizations[idx]) {
          line.romanized = result.romanizations[idx];
        }
        if (needTrans && Array.isArray(result.translations) && result.translations[idx]) {
          line.translated = result.translations[idx];
        }
      });
      lData._translatedLang = targetLang;
      renderLyricsLines(true);
    } catch (_) {}
  }

  function buildInterpolatedWordTokens(line, nextLine) {
    const text = (line.text || '').trim();
    if (!text) return [];
    const parts = text.split(/(\s+)/).filter((p) => p.length > 0);
    const wordsOnly = parts.filter((p) => p.trim().length > 0);
    if (wordsOnly.length === 0) return [];
    const startMs = Number(line.time_ms) || 0;
    const fallbackEnd = nextLine ? Math.max(startMs + 1200, Number(nextLine.time_ms) || startMs + 3200) : startMs + 3400;
    const endMs = line.end_ms && Number(line.end_ms) > startMs + 300 ? Number(line.end_ms) : fallbackEnd;
    const usable = Math.max(600, endMs - startMs);
    const totalWeight = wordsOnly.reduce((acc, w) => acc + Math.max(2, w.length), 0);
    let cursor = startMs;
    const out = [];
    parts.forEach((seg) => {
      if (seg.trim().length === 0) {
        out.push({ text: seg, isSpace: true, time_ms: cursor, end_ms: cursor });
      } else {
        const w = Math.max(2, seg.length);
        const span = Math.round(usable * (w / totalWeight));
        const tEnd = Math.min(endMs, cursor + Math.max(120, span));
        out.push({ text: seg, isSpace: false, time_ms: cursor, end_ms: tEnd });
        cursor = tEnd;
      }
    });
    return out;
  }

  function renderLyricsLines(preserveScroll) {
    if (!dom.npLyricsLines) return;
    const prevScroll = preserveScroll && dom.npLyricsScroll ? dom.npLyricsScroll.scrollTop : 0;
    const lData = state.lyricsState.data;
    dom.npLyricsLines.innerHTML = '';

    if (!lData || !Array.isArray(lData.lines) || lData.lines.length === 0) {
      if (lData && lData.plain_text) {
        lData.plain_text.split('\n').forEach((txt) => {
          const p = document.createElement('div');
          p.className = 'ox-lyric-line is-plain';
          p.textContent = txt.trim() || ' ';
          dom.npLyricsLines.appendChild(p);
        });
      } else {
        const empty = document.createElement('div');
        empty.className = 'ox-lyrics-empty';
        empty.textContent = state.lyricsState.trackId
          ? 'Lirik belum ditemukan. Coba pilih sumber lain pada menu di bawah atau tambahkan file .lrc lokal.'
          : 'Putar lagu terlebih dahulu untuk menampilkan lirik sinkron.';
        dom.npLyricsLines.appendChild(empty);
      }
      return;
    }

    const isSynced =
      lData.sync_type === 'line' ||
      lData.sync_type === 'estimated' ||
      lData.sync_type === 'word' ||
      lData.sync_type === 'syllable';
    const prefs = state.lyricsPrefs;

    lData.lines.forEach((line, idx) => {
      const btn = document.createElement(isSynced ? 'button' : 'div');
      if (isSynced) btn.type = 'button';
      btn.className = `ox-lyric-line${isSynced ? ' is-upcoming' : ' is-plain'}`;
      btn.dataset.index = String(idx);
      btn.dataset.timeMs = String(line.time_ms || 0);

      const mainSpan = document.createElement('span');
      mainSpan.className = 'ox-lyric-main-text';
      const showRomaOnly = Boolean(prefs.romanizeOnly && prefs.romanize && line.romanized);

      if (showRomaOnly) {
        mainSpan.textContent = line.romanized;
      } else if (Array.isArray(line.words) && line.words.length > 0 && isSynced) {
        line.words.forEach((w, wi) => {
          const wSpan = document.createElement('span');
          wSpan.className = 'ox-lyric-word';
          wSpan.dataset.wordTime = String(w.time_ms || 0);
          wSpan.dataset.wordEnd = String(w.end_ms || (line.words[wi + 1] ? line.words[wi + 1].time_ms : (line.end_ms || (w.time_ms || 0) + 450)));
          wSpan.textContent = w.text;
          mainSpan.appendChild(wSpan);
        });
      } else if (isSynced) {
        const interp = buildInterpolatedWordTokens(line, lData.lines[idx + 1]);
        if (interp.length > 0) {
          interp.forEach((tok) => {
            if (tok.isSpace) {
              mainSpan.appendChild(document.createTextNode(tok.text));
            } else {
              const wSpan = document.createElement('span');
              wSpan.className = 'ox-lyric-word';
              wSpan.dataset.wordTime = String(tok.time_ms);
              wSpan.dataset.wordEnd = String(tok.end_ms);
              wSpan.textContent = tok.text;
              mainSpan.appendChild(wSpan);
            }
          });
        } else {
          mainSpan.textContent = line.text || '♪';
        }
      } else {
        mainSpan.textContent = line.text || '♪';
      }
      btn.appendChild(mainSpan);

      if (prefs.romanize && !prefs.romanizeOnly && line.romanized && line.romanized.trim() !== (line.text || '').trim()) {
        const romaSpan = document.createElement('span');
        romaSpan.className = 'ox-lyric-roma';
        romaSpan.textContent = line.romanized;
        btn.appendChild(romaSpan);
      }
      if (prefs.translate && line.translated && line.translated.trim() !== (line.text || '').trim()) {
        const transSpan = document.createElement('span');
        transSpan.className = 'ox-lyric-trans';
        transSpan.textContent = line.translated;
        btn.appendChild(transSpan);
      }

      if (isSynced) {
        btn.addEventListener('click', () => {
          const effOff = getEffectiveLyricsOffsetMs(state.lyricsState.trackId);
          const targetSec = Math.max(0, ((line.time_ms || 0) - effOff) / 1000);
          if (state.audioEl) {
            try {
              state.audioEl.currentTime = targetSec;
            } catch (_) {}
            if (state.inRoom) sendWsAction({ action: 'seek', seek_position_sec: targetSec });
          }
          state.lyricsState.userScrollUntil = 0;
          if (dom.btnNpLyricsRecap) dom.btnNpLyricsRecap.classList.add('hidden');
          updateActiveLyricLine(true);
        });
      }
      dom.npLyricsLines.appendChild(btn);
    });

    if (preserveScroll && dom.npLyricsScroll) {
      dom.npLyricsScroll.scrollTop = prevScroll;
    }
    syncLyricsSettingsUI();
    updateActiveLyricLine(false);
  }

  function updateActiveLyricLine(forceCenter) {
    const lData = state.lyricsState.data;
    if (!dom.npLyricsLines || !lData || !Array.isArray(lData.lines) || lData.lines.length === 0) return;
    if (lData.sync_type === 'plain' || lData.sync_type === 'none') return;

    const effOff = getEffectiveLyricsOffsetMs(state.lyricsState.trackId);
    const curMs = (state.audioEl ? (state.audioEl.currentTime || 0) * 1000 : 0) + effOff;
    let activeIdx = -1;
    for (let i = 0; i < lData.lines.length; i += 1) {
      if ((lData.lines[i].time_ms || 0) <= curMs) {
        activeIdx = i;
      } else {
        break;
      }
    }

    const lineChanged = activeIdx !== state.lyricsState.activeIndex;
    state.lyricsState.activeIndex = activeIdx;

    const rows = dom.npLyricsLines.querySelectorAll('.ox-lyric-line');
    rows.forEach((row, idx) => {
      row.classList.toggle('is-active', idx === activeIdx);
      row.classList.toggle('is-passed', activeIdx >= 0 && idx < activeIdx);
      row.classList.toggle('is-upcoming', idx > activeIdx);
      const wordSpans = row.querySelectorAll('.ox-lyric-word');
      if (idx === activeIdx) {
        wordSpans.forEach((wEl) => {
          const wt = Number(wEl.dataset.wordTime) || 0;
          const we = Number(wEl.dataset.wordEnd) || wt + 450;
          const isSung = curMs >= we;
          const isCurrent = curMs >= wt && curMs < we;
          wEl.classList.toggle('is-sung', isSung);
          wEl.classList.toggle('is-current', isCurrent);
        });
      } else {
        wordSpans.forEach((wEl) => {
          wEl.classList.remove('is-current');
          wEl.classList.toggle('is-sung', activeIdx >= 0 && idx < activeIdx);
        });
      }
    });

    const canScroll = forceCenter || Date.now() >= state.lyricsState.userScrollUntil;
    if ((lineChanged || forceCenter) && activeIdx >= 0 && canScroll && dom.npLyricsScroll) {
      const targetRow = rows[activeIdx];
      if (targetRow) {
        const containerH = dom.npLyricsScroll.clientHeight || 300;
        const targetTop = Math.max(0, targetRow.offsetTop - containerH * 0.36 + targetRow.offsetHeight * 0.5);
        dom.npLyricsScroll.scrollTo({
          top: targetTop,
          behavior: 'smooth'
        });
      }
    }
  }

  function adjustLyricsOffset(deltaMs, reset) {
    if (reset) {
      state.lyricsPrefs.offsetMs = 0;
    } else {
      const next = (Number(state.lyricsPrefs.offsetMs) || 0) + deltaMs;
      state.lyricsPrefs.offsetMs = Math.max(-2000, Math.min(2000, next));
    }
    saveLyricsPrefs();
    syncLyricsSettingsUI();
    updateActiveLyricLine(false);
  }

  function adjustTrackLyricsOffset(deltaMs, reset) {
    const trackId = state.lyricsState.trackId || (state.currentTrack && state.currentTrack.id);
    if (!trackId) {
      adjustLyricsOffset(deltaMs, reset);
      return;
    }
    if (reset) {
      setTrackLyricsOffsetMs(trackId, 0);
      showToast('Offset lirik lagu ini direset ke 0ms.', 'info');
      return;
    }
    const next = getTrackLyricsOffsetMs(trackId) + deltaMs;
    setTrackLyricsOffsetMs(trackId, next);
  }

  function syncLyricsLineToCurrentAudio() {
    const trackId = state.lyricsState.trackId || (state.currentTrack && state.currentTrack.id);
    const lData = state.lyricsState.data;
    if (!trackId || !lData || !Array.isArray(lData.lines) || lData.lines.length === 0) {
      showToast('Belum ada lirik sinkron yang dapat dipaskan.', 'info');
      return;
    }
    if (lData.sync_type === 'plain' || lData.sync_type === 'none') {
      showToast('Lirik teks biasa belum memiliki cap waktu untuk dipaskan.', 'info');
      return;
    }

    const lines = lData.lines;
    const audioMs = (state.audioEl ? state.audioEl.currentTime || 0 : 0) * 1000;
    const globalMs = Number(state.lyricsPrefs.offsetMs) || 0;
    const curEffectiveMs = audioMs + getEffectiveLyricsOffsetMs(trackId);
    let targetIdx = 0;

    if (Date.now() < state.lyricsState.userScrollUntil && dom.npLyricsScroll && dom.npLyricsLines) {
      const focusY = dom.npLyricsScroll.scrollTop + (dom.npLyricsScroll.clientHeight || 300) * 0.36;
      const rows = dom.npLyricsLines.querySelectorAll('.ox-lyric-line');
      let bestDist = Infinity;
      rows.forEach((row, idx) => {
        const centerY = row.offsetTop + row.offsetHeight * 0.5;
        const dist = Math.abs(centerY - focusY);
        if (dist < bestDist) {
          bestDist = dist;
          targetIdx = idx;
        }
      });
    } else if (state.lyricsState.activeIndex < 0) {
      targetIdx = 0;
    } else {
      const act = state.lyricsState.activeIndex;
      const curLine = lines[act];
      const nextLine = lines[act + 1];
      if (nextLine && curLine && (nextLine.time_ms || 0) > (curLine.time_ms || 0)) {
        const gap = (nextLine.time_ms || 0) - (curLine.time_ms || 0);
        if (curEffectiveMs >= (curLine.time_ms || 0) + gap * 0.45) {
          targetIdx = act + 1;
        } else {
          targetIdx = act;
        }
      } else {
        targetIdx = act;
      }
    }

    const targetLine = lines[Math.max(0, Math.min(lines.length - 1, targetIdx))];
    const neededTrackOffset = Math.round((Number(targetLine.time_ms) || 0) - audioMs - globalMs);
    const clamped = setTrackLyricsOffsetMs(trackId, neededTrackOffset);
    state.lyricsState.userScrollUntil = 0;
    if (dom.btnNpLyricsRecap) dom.btnNpLyricsRecap.classList.add('hidden');
    updateActiveLyricLine(true);
    showToast(`Lirik dipaskan (${formatOffsetMs(clamped)}) untuk lagu ini.`, 'success');
  }

  function renderLyricsSourcesModal() {
    if (!dom.lyricsSourcesList) return;
    dom.lyricsSourcesList.innerHTML = '';
    const sources = state.lyricsPrefs.sources || [];
    sources.forEach((entry, idx) => {
      const meta = LYRICS_PROVIDERS.find((p) => p.id === entry.id);
      if (!meta) return;

      const row = document.createElement('div');
      row.className = `ox-source-row${entry.enabled ? '' : ' is-disabled'}`;
      row.setAttribute('role', 'listitem');

      const left = document.createElement('div');
      left.className = 'ox-source-meta';
      const rank = document.createElement('span');
      rank.className = 'ox-source-rank';
      rank.textContent = String(idx + 1);
      const txt = document.createElement('div');
      txt.className = 'ox-source-text';
      const name = document.createElement('span');
      name.className = 'ox-source-name';
      name.textContent = meta.label;
      const desc = document.createElement('span');
      desc.className = 'ox-source-desc';
      desc.textContent = meta.desc;
      txt.appendChild(name);
      txt.appendChild(desc);
      left.appendChild(rank);
      left.appendChild(txt);

      const ctrls = document.createElement('div');
      ctrls.className = 'ox-source-controls';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'ox-source-move-btn';
      upBtn.setAttribute('aria-label', `Naikkan prioritas ${meta.label}`);
      upBtn.textContent = '↑';
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', () => {
        if (idx === 0) return;
        const arr = state.lyricsPrefs.sources.slice();
        const tmp = arr[idx - 1];
        arr[idx - 1] = arr[idx];
        arr[idx] = tmp;
        state.lyricsPrefs.sources = arr;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsSourcesModal();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'ox-source-move-btn';
      downBtn.setAttribute('aria-label', `Turunkan prioritas ${meta.label}`);
      downBtn.textContent = '↓';
      downBtn.disabled = idx === sources.length - 1;
      downBtn.addEventListener('click', () => {
        if (idx >= sources.length - 1) return;
        const arr = state.lyricsPrefs.sources.slice();
        const tmp = arr[idx + 1];
        arr[idx + 1] = arr[idx];
        arr[idx] = tmp;
        state.lyricsPrefs.sources = arr;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsSourcesModal();
      });

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'ox-source-toggle-btn';
      toggleBtn.setAttribute('role', 'switch');
      toggleBtn.setAttribute('aria-checked', String(entry.enabled));
      toggleBtn.setAttribute('aria-label', `Aktifkan ${meta.label}`);
      const sw = document.createElement('span');
      sw.className = `ox-switch${entry.enabled ? ' ox-switch--on' : ''}`;
      sw.setAttribute('aria-hidden', 'true');
      toggleBtn.appendChild(sw);
      toggleBtn.addEventListener('click', () => {
        entry.enabled = !entry.enabled;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsSourcesModal();
      });

      ctrls.appendChild(upBtn);
      ctrls.appendChild(downBtn);
      ctrls.appendChild(toggleBtn);
      row.appendChild(left);
      row.appendChild(ctrls);
      dom.lyricsSourcesList.appendChild(row);
    });
  }

  function initLyricsControls() {
    populateLyricsSourceDropdown();
    syncLyricsSettingsUI();

    if (dom.btnLyricsRomanize) {
      dom.btnLyricsRomanize.addEventListener('click', () => {
        state.lyricsPrefs.romanize = !state.lyricsPrefs.romanize;
        if (!state.lyricsPrefs.romanize) state.lyricsPrefs.romanizeOnly = false;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsLines(true);
        if (state.lyricsPrefs.romanize) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.btnLyricsRomanizeOnly) {
      dom.btnLyricsRomanizeOnly.addEventListener('click', () => {
        state.lyricsPrefs.romanizeOnly = !state.lyricsPrefs.romanizeOnly;
        if (state.lyricsPrefs.romanizeOnly) state.lyricsPrefs.romanize = true;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsLines(true);
        if (state.lyricsPrefs.romanizeOnly) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.btnLyricsTranslate) {
      dom.btnLyricsTranslate.addEventListener('click', () => {
        state.lyricsPrefs.translate = !state.lyricsPrefs.translate;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsLines(true);
        if (state.lyricsPrefs.translate) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.selectLyricsTargetLang) {
      dom.selectLyricsTargetLang.addEventListener('change', () => {
        state.lyricsPrefs.targetLang = dom.selectLyricsTargetLang.value || 'id';
        saveLyricsPrefs();
        if (state.lyricsPrefs.translate) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.selectLyricsSize) {
      dom.selectLyricsSize.addEventListener('change', () => {
        state.lyricsPrefs.size = dom.selectLyricsSize.value || 'normal';
        saveLyricsPrefs();
        syncLyricsSettingsUI();
      });
    }
    if (dom.selectLyricsAlign) {
      dom.selectLyricsAlign.addEventListener('change', () => {
        state.lyricsPrefs.align = dom.selectLyricsAlign.value || 'left';
        saveLyricsPrefs();
        syncLyricsSettingsUI();
      });
    }
    if (dom.btnLyricsBlur) {
      dom.btnLyricsBlur.addEventListener('click', () => {
        state.lyricsPrefs.blurInactive = !state.lyricsPrefs.blurInactive;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
      });
    }
    if (dom.btnLyricsAnimate) {
      dom.btnLyricsAnimate.addEventListener('click', () => {
        state.lyricsPrefs.animateScale = !state.lyricsPrefs.animateScale;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
      });
    }
    if (dom.btnLyricsCapsActive) {
      dom.btnLyricsCapsActive.addEventListener('click', () => {
        state.lyricsPrefs.capsActiveWord = !state.lyricsPrefs.capsActiveWord;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
      });
    }
    if (state.audioEl) {
      const tickLyricsRaf = () => {
        if (!shouldRunLyricsRaf()) {
          stopLyricsRaf();
          return;
        }
        updateActiveLyricLine(false);
        state.lyricsState.rafId = requestAnimationFrame(tickLyricsRaf);
      };
      const startLyricsRaf = () => {
        if (state.lyricsState.rafId || !shouldRunLyricsRaf()) return;
        state.lyricsState.rafId = requestAnimationFrame(tickLyricsRaf);
      };
      const stopLyricsRaf = () => {
        if (state.lyricsState.rafId) {
          cancelAnimationFrame(state.lyricsState.rafId);
          state.lyricsState.rafId = null;
        }
      };
      const syncLyricsRafState = () => {
        if (shouldRunLyricsRaf()) startLyricsRaf();
        else stopLyricsRaf();
      };
      window.__senandungSyncLyricsRaf = syncLyricsRafState;
      window.__senandungStopLyricsRaf = stopLyricsRaf;
      state.audioEl.addEventListener('play', syncLyricsRafState);
      state.audioEl.addEventListener('pause', stopLyricsRaf);
      state.audioEl.addEventListener('ended', stopLyricsRaf);
      if (!state.audioEl.paused) syncLyricsRafState();
    }
    if (dom.btnLyricsOffsetDec) dom.btnLyricsOffsetDec.addEventListener('click', () => adjustLyricsOffset(-100, false));
    if (dom.btnLyricsOffsetInc) dom.btnLyricsOffsetInc.addEventListener('click', () => adjustLyricsOffset(100, false));
    if (dom.btnLyricsOffsetReset) dom.btnLyricsOffsetReset.addEventListener('click', () => adjustLyricsOffset(0, true));

    if (dom.btnNpLyricsRoma) {
      dom.btnNpLyricsRoma.addEventListener('click', () => {
        state.lyricsPrefs.romanize = !state.lyricsPrefs.romanize;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsLines(true);
        if (state.lyricsPrefs.romanize) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.btnNpLyricsTrans) {
      dom.btnNpLyricsTrans.addEventListener('click', () => {
        state.lyricsPrefs.translate = !state.lyricsPrefs.translate;
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsLines(true);
        if (state.lyricsPrefs.translate) maybeEnrichLyricsTranslation();
      });
    }
    if (dom.btnNpOffsetDec) dom.btnNpOffsetDec.addEventListener('click', () => adjustTrackLyricsOffset(-250, false));
    if (dom.btnNpOffsetInc) dom.btnNpOffsetInc.addEventListener('click', () => adjustTrackLyricsOffset(250, false));
    if (dom.npOffsetLabel) {
      dom.npOffsetLabel.addEventListener('click', () => {
        adjustTrackLyricsOffset(0, true);
      });
    }
    if (dom.btnNpSyncHere) {
      dom.btnNpSyncHere.addEventListener('click', () => {
        syncLyricsLineToCurrentAudio();
      });
    }
    if (dom.npLyricsSourceSelect) {
      dom.npLyricsSourceSelect.addEventListener('change', () => {
        const chosen = dom.npLyricsSourceSelect.value || 'auto';
        state.lyricsState.forcedSource = chosen;
        if (state.currentTrack) {
          fetchLyricsForTrack(state.currentTrack, { forceSource: chosen, refresh: true });
        }
      });
    }
    if (dom.btnNpOpenLyricsSettings) {
      dom.btnNpOpenLyricsSettings.addEventListener('click', () => {
        if (typeof window.__senandungCloseNpModal === 'function') window.__senandungCloseNpModal();
        switchTab('pengaturan');
        setTimeout(() => {
          const grp = document.getElementById('settings-lyrics-group');
          if (grp) grp.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      });
    }
    if (dom.npLyricsScroll) {
      const pauseAutoScroll = () => {
        state.lyricsState.userScrollUntil = Date.now() + 5000;
        if (dom.btnNpLyricsRecap && state.lyricsState.activeIndex >= 0) {
          dom.btnNpLyricsRecap.classList.remove('hidden');
        }
      };
      dom.npLyricsScroll.addEventListener('wheel', pauseAutoScroll, { passive: true });
      dom.npLyricsScroll.addEventListener('touchmove', pauseAutoScroll, { passive: true });
    }
    if (dom.btnNpLyricsRecap) {
      dom.btnNpLyricsRecap.addEventListener('click', () => {
        state.lyricsState.userScrollUntil = 0;
        dom.btnNpLyricsRecap.classList.add('hidden');
        updateActiveLyricLine(true);
      });
    }
  }

  function initLyricsSourcesModal() {
    const closeSourcesModal = () => {
      if (dom.lyricsSourcesModal) dom.lyricsSourcesModal.classList.add('hidden');
    };
    window.__senandungCloseLyricsSources = closeSourcesModal;
    if (dom.btnOpenLyricsSources) {
      dom.btnOpenLyricsSources.addEventListener('click', () => {
        renderLyricsSourcesModal();
        if (dom.lyricsSourcesModal) dom.lyricsSourcesModal.classList.remove('hidden');
      });
    }
    if (dom.btnCloseLyricsSources) dom.btnCloseLyricsSources.addEventListener('click', closeSourcesModal);
    if (dom.btnDoneLyricsSources) dom.btnDoneLyricsSources.addEventListener('click', closeSourcesModal);
    if (dom.lyricsSourcesModal) {
      dom.lyricsSourcesModal.addEventListener('click', (e) => {
        if (e.target === dom.lyricsSourcesModal) closeSourcesModal();
      });
    }
    if (dom.btnResetLyricsSources) {
      dom.btnResetLyricsSources.addEventListener('click', () => {
        state.lyricsPrefs.sources = LYRICS_PROVIDERS.map((p) => ({ id: p.id, enabled: true }));
        saveLyricsPrefs();
        syncLyricsSettingsUI();
        renderLyricsSourcesModal();
      });
    }
  }

  // ==========================================================================
  // 15. AUTO-UPDATE POPUP & HYBRID SMART TOUR (MAJOR/MINOR RULES)
  // ==========================================================================
  function parseSemver(ver) {
    const clean = String(ver || '').replace(/^v/i, '').trim();
    const parts = clean.split('.').map((n) => parseInt(n, 10));
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
    return [parts[0], parts[1], Number.isNaN(parts[2]) ? 0 : parts[2]];
  }

  function openUpdateGuideModal(mode) {
    if (!dom.updateGuideModal) return;
    const guide = APP_RELEASE_GUIDE;
    const isMajorOrFirst = mode === 'first_run' || mode === 'major';

    if (dom.updateGuideBadge) {
      dom.updateGuideBadge.textContent = mode === 'first_run'
        ? `Panduan Awal · v${guide.version}`
        : mode === 'major'
          ? `Pembaruan Besar · v${guide.version}`
          : mode === 'patch'
            ? `Perbaikan Bug · v${guide.version}`
            : `Pembaruan Minor · v${guide.version}`;
    }
    if (dom.updateGuideTitle) {
      dom.updateGuideTitle.textContent = mode === 'first_run'
        ? `Selamat datang di Senandung v${guide.version}`
        : guide.title;
    }
    if (dom.updateGuideSubtitle) {
      dom.updateGuideSubtitle.textContent = mode === 'first_run'
        ? 'Yuk kenali fitur utama pemutar musik, lirik sinkron, dan Live Room sebelum mulai.'
        : mode === 'major'
          ? 'Rilis besar membawa perubahan antarmuka. Ikuti panduan lengkap untuk memakai fitur terbaru.'
          : guide.subtitle;
    }
    if (dom.updateGuideChanges) {
      dom.updateGuideChanges.innerHTML = '';
      guide.changes.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'ox-guide-item';
        const strong = document.createElement('strong');
        strong.textContent = item.title;
        const span = document.createElement('span');
        span.textContent = item.desc;
        li.appendChild(strong);
        li.appendChild(span);
        dom.updateGuideChanges.appendChild(li);
      });
    }

    if (dom.btnGuideStartMinor) {
      dom.btnGuideStartMinor.classList.toggle('hidden', isMajorOrFirst);
    }
    if (dom.btnGuideStartFull) {
      dom.btnGuideStartFull.classList.toggle('ox-primary-btn', isMajorOrFirst);
      dom.btnGuideStartFull.classList.toggle('ox-pill-btn', !isMajorOrFirst);
    }
    if (dom.btnGuideDismiss) {
      dom.btnGuideDismiss.classList.toggle('hidden', mode === 'major');
    }

    dom.updateGuideModal.classList.remove('hidden');
  }

  function closeUpdateGuideModal(markSeen) {
    if (dom.updateGuideModal) dom.updateGuideModal.classList.add('hidden');
    if (markSeen) {
      try {
        localStorage.setItem(STORAGE_KEY_LAST_VERSION, APP_RELEASE_GUIDE.version);
      } catch (_) {}
    }
  }

  function findVisibleTourTarget(selector) {
    if (!selector) return null;
    const parts = String(selector).split(',').map((s) => s.trim()).filter(Boolean);
    for (let i = 0; i < parts.length; i += 1) {
      const matches = document.querySelectorAll(parts[i]);
      for (let j = 0; j < matches.length; j += 1) {
        const el = matches[j];
        const rect = el.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          const cs = window.getComputedStyle(el);
          if (cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0') {
            return el;
          }
        }
      }
    }
    return null;
  }

  function isFixedPositioned(el) {
    let node = el;
    while (node && node !== document.body && node !== document.documentElement) {
      const cs = window.getComputedStyle(node);
      if (cs.position === 'fixed') return true;
      node = node.parentElement;
    }
    return false;
  }

  function hideTourArrow() {
    if (dom.tourCardArrow) {
      dom.tourCardArrow.classList.add('hidden');
      dom.tourCardArrow.setAttribute('data-placement', 'none');
    }
  }

  function positionTourSpotlight() {
    if (!state.tourState.active || !dom.tourSpotlightOverlay || !dom.tourSpotlightRing || !dom.tourCoachmarkCard) return;
    const step = state.tourState.steps[state.tourState.index];
    if (!step) return;

    const target = findVisibleTourTarget(step.selector);
    const rect = target ? target.getBoundingClientRect() : null;
    const isVisible = Boolean(rect && rect.width > 0 && rect.height > 0);
    const forceCenter = !isVisible;

    dom.tourSpotlightOverlay.classList.toggle('is-centered', forceCenter);
    dom.tourCoachmarkCard.style.maxHeight = '';
    if (forceCenter) {
      dom.tourCoachmarkCard.style.left = '';
      dom.tourCoachmarkCard.style.top = '';
      hideTourArrow();
      return;
    }

    const pad = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rTop = Math.max(4, rect.top - pad);
    const rLeft = Math.max(4, rect.left - pad);
    const rWidth = Math.min(vw - 8 - rLeft, rect.width + pad * 2);
    const rHeight = Math.min(vh - 8 - rTop, rect.height + pad * 2);
    const rBottom = rTop + rHeight;

    dom.tourSpotlightRing.style.top = `${rTop}px`;
    dom.tourSpotlightRing.style.left = `${rLeft}px`;
    dom.tourSpotlightRing.style.width = `${rWidth}px`;
    dom.tourSpotlightRing.style.height = `${rHeight}px`;

    const cardW = Math.min(360, vw - 24);
    dom.tourCoachmarkCard.style.width = `${cardW}px`;
    const naturalCardH = dom.tourCoachmarkCard.offsetHeight || 190;
    const spaceAbove = Math.max(0, rTop - 12);
    const spaceBelow = Math.max(0, vh - rBottom - 12);
    const isBottomTarget = rTop > vh * 0.52;

    let leftPos = rLeft + rWidth / 2 - cardW / 2;
    leftPos = Math.max(12, Math.min(vw - cardW - 12, leftPos));

    const minClearance = step.protectTarget ? 150 : naturalCardH + 20;
    let placement = 'none';
    if (isBottomTarget || step.placement === 'above') {
      if (spaceAbove >= minClearance) placement = 'above';
      else if (spaceBelow >= minClearance) placement = 'below';
    } else if (step.placement === 'below') {
      if (spaceBelow >= minClearance) placement = 'below';
      else if (spaceAbove >= minClearance) placement = 'above';
    } else {
      if (spaceBelow >= naturalCardH + 14 && spaceBelow >= spaceAbove) placement = 'below';
      else if (spaceAbove >= minClearance) placement = 'above';
      else if (spaceBelow >= minClearance) placement = 'below';
    }

    if (placement === 'above') {
      const maxH = Math.max(140, spaceAbove - 12);
      dom.tourCoachmarkCard.style.maxHeight = `${maxH}px`;
      const effectiveCardH = Math.min(dom.tourCoachmarkCard.offsetHeight || naturalCardH, maxH);
      const topPos = Math.max(10, rTop - effectiveCardH - 12);
      dom.tourCoachmarkCard.style.left = `${leftPos}px`;
      dom.tourCoachmarkCard.style.top = `${topPos}px`;

      if (dom.tourCardArrow) {
        const targetCenterX = rLeft + rWidth / 2;
        const arrowX = Math.max(leftPos + 24, Math.min(leftPos + cardW - 24, targetCenterX));
        dom.tourCardArrow.classList.remove('hidden');
        dom.tourCardArrow.setAttribute('data-placement', 'below');
        dom.tourCardArrow.style.left = `${arrowX}px`;
        dom.tourCardArrow.style.top = `${topPos + effectiveCardH - 6}px`;
      }
      return;
    }

    if (placement === 'below') {
      const maxH = Math.max(140, spaceBelow - 12);
      dom.tourCoachmarkCard.style.maxHeight = `${maxH}px`;
      const topPos = Math.min(vh - 152, rBottom + 12);
      dom.tourCoachmarkCard.style.left = `${leftPos}px`;
      dom.tourCoachmarkCard.style.top = `${topPos}px`;

      if (dom.tourCardArrow) {
        const targetCenterX = rLeft + rWidth / 2;
        const arrowX = Math.max(leftPos + 24, Math.min(leftPos + cardW - 24, targetCenterX));
        dom.tourCardArrow.classList.remove('hidden');
        dom.tourCardArrow.setAttribute('data-placement', 'above');
        dom.tourCardArrow.style.left = `${arrowX}px`;
        dom.tourCardArrow.style.top = `${topPos - 6}px`;
      }
      return;
    }

    // Large non-protected section covering most of viewport: place card comfortably without arrow
    const maxH = Math.max(160, vh - 32);
    dom.tourCoachmarkCard.style.maxHeight = `${maxH}px`;
    const effectiveCardH = Math.min(dom.tourCoachmarkCard.offsetHeight || naturalCardH, maxH);
    const centeredTop = Math.max(16, Math.round((vh - effectiveCardH) / 2));
    dom.tourCoachmarkCard.style.left = `${leftPos}px`;
    dom.tourCoachmarkCard.style.top = `${centeredTop}px`;
    hideTourArrow();
  }

  function renderTourStep() {
    const { steps, index } = state.tourState;
    const step = steps[index];
    if (!step) {
      stopSmartTour();
      return;
    }
    if (step.tab && state.activeTab !== step.tab) {
      switchTab(step.tab);
    }
    if (dom.tourStepBadge) dom.tourStepBadge.textContent = `Langkah ${index + 1} dari ${steps.length}`;
    if (dom.tourStepTitle) dom.tourStepTitle.textContent = step.title;
    if (dom.tourStepBody) dom.tourStepBody.textContent = step.body;
    if (dom.btnTourPrev) dom.btnTourPrev.disabled = index === 0;
    if (dom.btnTourNext) dom.btnTourNext.textContent = index >= steps.length - 1 ? 'Selesai' : 'Lanjut';

    setTimeout(() => {
      const el = findVisibleTourTarget(step.selector);
      if (el && !isFixedPositioned(el) && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setTimeout(positionTourSpotlight, 180);
    }, 80);
  }

  function startSmartTour(steps) {
    if (!Array.isArray(steps) || steps.length === 0 || !dom.tourSpotlightOverlay) return;
    closeUpdateGuideModal(true);
    state.tourState = { active: true, steps, index: 0 };
    dom.tourSpotlightOverlay.classList.remove('hidden');
    renderTourStep();
  }

  function stopSmartTour() {
    state.tourState.active = false;
    hideTourArrow();
    if (dom.tourSpotlightOverlay) dom.tourSpotlightOverlay.classList.add('hidden');
    try {
      localStorage.setItem(STORAGE_KEY_LAST_VERSION, APP_RELEASE_GUIDE.version);
    } catch (_) {}
  }

  function checkVersionUpdateAndGuide() {
    let lastSeen = '';
    try {
      lastSeen = localStorage.getItem(STORAGE_KEY_LAST_VERSION) || '';
    } catch (_) {}
    if (!lastSeen) {
      openUpdateGuideModal('first_run');
      return;
    }
    if (lastSeen === APP_RELEASE_GUIDE.version) return;
    const prev = parseSemver(lastSeen);
    const curr = parseSemver(APP_RELEASE_GUIDE.version);
    if (!prev || !curr) {
      openUpdateGuideModal(APP_RELEASE_GUIDE.type === 'major' ? 'major' : 'minor');
      return;
    }
    if (curr[0] > prev[0]) {
      openUpdateGuideModal('major');
    } else if (curr[0] === prev[0] && curr[1] > prev[1]) {
      openUpdateGuideModal('minor');
    } else if (curr[0] === prev[0] && curr[1] === prev[1] && curr[2] > prev[2]) {
      openUpdateGuideModal('patch');
    }
  }

  function initUpdateGuideAndTour() {
    window.__senandungCloseTour = stopSmartTour;
    window.__senandungCloseUpdateGuide = () => closeUpdateGuideModal(true);
    window.__senandungRepositionTour = positionTourSpotlight;

    if (dom.btnGuideStartMinor) {
      dom.btnGuideStartMinor.addEventListener('click', () => startSmartTour(APP_RELEASE_GUIDE.minorTourSteps));
    }
    if (dom.btnGuideStartFull) {
      dom.btnGuideStartFull.addEventListener('click', () => startSmartTour(APP_RELEASE_GUIDE.fullTourSteps));
    }
    if (dom.btnGuideDismiss) {
      dom.btnGuideDismiss.addEventListener('click', () => closeUpdateGuideModal(true));
    }
    if (dom.btnCloseUpdateGuide) {
      dom.btnCloseUpdateGuide.addEventListener('click', () => closeUpdateGuideModal(true));
    }
    if (dom.btnOpenWhatsNew) {
      dom.btnOpenWhatsNew.addEventListener('click', () => openUpdateGuideModal(APP_RELEASE_GUIDE.type || 'minor'));
    }
    if (dom.btnReplayTutorial) {
      dom.btnReplayTutorial.addEventListener('click', () => startSmartTour(APP_RELEASE_GUIDE.fullTourSteps));
    }
    if (dom.btnTourSkip) dom.btnTourSkip.addEventListener('click', stopSmartTour);
    if (dom.btnTourPrev) {
      dom.btnTourPrev.addEventListener('click', () => {
        if (state.tourState.index > 0) {
          state.tourState.index -= 1;
          renderTourStep();
        }
      });
    }
    if (dom.btnTourNext) {
      dom.btnTourNext.addEventListener('click', () => {
        if (state.tourState.index >= state.tourState.steps.length - 1) {
          stopSmartTour();
        } else {
          state.tourState.index += 1;
          renderTourStep();
        }
      });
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
    initLyricsControls();
    initLyricsSourcesModal();
    initUpdateGuideAndTour();
    initRoomAddMusicModal();
    renderSettingsTab();
    syncSleepTimerUI();
    updateMobileTabbarIndicator(true);
    fetchServerHealth();
    fetchServerLibrary();
    fetchRoomsList();
    refreshLyricsLibraryStatus();
    fetchAuthStatus();
    restoreAuthSession();
    fetchAdminStatus().then(() => {
      restoreAdminSession();
      try {
        const params = new URLSearchParams(window.location.search);
        const hash = (window.location.hash || '').toLowerCase();
        if (params.get('admin') === '1' || hash === '#admin') {
          openAdminModal();
        }
      } catch (_) {}
    });
    try {
      const savedRoom = (localStorage.getItem(STORAGE_KEY_ACTIVE_ROOM) || '').trim();
      if (savedRoom) {
        enterLiveRoom(savedRoom);
      } else {
        connectWebSocket();
      }
    } catch (_) {
      connectWebSocket();
    }
    setTimeout(() => updateMobileTabbarIndicator(true), 120);
    setTimeout(checkVersionUpdateAndGuide, 350);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
