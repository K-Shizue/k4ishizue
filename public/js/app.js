'use strict';

// ── Config ────────────────────────────────────────────────────
// Saat development lokal, ganti BASE_URL ke http://localhost:3000
// Saat di Vercel, pakai '' (relative URL karena frontend & API satu domain)
const BASE_URL = '';

const GENRE_EMOJI = {
  'Pop': '🎵', 'R&B': '💜', 'Rock': '🎸', 'Indie': '🌿',
  'Hip-Hop': '🎤', 'Dangdut': '🥁', 'Jazz': '🎺', 'Lainnya': '🎶'
};
const GENRE_COLOR = {
  'Pop': '#3b1f6e', 'R&B': '#1a2f5e', 'Rock': '#5e1a1a',
  'Indie': '#1a3d2b', 'Hip-Hop': '#2d1a1a', 'Dangdut': '#3d2b1a',
  'Jazz': '#1a2d3d', 'Lainnya': '#252532'
};

// ── State ─────────────────────────────────────────────────────
let allSongs = [];
let filteredSongs = [];
let currentIndex = -1;
let isPlaying = false;
let currentGenre = 'Semua';
let currentSort = 'created_at';
let searchQuery = '';
let selectedFile = null;
let currentBoomboxUrl = '';

// ── Elements ──────────────────────────────────────────────────
const audio       = document.getElementById('audio-el');
const songsGrid   = document.getElementById('songs-grid');
const songCount   = document.getElementById('song-count');
const sectionTitle = document.getElementById('section-title');
const modalOverlay = document.getElementById('modal-overlay');
const toast       = document.getElementById('toast');

// Player
const pThumb    = document.getElementById('p-thumb');
const pTitle    = document.getElementById('p-title');
const pArtist   = document.getElementById('p-artist');
const pPlay     = document.getElementById('p-play');
const pPrev     = document.getElementById('p-prev');
const pNext     = document.getElementById('p-next');
const pFill     = document.getElementById('p-fill');
const pCur      = document.getElementById('p-cur');
const pDur      = document.getElementById('p-dur');
const pTrack    = document.getElementById('p-track');
const pMute     = document.getElementById('p-mute');
const volSlider = document.getElementById('vol-slider');
const pBoomboxBtn = document.getElementById('p-boombox-btn');

// Upload
const dropZone      = document.getElementById('drop-zone');
const fileInput     = document.getElementById('file-input');
const dropContent   = document.getElementById('drop-content');
const fileSelected  = document.getElementById('file-selected');
const fileNameTxt   = document.getElementById('file-name-txt');
const fileSizeTxt   = document.getElementById('file-size-txt');
const btnClearFile  = document.getElementById('btn-clear-file');
const inpTitle      = document.getElementById('inp-title');
const inpArtist     = document.getElementById('inp-artist');
const inpGenre      = document.getElementById('inp-genre');
const btnSubmit     = document.getElementById('btn-submit');
const uploadFormWrap  = document.getElementById('upload-form-wrap');
const uploadProgressWrap = document.getElementById('upload-progress-wrap');
const uploadSuccessWrap  = document.getElementById('upload-success-wrap');
const uploadBar       = document.getElementById('upload-bar');
const resultUrlText   = document.getElementById('result-url-text');
const resultSampCmd   = document.getElementById('result-samp-cmd');
const btnCopyResult   = document.getElementById('btn-copy-result');
const btnUploadAnother = document.getElementById('btn-upload-another');
const btnCloseSuccess = document.getElementById('btn-close-success');

// ── Fetch Songs ───────────────────────────────────────────────
async function fetchSongs() {
  songsGrid.innerHTML = `<div class="loading-state"><i class="ti ti-loader-2 spin"></i><span>Memuat lagu...</span></div>`;
  try {
    const params = new URLSearchParams({ sort: currentSort, limit: 100 });
    if (currentGenre !== 'Semua') params.set('genre', currentGenre);
    const res = await fetch(`${BASE_URL}/api/songs?${params}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    allSongs = json.data || [];
    applySearchFilter();
  } catch (err) {
    // Tampilkan data demo jika API belum tersambung
    allSongs = getDemoSongs();
    applySearchFilter();
    showToast('Mode demo — hubungkan ke Supabase untuk data nyata');
  }
}

function getDemoSongs() {
  return [
    { id: 'd1', title: 'Senja di Jakarta', artist: 'Raisa', genre: 'Pop', plays: 2400000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd2', title: 'Alam Bebas', artist: 'Tulus', genre: 'Indie', plays: 1800000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd3', title: 'Malam Panjang', artist: 'Hindia', genre: 'Indie', plays: 1200000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd4', title: 'Merah Membara', artist: 'Burgerkill', genre: 'Rock', plays: 980000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd5', title: 'Pagi Yang Cerah', artist: 'Yura Yunita', genre: 'Pop', plays: 45000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd6', title: 'Pulang', artist: 'Pamungkas', genre: 'Indie', plays: 32000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd7', title: 'Kasih Yang Dalam', artist: 'Afgan', genre: 'R&B', plays: 28000, audio_url: '', created_at: new Date().toISOString() },
    { id: 'd8', title: 'Semalam', artist: 'Nadin Amizah', genre: 'Indie', plays: 21000, audio_url: '', created_at: new Date().toISOString() },
  ];
}

function applySearchFilter() {
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filteredSongs = allSongs.filter(s =>
      s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
    );
  } else {
    filteredSongs = [...allSongs];
  }
  renderSongs();
}

// ── Render Songs ──────────────────────────────────────────────
function formatPlays(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + ' jt';
  if (n >= 1000) return (n / 1000).toFixed(0) + ' rb';
  return String(n);
}

function renderSongs() {
  songCount.textContent = `${filteredSongs.length} lagu`;
  sectionTitle.textContent = currentGenre === 'Semua' ? 'Semua Lagu' : currentGenre;

  if (filteredSongs.length === 0) {
    songsGrid.innerHTML = `<div class="empty-state"><i class="ti ti-music-off"></i><span>Belum ada lagu${searchQuery ? ' yang cocok' : ''}.</span></div>`;
    return;
  }

  songsGrid.innerHTML = filteredSongs.map((song, idx) => {
    const emoji = GENRE_EMOJI[song.genre] || '🎵';
    const bg = GENRE_COLOR[song.genre] || '#252532';
    const isActive = currentIndex !== -1 && filteredSongs[currentIndex]?.id === song.id;
    const playIcon = isActive && isPlaying ? 'ti-player-pause' : 'ti-player-play';
    const hasBoombox = !!song.audio_url;
    return `
      <div class="song-card${isActive ? ' active' : ''}" data-idx="${idx}" onclick="handleCardClick(${idx})">
        <div class="card-thumb" style="background:${bg}">
          <span>${emoji}</span>
          <div class="card-thumb-overlay">
            <i class="ti ${playIcon}"></i>
          </div>
        </div>
        <div class="card-body">
          <div class="card-title" title="${song.title}">${song.title}</div>
          <div class="card-artist">${song.artist}</div>
          <div class="card-meta">
            <span class="card-plays"><i class="ti ti-headphones"></i> ${formatPlays(song.plays || 0)}</span>
            <span class="card-genre">${song.genre}</span>
          </div>
        </div>
        ${hasBoombox ? `
        <button class="card-boombox" onclick="event.stopPropagation(); copyBoombox('${song.audio_url}', this)">
          <i class="ti ti-device-gamepad-2"></i> Copy Link SAMP
        </button>` : `
        <div class="card-boombox" style="opacity:0.3;cursor:default;">
          <i class="ti ti-device-gamepad-2"></i> Belum ada link
        </div>`}
      </div>`;
  }).join('');
}

// ── Card Click ────────────────────────────────────────────────
function handleCardClick(idx) {
  if (currentIndex === idx) {
    togglePlay();
  } else {
    playSong(idx);
  }
}

// ── Player ────────────────────────────────────────────────────
function playSong(idx) {
  if (idx < 0 || idx >= filteredSongs.length) return;
  const song = filteredSongs[idx];
  currentIndex = idx;

  pTitle.textContent = song.title;
  pArtist.textContent = song.artist;
  pThumb.innerHTML = GENRE_EMOJI[song.genre] || '🎵';
  pThumb.style.background = GENRE_COLOR[song.genre] || '#252532';

  if (song.audio_url) {
    audio.src = song.audio_url;
    audio.play().catch(() => {});
    isPlaying = true;
    currentBoomboxUrl = song.audio_url;
    pBoomboxBtn.style.display = 'flex';

    // Increment play count (fire & forget)
    fetch(`${BASE_URL}/api/play?id=${song.id}`, { method: 'POST' }).catch(() => {});
  } else {
    isPlaying = false;
    currentBoomboxUrl = '';
    pBoomboxBtn.style.display = 'none';
    showToast('Demo mode — tidak ada file audio nyata');
  }

  updatePlayBtn();
  renderSongs();
}

function togglePlay() {
  if (currentIndex === -1) return;
  if (isPlaying) {
    audio.pause();
    isPlaying = false;
  } else {
    audio.play().catch(() => {});
    isPlaying = true;
  }
  updatePlayBtn();
  renderSongs();
}

function updatePlayBtn() {
  pPlay.innerHTML = isPlaying
    ? '<i class="ti ti-player-pause"></i>'
    : '<i class="ti ti-player-play"></i>';
}

function formatTime(sec) {
  if (isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  pFill.style.width = pct + '%';
  pCur.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('loadedmetadata', () => {
  pDur.textContent = formatTime(audio.duration);
});

audio.addEventListener('ended', () => {
  if (currentIndex < filteredSongs.length - 1) {
    playSong(currentIndex + 1);
  } else {
    isPlaying = false;
    updatePlayBtn();
    renderSongs();
  }
});

pPlay.addEventListener('click', togglePlay);

pPrev.addEventListener('click', () => {
  if (currentIndex > 0) playSong(currentIndex - 1);
});
pNext.addEventListener('click', () => {
  if (currentIndex < filteredSongs.length - 1) playSong(currentIndex + 1);
});

pTrack.addEventListener('click', e => {
  if (!audio.duration) return;
  const rect = pTrack.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  audio.currentTime = pct * audio.duration;
});

volSlider.addEventListener('input', () => {
  audio.volume = volSlider.value / 100;
});

let muted = false;
pMute.addEventListener('click', () => {
  muted = !muted;
  audio.muted = muted;
  pMute.innerHTML = muted ? '<i class="ti ti-volume-off"></i>' : '<i class="ti ti-volume"></i>';
});

pBoomboxBtn.addEventListener('click', () => {
  copyBoombox(currentBoomboxUrl, pBoomboxBtn);
});

// ── Copy Boombox ──────────────────────────────────────────────
function copyBoombox(url, btn) {
  if (!url) return;
  navigator.clipboard.writeText(url).then(() => {
    const orig = btn.innerHTML;
    btn.classList.add('copied');
    btn.innerHTML = '<i class="ti ti-check"></i> Tersalin!';
    showToast('Link boombox tersalin! Paste ke /boombox di SAMP ✅');
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.classList.remove('copied');
    }, 2500);
  }).catch(() => {
    // Fallback untuk browser yang tidak support clipboard API
    const ta = document.createElement('textarea');
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Link boombox tersalin!');
  });
}

// ── Filter & Search ───────────────────────────────────────────
document.getElementById('filter-chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  currentGenre = chip.dataset.genre;
  // Sync sidebar
  document.querySelectorAll('.sidebar-item[data-genre]').forEach(i => {
    i.classList.toggle('active', i.dataset.genre === currentGenre && !i.dataset.sort);
  });
  fetchSongs();
});

document.getElementById('sort-select').addEventListener('change', e => {
  currentSort = e.target.value;
  fetchSongs();
});

document.getElementById('search-input').addEventListener('input', e => {
  searchQuery = e.target.value;
  applySearchFilter();
});

// Sidebar items
document.querySelectorAll('.sidebar-item[data-genre]').forEach(item => {
  item.addEventListener('click', () => {
    currentGenre = item.dataset.genre;
    if (item.dataset.sort) currentSort = item.dataset.sort;
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    // Sync chips
    document.querySelectorAll('.chip').forEach(c => {
      c.classList.toggle('active', c.dataset.genre === currentGenre);
    });
    fetchSongs();
    // Close sidebar on mobile
    closeSidebar();
  });
});

document.getElementById('btn-sidebar-upload').addEventListener('click', () => {
  openModal();
  closeSidebar();
});

// ── Sidebar Mobile ────────────────────────────────────────────
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('open');
}

document.getElementById('btn-menu').addEventListener('click', () => {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('open');
});
sidebarOverlay.addEventListener('click', closeSidebar);

// ── Modal ─────────────────────────────────────────────────────
function openModal() {
  modalOverlay.classList.add('open');
  resetUploadForm();
}
function closeModal() {
  modalOverlay.classList.remove('open');
}

document.getElementById('btn-open-upload').addEventListener('click', openModal);
document.getElementById('btn-hero-upload').addEventListener('click', openModal);
document.getElementById('modal-close').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

// ── File Handling ─────────────────────────────────────────────
function showFileInfo(file) {
  selectedFile = file;
  fileNameTxt.textContent = file.name;
  fileSizeTxt.textContent = (file.size / 1024 / 1024).toFixed(1) + ' MB';
  dropContent.style.display = 'none';
  fileSelected.style.display = 'flex';
  // Auto-fill judul dari nama file
  if (!inpTitle.value) {
    inpTitle.value = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
  }
}

function clearFile() {
  selectedFile = null;
  fileInput.value = '';
  dropContent.style.display = 'block';
  fileSelected.style.display = 'none';
  inpTitle.value = '';
}

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) showFileInfo(fileInput.files[0]);
});

btnClearFile.addEventListener('click', e => { e.stopPropagation(); clearFile(); });

// Drag & drop
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) { fileInput.files = e.dataTransfer.files; showFileInfo(file); }
});

// ── Upload ────────────────────────────────────────────────────
btnSubmit.addEventListener('click', handleUpload);

async function handleUpload() {
  const title = inpTitle.value.trim();
  const artist = inpArtist.value.trim();
  const genre = inpGenre.value;

  if (!selectedFile) return showToast('Pilih file audio terlebih dahulu');
  if (!title) return showToast('Judul lagu wajib diisi');
  if (!artist) return showToast('Nama artis wajib diisi');

  // Show progress
  uploadFormWrap.style.display = 'none';
  uploadProgressWrap.style.display = 'block';

  // Fake progress bar (karena fetch tidak support progress natively)
  let prog = 0;
  const progInterval = setInterval(() => {
    prog = Math.min(prog + Math.random() * 12, 85);
    uploadBar.style.width = prog + '%';
  }, 300);

  try {
    const formData = new FormData();
    formData.append('audio', selectedFile);
    formData.append('title', title);
    formData.append('artist', artist);
    formData.append('genre', genre);

    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();

    clearInterval(progInterval);
    uploadBar.style.width = '100%';

    if (!json.success) throw new Error(json.message);

    // Success
    await new Promise(r => setTimeout(r, 400));
    uploadProgressWrap.style.display = 'none';
    uploadSuccessWrap.style.display = 'block';

    resultUrlText.textContent = json.boombox.url;
    resultSampCmd.textContent = json.boombox.samp_command;

    // Reload songs
    fetchSongs();

  } catch (err) {
    clearInterval(progInterval);
    uploadProgressWrap.style.display = 'none';
    uploadFormWrap.style.display = 'block';
    showToast('Gagal upload: ' + err.message);
  }
}

btnCopyResult.addEventListener('click', () => {
  copyBoombox(resultUrlText.textContent, btnCopyResult);
});

btnUploadAnother.addEventListener('click', resetUploadForm);
btnCloseSuccess.addEventListener('click', closeModal);

function resetUploadForm() {
  clearFile();
  inpTitle.value = '';
  inpArtist.value = '';
  uploadFormWrap.style.display = 'block';
  uploadProgressWrap.style.display = 'none';
  uploadSuccessWrap.style.display = 'none';
  uploadBar.style.width = '0%';
}

// ── Toast ─────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Init ──────────────────────────────────────────────────────
fetchSongs();
