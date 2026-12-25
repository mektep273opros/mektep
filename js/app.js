/**
 * НЕГІЗГІ ДАУЫС БЕРУ БЕТІ — 3D THREE.JS (index.html)
 * ---------------------------------------------------
 * - Барлық бизнес-логика сақталған: Firebase, DEMO_MODE, FingerprintJS,
 *   дәл 5 ұстаз лимиті, антимат-сүзгі, номинациялар, пікірлер, конфетти.
 * - 3D сахна js/tree3d.js модуліне шығарылған.
 * - «Тізім» Bottom Sheet 3D шыршамен толық сәйкестендірілген.
 */

import {
  CATEGORIES,
  NOMINATIONS,
  TEACHERS,
  getCategoryById,
  getTeacherById,
} from './teachers.js?v=3d9';
import {
  DEMO_MODE,
  getTotalVoters,
  getVotedStorageKey,
  hasFingerprintVoted,
  resetDemoVoter,
  submitVote,
} from './firebase-config.js?v=3d8';
import { soundFX } from './snow-and-audio.js?v=3d5';
import { createTree3D, formatShortName } from './tree3d.js?v=3d4';

const MAX_SELECTIONS = 5;
const REQUIRED_SELECTIONS = 5;
const MAX_COMMENT_LEN = 300;
const IS_PREVIEW = new URLSearchParams(window.location.search).get('preview') === '1';
const IS_LOCALHOST = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const VOTE_ROUND_SUFFIX = '_v2';
const LEGACY_VOTED_KEYS = ['mektep_voted_live_v1', 'mektep_voted_demo_v1'];

function clearLegacyVotedStorage() {
  try {
    LEGACY_VOTED_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch (err) {
    console.warn('Ескі localStorage кілттерін тазарту мүмкін болмады:', err);
  }
}

function hasLocalVoteFlag() {
  try {
    return Boolean(localStorage.getItem(getVotedStorageKey()));
  } catch (err) {
    console.warn('localStorage оқу мүмкін болмады:', err);
    return false;
  }
}

function setLocalVoteFlag() {
  try {
    localStorage.setItem(getVotedStorageKey(), new Date().toISOString());
  } catch (err) {
    console.warn('localStorage сақтау мүмкін болмады:', err);
  }
}

const SPEAKER_OFF_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <line x1="22" y1="9" x2="16" y2="15"></line>
    <line x1="16" y1="9" x2="22" y2="15"></line>
  </svg>
`;

const SPEAKER_ON_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M15.5 8.5a5 5 0 0 1 0 7"></path>
    <path d="M19 5a9.5 9.5 0 0 1 0 14"></path>
  </svg>
`;

const state = {
  selectedIds: [],
  nominations: {},
  comments: {},
  searchQuery: '',
  activeCategory: 'all',
  sheetSearchQuery: '',
  sheetCategory: 'all',
  visitorId: null,
  totalVoters: 0,
  alreadyVoted: false,
  viewingTreeAfterVote: false,
  lastVotedMode: 'already-voted',
  submitting: false,
  webglFailed: false,
};

let tree3d = null;
let treeInitPromise = null;

const el = {
  votingView: document.getElementById('voting-view'),
  sceneContainer: document.getElementById('scene-container'),
  heroSubtitle: document.getElementById('hero-subtitle'),
  demoPill: document.getElementById('demo-pill'),
  orbitHint: document.getElementById('orbit-hint'),
  searchInput: document.getElementById('teacher-search'),
  searchClear: document.getElementById('search-clear'),
  searchSuggestions: document.getElementById('search-suggestions'),
  voteCount: document.getElementById('vote-count'),
  voteWord: document.getElementById('vote-word'),
  soundToggle: document.getElementById('sound-toggle'),
  soundIcon: document.getElementById('sound-icon'),
  openListBtn: document.getElementById('open-list-btn'),
  categoryLegend: document.getElementById('category-legend'),
  selectionDock: document.getElementById('selection-dock'),
  selectedCount: document.getElementById('selected-count'),
  selectionChips: document.getElementById('selection-chips'),
  openVoteModal: document.getElementById('open-vote-modal'),
  viewOnlyDock: document.getElementById('view-only-dock'),
  backToVotedBtn: document.getElementById('back-to-voted-btn'),
  listSheet: document.getElementById('list-sheet'),
  sheetPanel: document.querySelector('#list-sheet .sheet-panel'),
  sheetClose: document.getElementById('sheet-close'),
  sheetDone: document.getElementById('sheet-done'),
  sheetSubtitle: document.getElementById('sheet-subtitle'),
  sheetSubtitleViewOnly: document.getElementById('sheet-subtitle-viewonly'),
  sheetSelectedCount: document.getElementById('sheet-selected-count'),
  sheetSearch: document.getElementById('sheet-search'),
  sheetCategories: document.getElementById('sheet-categories'),
  sheetTeachersList: document.getElementById('sheet-teachers-list'),
  webglFallbackNote: document.getElementById('webgl-fallback-note'),
  voteModal: document.getElementById('vote-modal'),
  modalClose: document.getElementById('modal-close'),
  modalCancel: document.getElementById('modal-cancel'),
  modalTeachersList: document.getElementById('modal-teachers-list'),
  modalError: document.getElementById('modal-error'),
  voteForm: document.getElementById('vote-form'),
  submitVoteBtn: document.getElementById('submit-vote-btn'),
  votedScreen: document.getElementById('voted-screen'),
  votedBadge: document.getElementById('voted-badge'),
  votedTitle: document.getElementById('voted-title'),
  votedMessage: document.getElementById('voted-message'),
  votedTotalCount: document.getElementById('voted-total-count'),
  votedTotalWord: document.getElementById('voted-total-word'),
  viewTreeBtn: document.getElementById('view-tree-btn'),
  demoResetBtn: document.getElementById('demo-reset-btn'),
  toastContainer: document.getElementById('toast-container'),
};

/* ============================================================================
 * КӨМЕКШІ ФУНКЦИЯЛАР
 * ============================================================================ */

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return String(fullName || '').slice(0, 2).toUpperCase();
}

function getInterleavedTeachers(teachers) {
  const catOrder = Object.keys(CATEGORIES);
  const buckets = new Map(catOrder.map((id) => [id, []]));

  teachers.forEach((teacher) => {
    const key = buckets.has(teacher.category) ? teacher.category : catOrder[0];
    buckets.get(key).push(teacher);
  });

  const result = [];
  let round = 0;
  let added = true;

  while (added) {
    added = false;
    for (let i = 0; i < catOrder.length; i += 1) {
      const catId = catOrder[(i + round * 2) % catOrder.length];
      const bucket = buckets.get(catId);
      if (bucket && bucket.length > 0) {
        result.push(bucket.shift());
        added = true;
      }
    }
    round += 1;
  }

  return result;
}

const DISPLAY_TEACHERS = getInterleavedTeachers(TEACHERS);

function showToast(message, variant = 'warn') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${variant}`;
  toast.textContent = message;
  el.toastContainer.appendChild(toast);

  while (el.toastContainer.children.length > 3) {
    el.toastContainer.removeChild(el.toastContainer.firstChild);
  }

  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 220);
  }, 2800);
}

/* ============================================================================
 * АНТИМАТ-СҮЗГІ (ҚАЗАҚША / ОРЫСША / АҒЫЛШЫНША)
 * ============================================================================ */

const BAD_WORDS_REGEX_LIST = [
  /(^|[^а-яa-zәіңғүұқөһ])(хуй|хуя|хуе|хуи|хую|пизд|блят|бляд|блях|ебан|ебат|ебал|ебу|ёбан|ёб|нахуй|нахер|похуй|сук[аиуе]|сучк|мудак|мудил|пидор|пидар|гандон|шлюх|залуп|уеб|уёб|долбоеб|долбоёб|дебил|мраз[ьи]|тварь|херн)/i,
  /(^|[^а-яa-zәіңғүұқөһ])(қотақ|котак|сігіл|сигил|сік|шешес|шешең|амың|амын|көтін|котин|малғұн|малгун|ешекбас|ақымақ|акымак|жынды)/i,
  /(^|[^a-zа-я])(fuck|shit|bitch|asshole|bastard|dick|idiot)/i,
];

function normalizeForFilter(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/0/g, 'о')
    .replace(/3/g, 'з')
    .replace(/@/g, 'а')
    .replace(/1/g, 'и')
    .replace(/[*_.\-!?]+/g, ' ');
}

function containsProfanity(text) {
  if (!text || !text.trim()) return false;
  const normalized = normalizeForFilter(text);
  const compact = normalized.replace(/\s+/g, '');
  return BAD_WORDS_REGEX_LIST.some(
    (re) => re.test(normalized) || re.test(` ${compact} `)
  );
}

/* ============================================================================
 * FINGERPRINTJS
 * ============================================================================ */

async function fallbackDeviceHash() {
  const raw = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    navigator.hardwareConcurrency || '',
  ].join('|');

  if (window.crypto && window.crypto.subtle) {
    const buf = new TextEncoder().encode(raw);
    const hash = await window.crypto.subtle.digest('SHA-256', buf);
    return `fb_${Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 28)}`;
  }

  let h = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    h = ((h << 5) + h) ^ raw.charCodeAt(i);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

async function getVisitorId() {
  let rawId = null;
  try {
    if (window.FingerprintJS && typeof window.FingerprintJS.load === 'function') {
      const fp = await window.FingerprintJS.load();
      const result = await fp.get();
      if (result && result.visitorId) {
        rawId = result.visitorId;
      }
    }
  } catch (err) {
    console.warn('FingerprintJS қолжетімсіз, резервтік хэш қолданылады:', err);
  }
  if (!rawId) {
    rawId = await fallbackDeviceHash();
  }
  return `${rawId}${VOTE_ROUND_SUFFIX}`;
}

/* ============================================================================
 * САНАУЫШ ПЕН СҮЗГІ БАТЫРМАЛАРЫ
 * ============================================================================ */

function updateVoteCounterUI(count) {
  state.totalVoters = Math.max(0, Number(count) || 0);
  el.voteCount.textContent = state.totalVoters;
  el.voteWord.textContent = 'дауыс';
  el.votedTotalCount.textContent = state.totalVoters;
  el.votedTotalWord.textContent = 'дауыс';
  if (tree3d) tree3d.setTotalVoters(state.totalVoters);
}

function renderCategoryChips(targetEl, activeCat) {
  const allBtn = `
    <button
      type="button"
      class="legend-chip ${activeCat === 'all' ? 'is-active' : ''}"
      data-category="all"
      aria-pressed="${activeCat === 'all' ? 'true' : 'false'}"
    >Барлығы</button>
  `;

  const catButtons = Object.values(CATEGORIES)
    .map((cat) => {
      const active = activeCat === cat.id;
      return `
        <button
          type="button"
          class="legend-chip ${active ? 'is-active' : ''}"
          data-category="${escapeHtml(cat.id)}"
          aria-pressed="${active ? 'true' : 'false'}"
        >
          <span class="legend-chip__dot" style="background:${cat.colorMain};"></span>
          ${escapeHtml(cat.label)}
        </button>
      `;
    })
    .join('');

  targetEl.innerHTML = allBtn + catButtons;
}

function teacherMatchesQuery(teacher, q) {
  if (!q) return true;
  const cat = getCategoryById(teacher.category);
  const displayShort = formatShortName(teacher.name);
  const haystack = `${teacher.name} ${teacher.shortName} ${displayShort} ${teacher.subject} ${cat.label}`.toLowerCase();
  return haystack.includes(q);
}

function update3DPauseState() {
  if (!tree3d) return;
  const shouldPause =
    !el.votedScreen.hidden || !el.voteModal.hidden || !el.listSheet.hidden;
  tree3d.setPaused(shouldPause);
}

function syncViewOnlyUI() {
  const isViewOnly = state.alreadyVoted;
  el.votingView.classList.toggle('is-view-only', isViewOnly);
  if (el.viewOnlyDock) el.viewOnlyDock.hidden = !isViewOnly;
  if (el.sheetPanel) el.sheetPanel.classList.toggle('is-view-only', isViewOnly);
  if (el.heroSubtitle) {
    el.heroSubtitle.textContent = isViewOnly
      ? 'Сіз дауыс беріп қойдыңыз — шыршаны айналдырып қарай аласыз (қайта дауыс беру жабық)'
      : 'Дәл 5 ұстазды таңдап, жаңа жылдық тілегіңді қалдыр — дауыс беру толықтай жасырын';
  }
  if (el.sheetSubtitle) el.sheetSubtitle.hidden = isViewOnly;
  if (el.sheetSubtitleViewOnly) el.sheetSubtitleViewOnly.hidden = !isViewOnly;
}

function ensureTree3D() {
  if (tree3d) return Promise.resolve(tree3d);
  if (treeInitPromise) return treeInitPromise;

  treeInitPromise = createTree3D({
    container: el.sceneContainer,
    teachers: DISPLAY_TEACHERS,
    getCategory: getCategoryById,
    getInitials,
    onToggleTeacher: toggleTeacherSelection,
    onFirstInteract: () => {
      el.orbitHint.classList.add('is-hidden');
    },
    onWebGLError: () => {
      state.webglFailed = true;
      el.orbitHint.classList.add('is-hidden');
      el.webglFallbackNote.hidden = false;
      openListSheet();
    },
  }).then((instance) => {
    tree3d = instance;
    if (tree3d && !tree3d.isFallback) {
      tree3d.setTotalVoters(state.totalVoters);
      tree3d.setSelectedIds(state.alreadyVoted ? [] : state.selectedIds);
      tree3d.applyFilter(state.activeCategory, state.searchQuery);
      update3DPauseState();
    }
    return tree3d;
  }).catch((err) => {
    treeInitPromise = null;
    console.warn('3D шыршаны іске қосу қатесі:', err);
    return null;
  });

  return treeInitPromise;
}

async function enterViewOnlyTree() {
  state.selectedIds = [];
  state.viewingTreeAfterVote = true;
  el.votedScreen.hidden = true;
  document.body.classList.remove('has-voted-screen');
  el.votingView.hidden = false;
  syncViewOnlyUI();
  syncSelectionUI();
  soundFX.initBackgroundMusic();
  await ensureTree3D();
  window.dispatchEvent(new Event('resize'));
  update3DPauseState();
}

/* ============================================================================
 * ҰСТАЗ ТАҢДАУ, DOCK ЖӘНЕ «ТІЗІМ» ШТОРКАСЫ
 * ============================================================================ */

function toggleTeacherSelection(teacherId) {
  const teacher = getTeacherById(teacherId);
  if (!teacher) return;

  if (state.alreadyVoted) {
    if (tree3d && !tree3d.isFallback) tree3d.pulseTeacher(teacherId);
    showToast('Сіз дауыс беріп қойғансыз — тек қарау режимі', 'info');
    return;
  }

  const existingIdx = state.selectedIds.indexOf(teacherId);
  if (existingIdx !== -1) {
    state.selectedIds.splice(existingIdx, 1);
    soundFX.playDeselect();
  } else {
    if (state.selectedIds.length >= MAX_SELECTIONS) {
      soundFX.playLimit();
      showToast(`Ең көбі ${MAX_SELECTIONS} ұстаз таңдауға болады`, 'warn');
      return;
    }
    state.selectedIds.push(teacherId);
    soundFX.playSelect();
    if (navigator.vibrate) {
      navigator.vibrate(15);
    }
    if (tree3d) tree3d.pulseTeacher(teacherId);
    if (state.selectedIds.length === REQUIRED_SELECTIONS) {
      showToast('5/5 таңдалды! Енді «Дауыс беру» батырмасын басыңыз', 'info');
    }
  }

  syncSelectionUI();
}

function syncSelectionUI() {
  if (tree3d) {
    tree3d.setSelectedIds(state.selectedIds);
  }

  const count = state.selectedIds.length;
  const remaining = Math.max(0, REQUIRED_SELECTIONS - count);
  el.selectedCount.textContent = count;
  el.sheetSelectedCount.textContent = count;
  el.openVoteModal.disabled = count !== REQUIRED_SELECTIONS;
  el.openVoteModal.textContent =
    count === REQUIRED_SELECTIONS
      ? '🎁 Дауыс беру'
      : count === 0
        ? '5 ұстаз таңдаңыз'
        : `Тағы ${remaining} таңдаңыз`;

  if (count === 0) {
    el.selectionChips.innerHTML = '<span class="selection-chips__hint">Дәл 5 ұстазды таңдаңыз</span>';
  } else {
    el.selectionChips.innerHTML = state.selectedIds
      .map((id) => {
        const t = getTeacherById(id);
        if (!t) return '';
        return `
          <span class="selected-chip">
            <button
              type="button"
              class="selected-chip__focus"
              data-focus-chip="${escapeHtml(t.id)}"
              title="Шыршадан көрсету"
            >${escapeHtml(formatShortName(t.name))}</button>
            <button
              type="button"
              class="selected-chip__remove"
              data-remove-id="${escapeHtml(t.id)}"
              aria-label="${escapeHtml(t.name)} таңдауын алу"
            >×</button>
          </span>
        `;
      })
      .join('');
  }

  if (!el.listSheet.hidden) {
    renderSheetList();
  }
}

function renderSheetList() {
  const q = state.sheetSearchQuery.trim().toLowerCase();
  const cat = state.sheetCategory;

  const items = TEACHERS.filter((t) => {
    const matchCat = cat === 'all' || t.category === cat;
    const matchQ = !q || teacherMatchesQuery(t, q);
    return matchCat && matchQ;
  });

  if (!items.length) {
    el.sheetTeachersList.innerHTML =
      '<div style="padding:28px;text-align:center;color:var(--ivory-dim);font-size:13px;">Ұстаз немесе пән табылмады</div>';
    return;
  }

  const isViewOnly = state.alreadyVoted;
  el.sheetTeachersList.innerHTML = items
    .map((t) => {
      const c = getCategoryById(t.category);
      const selected = !isViewOnly && state.selectedIds.includes(t.id);
      const roleAttrs = isViewOnly
        ? 'role="button"'
        : `role="checkbox" aria-checked="${selected ? 'true' : 'false'}"`;
      return `
        <div class="sheet-item ${selected ? 'is-selected' : ''}" data-sheet-toggle="${escapeHtml(t.id)}" ${roleAttrs} tabindex="0">
          <span class="sheet-item__check" aria-hidden="true">${selected ? '✓' : ''}</span>
          <span class="sheet-item__dot" style="background:${c.colorMain};"></span>
          <div class="sheet-item__meta">
            <div class="sheet-item__name">${escapeHtml(t.name)}</div>
            <div class="sheet-item__subject">${escapeHtml(t.subject)}</div>
          </div>
          ${!state.webglFailed ? `<button type="button" class="sheet-item__focus" data-sheet-focus="${escapeHtml(t.id)}">3D</button>` : ''}
        </div>
      `;
    })
    .join('');
}

function openListSheet() {
  renderCategoryChips(el.sheetCategories, state.sheetCategory);
  renderSheetList();
  el.listSheet.hidden = false;
  el.openListBtn.setAttribute('aria-expanded', 'true');
  update3DPauseState();
}

function closeListSheet() {
  el.listSheet.hidden = true;
  el.openListBtn.setAttribute('aria-expanded', 'false');
  update3DPauseState();
}

/* ============================================================================
 * ІЗДЕУ ЖӘНЕ КАМЕРАНЫҢ ҰСТАЗҒА ҰШУЫ
 * ============================================================================ */

function renderSuggestions() {
  const q = state.searchQuery.trim().toLowerCase();
  el.searchClear.hidden = !q;

  if (!q) {
    el.searchSuggestions.hidden = true;
    el.searchSuggestions.innerHTML = '';
    return;
  }

  const matches = TEACHERS.filter((t) => teacherMatchesQuery(t, q)).slice(0, 6);
  if (!matches.length) {
    el.searchSuggestions.innerHTML =
      '<li class="search-suggestion" style="cursor:default;"><span class="search-suggestion__subject">Ұстаз немесе пән табылмады</span></li>';
    el.searchSuggestions.hidden = false;
    return;
  }

  el.searchSuggestions.innerHTML = matches
    .map((t) => {
      const cat = getCategoryById(t.category);
      return `
        <li class="search-suggestion" role="option" data-focus-id="${escapeHtml(t.id)}">
          <span class="search-suggestion__left">
            <span class="search-suggestion__dot" style="background:${cat.colorMain};"></span>
            <span class="search-suggestion__name">${escapeHtml(t.name)}</span>
          </span>
          <span class="search-suggestion__subject">${escapeHtml(t.subject)}</span>
        </li>
      `;
    })
    .join('');
  el.searchSuggestions.hidden = false;
}

function focusTeacherInScene(teacherId) {
  el.searchSuggestions.hidden = true;
  if (!el.listSheet.hidden) closeListSheet();
  if (tree3d && !tree3d.isFallback) {
    tree3d.focusTeacher(teacherId);
  }
}

/* ============================================================================
 * МОДАЛДЫ ТЕРЕЗЕ ЖӘНЕ ЖІБЕРУ
 * ============================================================================ */

function openModal() {
  if (state.alreadyVoted || state.selectedIds.length !== REQUIRED_SELECTIONS) return;

  el.modalError.hidden = true;
  el.modalError.textContent = '';

  el.modalTeachersList.innerHTML = state.selectedIds
    .map((id) => {
      const t = getTeacherById(id);
      const cat = getCategoryById(t.category);
      const currentNom = state.nominations[id] || '';
      const currentComment = state.comments[id] || '';

      return `
        <div class="teacher-modal-card" data-card-id="${escapeHtml(id)}">
          <div class="teacher-modal-card__head">
            <div class="teacher-modal-card__orb" style="background:radial-gradient(circle at 30% 30%, ${cat.colorMain}, ${cat.colorDark});">
              ${escapeHtml(getInitials(t.name))}
            </div>
            <div>
              <div class="teacher-modal-card__name">${escapeHtml(t.name)}</div>
              <div class="teacher-modal-card__subject">${escapeHtml(t.subject)}</div>
            </div>
          </div>

          <div class="nomination-label">Номинация (міндетті емес, біреуін таңдауға болады):</div>
          <div class="nomination-pills" data-nom-group="${escapeHtml(id)}">
            ${NOMINATIONS.map((n) => {
              const active = currentNom === n.label;
              return `
                <button
                  type="button"
                  class="nomination-pill ${active ? 'is-active' : ''}"
                  data-teacher-id="${escapeHtml(id)}"
                  data-nom-label="${escapeHtml(n.label)}"
                  aria-pressed="${active ? 'true' : 'false'}"
                >${escapeHtml(n.label)}</button>
              `;
            }).join('')}
          </div>

          <div class="comment-field-wrap">
            <textarea
              class="comment-textarea"
              maxlength="${MAX_COMMENT_LEN}"
              data-comment-for="${escapeHtml(id)}"
              placeholder="Жаңа жылға жасырын жылы тілек немесе алғыс жазыңыз (міндетті емес)..."
            >${escapeHtml(currentComment)}</textarea>
            <span class="comment-counter ${currentComment.length >= 260 ? 'is-near' : ''}" data-counter-for="${escapeHtml(id)}">
              ${currentComment.length} / ${MAX_COMMENT_LEN}
            </span>
          </div>
        </div>
      `;
    })
    .join('');

  el.voteModal.hidden = false;
  update3DPauseState();
}

function closeModal() {
  el.voteModal.hidden = true;
  update3DPauseState();
}

function launchConfetti() {
  if (typeof window.confetti !== 'function') return;

  const colors = ['#ffd97d', '#fff4d2', '#246b53', '#99313d', '#2d5a87'];
  window.confetti({
    particleCount: 85,
    spread: 74,
    origin: { y: 0.62 },
    colors,
  });

  setTimeout(() => {
    window.confetti({
      particleCount: 45,
      angle: 60,
      spread: 56,
      origin: { x: 0.08, y: 0.68 },
      colors,
    });
    window.confetti({
      particleCount: 45,
      angle: 120,
      spread: 56,
      origin: { x: 0.92, y: 0.68 },
      colors,
    });
  }, 260);
}

function showVotedScreen(mode = 'just-voted') {
  state.alreadyVoted = true;
  state.lastVotedMode = mode;
  state.viewingTreeAfterVote = false;
  state.selectedIds = [];
  if (tree3d) tree3d.setSelectedIds([]);
  el.votingView.hidden = true;
  el.listSheet.hidden = true;
  el.voteModal.hidden = true;
  el.votedScreen.hidden = false;
  document.body.classList.add('has-voted-screen');
  syncViewOnlyUI();
  update3DPauseState();

  if (mode === 'already-voted') {
    el.votedBadge.textContent = 'Есепке алынған';
    el.votedTitle.textContent = 'Сіз дауыс беріп қойғансыз';
    el.votedMessage.innerHTML =
      'Бұл құрылғыдан дауыс бұрын жіберілген. ' +
      'Әділдік үшін әр оқушы тек <strong>1 рет</strong> қана дауыс бере алады.';
  } else {
    el.votedBadge.textContent = 'Дауыс қабылданды';
    el.votedTitle.textContent = 'Рақмет! Сіздің дауысыңыз шыршада жанды';
    el.votedMessage.innerHTML =
      'Таңдауыңыз бен жылы тілектеріңіз толықтай жасырын сақталды. ' +
      'Еске саламыз: бір құрылғыдан <strong>1 рет</strong> қана дауыс беруге болады.';
  }

  if (DEMO_MODE) {
    el.demoResetBtn.hidden = false;
    el.demoResetBtn.textContent = 'Сынақ дауысын тазарту (Demo)';
  } else {
    el.demoResetBtn.hidden = true;
  }

  updateVoteCounterUI(state.totalVoters);
}

async function handleVoteSubmit(e) {
  e.preventDefault();
  if (state.submitting || state.alreadyVoted) return;

  if (IS_PREVIEW) {
    showToast('Алдын ала қарау режимі: дауыс жіберілмейді', 'info');
    return;
  }

  if (state.selectedIds.length !== REQUIRED_SELECTIONS) {
    el.modalError.textContent = `Дәл ${REQUIRED_SELECTIONS} ұстаз таңдау керек.`;
    el.modalError.hidden = false;
    return;
  }

  el.modalError.hidden = true;
  el.modalTeachersList.querySelectorAll('.comment-textarea').forEach((ta) => {
    ta.classList.remove('is-invalid');
  });

  for (const id of state.selectedIds) {
    const comment = (state.comments[id] || '').trim();
    if (containsProfanity(comment)) {
      const teacher = getTeacherById(id);
      const ta = el.modalTeachersList.querySelector(`[data-comment-for="${id}"]`);
      if (ta) {
        ta.classList.add('is-invalid');
        ta.focus();
      }
      el.modalError.textContent = `Өтінеміз, «${teacher.shortName}» ұстазына әдепті әрі жылы тілек жазыңыз.`;
      el.modalError.hidden = false;
      showToast('Пікірдегі әдепсіз сөздерді алып тастаңыз', 'error');
      return;
    }
  }

  state.submitting = true;
  el.submitVoteBtn.disabled = true;
  el.submitVoteBtn.textContent = 'Жіберілуде...';

  try {
    const visitorId = state.visitorId || (await getVisitorId());
    state.visitorId = visitorId;

    const alreadyInDb = await hasFingerprintVoted(visitorId);
    if (alreadyInDb) {
      setLocalVoteFlag();
      closeModal();
      showVotedScreen('already-voted');
      return;
    }

    const selections = state.selectedIds.map((id) => {
      const t = getTeacherById(id);
      return {
        teacherId: t.id,
        teacherName: t.name,
        nomination: state.nominations[id] || '',
        comment: (state.comments[id] || '').trim().slice(0, MAX_COMMENT_LEN),
      };
    });

    const result = await submitVote({ visitorId, selections });

    setLocalVoteFlag();
    updateVoteCounterUI(result.totalVoters);

    closeModal();
    showVotedScreen('just-voted');
    soundFX.playSuccess();
    launchConfetti();
  } catch (err) {
    console.error('Дауыс жіберу қатесі:', err);
    if (err && err.code === 'ALREADY_VOTED') {
      setLocalVoteFlag();
      closeModal();
      showVotedScreen('already-voted');
      return;
    }
    el.modalError.textContent =
      'Дауыс жіберу мүмкін болмады. Интернет байланысын тексеріп, қайта көріңіз.';
    el.modalError.hidden = false;
  } finally {
    state.submitting = false;
    el.submitVoteBtn.disabled = false;
    el.submitVoteBtn.textContent = 'Дауыс жіберу';
  }
}

/* ============================================================================
 * ОҚИҒА ӨҢДЕУШІЛЕР
 * ============================================================================ */

function bindEvents() {
  // Төменгі панель: алып тастау немесе 3D камераны ұстазға бұру
  el.selectionChips.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      const id = removeBtn.getAttribute('data-remove-id');
      const idx = state.selectedIds.indexOf(id);
      if (idx !== -1) {
        state.selectedIds.splice(idx, 1);
        soundFX.playDeselect();
        syncSelectionUI();
      }
      return;
    }
    const focusBtn = e.target.closest('[data-focus-chip]');
    if (focusBtn) {
      focusTeacherInScene(focusBtn.getAttribute('data-focus-chip'));
    }
  });

  // Жоғарғы санат сүзгілері
  el.categoryLegend.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-category]');
    if (!chip) return;
    const catId = chip.getAttribute('data-category');
    state.activeCategory =
      catId === 'all' || state.activeCategory === catId ? 'all' : catId;

    renderCategoryChips(el.categoryLegend, state.activeCategory);
    if (tree3d) tree3d.applyFilter(state.activeCategory, state.searchQuery);
  });

  // Жанды іздеу
  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value;
    if (tree3d) tree3d.applyFilter(state.activeCategory, state.searchQuery);
    renderSuggestions();
  });

  el.searchInput.addEventListener('focus', () => {
    if (state.searchQuery.trim()) renderSuggestions();
  });

  el.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = state.searchQuery.trim().toLowerCase();
      if (!q) return;
      const first = TEACHERS.find((t) => teacherMatchesQuery(t, q));
      if (first) focusTeacherInScene(first.id);
    } else if (e.key === 'Escape') {
      el.searchSuggestions.hidden = true;
    }
  });

  el.searchClear.addEventListener('click', () => {
    state.searchQuery = '';
    el.searchInput.value = '';
    if (tree3d) tree3d.applyFilter(state.activeCategory, '');
    renderSuggestions();
    el.searchInput.focus();
  });

  el.searchSuggestions.addEventListener('click', (e) => {
    const item = e.target.closest('[data-focus-id]');
    if (!item) return;
    focusTeacherInScene(item.getAttribute('data-focus-id'));
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#search-wrap')) {
      el.searchSuggestions.hidden = true;
    }
  });

  // Дыбыс және фондық музыка батырмасы
  const syncSoundButtonUI = () => {
    const enabled = soundFX.isEnabled();
    const playing = soundFX.isMusicPlaying();
    el.soundToggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    el.soundToggle.setAttribute(
      'aria-label',
      enabled ? 'Дыбыс пен музыканы өшіру' : 'Дыбыс пен музыканы қосу'
    );
    el.soundToggle.setAttribute(
      'title',
      enabled ? 'Дыбыс пен музыканы өшіру' : 'Дыбыс пен музыканы қосу'
    );
    el.soundToggle.classList.toggle('is-playing', playing);
    el.soundIcon.innerHTML = enabled ? SPEAKER_ON_SVG : SPEAKER_OFF_SVG;
  };

  soundFX.onChange(syncSoundButtonUI);
  syncSoundButtonUI();

  el.soundToggle.addEventListener('click', () => {
    const enabled = soundFX.toggle();
    syncSoundButtonUI();
    showToast(enabled ? 'Музыка мен дыбыс қосылды' : 'Музыка мен дыбыс өшірілді', 'info');
  });

  // «Тізім» шторкасы
  el.openListBtn.addEventListener('click', openListSheet);
  el.sheetClose.addEventListener('click', closeListSheet);
  el.sheetDone.addEventListener('click', closeListSheet);
  el.listSheet.addEventListener('click', (e) => {
    if (e.target === el.listSheet) closeListSheet();
  });

  el.sheetSearch.addEventListener('input', () => {
    state.sheetSearchQuery = el.sheetSearch.value;
    renderSheetList();
  });

  el.sheetCategories.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-category]');
    if (!chip) return;
    const catId = chip.getAttribute('data-category');
    state.sheetCategory =
      catId === 'all' || state.sheetCategory === catId ? 'all' : catId;
    renderCategoryChips(el.sheetCategories, state.sheetCategory);
    renderSheetList();
  });

  el.sheetTeachersList.addEventListener('click', (e) => {
    const focusBtn = e.target.closest('[data-sheet-focus]');
    if (focusBtn) {
      e.stopPropagation();
      focusTeacherInScene(focusBtn.getAttribute('data-sheet-focus'));
      return;
    }
    const row = e.target.closest('[data-sheet-toggle]');
    if (!row) return;
    const teacherId = row.getAttribute('data-sheet-toggle');
    if (state.alreadyVoted) {
      focusTeacherInScene(teacherId);
      return;
    }
    toggleTeacherSelection(teacherId);
  });

  // Дауыс бергеннен кейін шыршаны тек қарау режиміне өту және артқа қайту
  if (el.viewTreeBtn) {
    el.viewTreeBtn.addEventListener('click', () => {
      enterViewOnlyTree();
    });
  }
  if (el.backToVotedBtn) {
    el.backToVotedBtn.addEventListener('click', () => {
      showVotedScreen(state.lastVotedMode || 'already-voted');
    });
  }

  // Модалды терезе
  el.openVoteModal.addEventListener('click', openModal);
  el.modalClose.addEventListener('click', closeModal);
  el.modalCancel.addEventListener('click', closeModal);
  el.voteModal.addEventListener('click', (e) => {
    if (e.target === el.voteModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.voteModal.hidden) closeModal();
      else if (!el.listSheet.hidden) closeListSheet();
    }
  });

  el.modalTeachersList.addEventListener('click', (e) => {
    const pill = e.target.closest('.nomination-pill');
    if (!pill) return;
    const teacherId = pill.getAttribute('data-teacher-id');
    const label = pill.getAttribute('data-nom-label');

    const nextValue = state.nominations[teacherId] === label ? '' : label;
    state.nominations[teacherId] = nextValue;

    const group = pill.closest('[data-nom-group]');
    group.querySelectorAll('.nomination-pill').forEach((btn) => {
      const active = btn.getAttribute('data-nom-label') === nextValue;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  });

  el.modalTeachersList.addEventListener('input', (e) => {
    const ta = e.target.closest('.comment-textarea');
    if (!ta) return;
    const teacherId = ta.getAttribute('data-comment-for');
    state.comments[teacherId] = ta.value;
    ta.classList.remove('is-invalid');

    const counter = el.modalTeachersList.querySelector(`[data-counter-for="${teacherId}"]`);
    if (counter) {
      const len = ta.value.length;
      counter.textContent = `${len} / ${MAX_COMMENT_LEN}`;
      counter.classList.toggle('is-near', len >= 260);
    }
  });

  el.voteForm.addEventListener('submit', handleVoteSubmit);

  el.demoResetBtn.addEventListener('click', () => {
    if (DEMO_MODE) {
      resetDemoVoter(state.visitorId);
      state.alreadyVoted = false;
      state.viewingTreeAfterVote = false;
      state.selectedIds = [];
      state.nominations = {};
      state.comments = {};
      document.body.classList.remove('has-voted-screen');
      el.votedScreen.hidden = true;
      el.votingView.hidden = false;
      syncViewOnlyUI();
      syncSelectionUI();
      soundFX.initBackgroundMusic();
      ensureTree3D();
      update3DPauseState();
      showToast('Демо-дауыс тазартылды. Қайта тексеруге болады.', 'info');
      return;
    }
  });
}

/* ============================================================================
 * ІСКЕ ҚОСУ (кэштен/баяу желіден тәуелсіз жылдам 3D жүктеу)
 * ============================================================================ */

function withTimeout(promise, ms, fallbackValue) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallbackValue), ms)),
  ]);
}

async function init() {
  renderCategoryChips(el.categoryLegend, state.activeCategory);
  syncSelectionUI();
  syncViewOnlyUI();
  bindEvents();

  if (IS_PREVIEW) {
    el.demoPill.textContent = 'Алдын ала қарау режимі: дауыс жіберілмейді';
    el.demoPill.hidden = false;
  } else if (DEMO_MODE) {
    el.demoPill.hidden = false;
  }

  // Ескі 1-раунд localStorage кілттерін өшіріп, жаңа _v2 кілтін тексеру (лезде)
  clearLegacyVotedStorage();
  const votedLocally = !IS_PREVIEW && hasLocalVoteFlag();
  if (votedLocally) {
    showVotedScreen('already-voted');
    withTimeout(getTotalVoters().catch(() => 0), 6000, 0).then((total) => {
      updateVoteCounterUI(total);
    });
    return;
  }

  // Фондық жаңа жылдық музыканы іске қосу (бұғатталса — алғаш тигенде қосылады)
  soundFX.initBackgroundMusic();

  // 3D шыршаны желіні күтпей бірден іске қосу (WebGL қатесі болса «Тізім» ашылады)
  const treePromise = ensureTree3D();

  // Санауыш пен fingerprint тексеруін қатар орындаймыз (3D-ді бөгемейді)
  const totalPromise = withTimeout(
    getTotalVoters().catch((err) => {
      console.warn('Дауыс санын алу мүмкін болмады:', err);
      return 0;
    }),
    6000,
    0
  ).then((total) => {
    updateVoteCounterUI(total);
  });

  const fpPromise = withTimeout(getVisitorId(), 6000, null).then(async (visitorId) => {
    if (!visitorId) return;
    state.visitorId = visitorId;
    if (IS_PREVIEW) return;
    try {
      const votedInDb = await withTimeout(hasFingerprintVoted(visitorId), 6000, false);
      if (votedInDb) {
        setLocalVoteFlag();
        showVotedScreen('already-voted');
      }
    } catch (err) {
      console.warn('Базадан fingerprint тексеру мүмкін болмады:', err);
    }
  });

  await Promise.allSettled([treePromise, totalPromise, fpPromise]);
}

init();
