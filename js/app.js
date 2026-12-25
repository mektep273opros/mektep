/**
 * НЕГІЗГІ ДАУЫС БЕРУ БЕТІ (index.html)
 * -------------------------------------
 * - Біртұтас иллюстрациялық шырша (компьютерде пирамида, телефонда тік)
 * - Ұстаздарды түстері бойынша үйлестіріп араластыру
 * - Жанды іздеу және пән санаттары бойынша сүзгі
 * - 1-ден 5-ке дейін ұстаз таңдау және қайта дауыс беруден қорғау (FingerprintJS)
 * - Жасырын тілектер (300 таңбаға дейін) және балағат сөз сүзгісі
 */

import {
  CATEGORIES,
  NOMINATIONS,
  TEACHERS,
  getCategoryById,
  getTeacherById,
} from './teachers.js';
import {
  DEMO_MODE,
  getTotalVoters,
  getVotedStorageKey,
  hasFingerprintVoted,
  resetDemoVoter,
  submitVote,
} from './firebase-config.js';
import { initWinterSky, soundFX } from './snow-and-audio.js';

const MAX_SELECTIONS = 5;
const MAX_COMMENT_LEN = 300;
const MOBILE_QUERY = window.matchMedia('(max-width: 767px)');
const IS_PREVIEW = new URLSearchParams(window.location.search).get('preview') === '1';
const IS_LOCALHOST = ['localhost', '127.0.0.1'].includes(window.location.hostname);

const SPEAKER_OFF_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <line x1="22" y1="9" x2="16" y2="15"></line>
    <line x1="16" y1="9" x2="22" y2="15"></line>
  </svg>
`;

const SPEAKER_ON_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M15.5 8.5a5 5 0 0 1 0 7"></path>
    <path d="M19 5a9.5 9.5 0 0 1 0 14"></path>
  </svg>
`;

const CHECK_SEAL_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
`;

const state = {
  selectedIds: [],
  nominations: {},
  comments: {},
  searchQuery: '',
  activeCategory: 'all',
  visitorId: null,
  totalVoters: 0,
  alreadyVoted: false,
  submitting: false,
};

const el = {
  snowCanvas: document.getElementById('snow-canvas'),
  topBar: document.getElementById('top-bar'),
  demoPill: document.getElementById('demo-pill'),
  searchInput: document.getElementById('teacher-search'),
  searchClear: document.getElementById('search-clear'),
  searchSuggestions: document.getElementById('search-suggestions'),
  voteCount: document.getElementById('vote-count'),
  voteWord: document.getElementById('vote-word'),
  soundToggle: document.getElementById('sound-toggle'),
  soundIcon: document.getElementById('sound-icon'),
  votingView: document.getElementById('voting-view'),
  categoryLegend: document.getElementById('category-legend'),
  treeWrapper: document.getElementById('tree-wrapper'),
  treeBackdrop: document.getElementById('tree-backdrop'),
  treeTiers: document.getElementById('tree-tiers'),
  selectionDock: document.getElementById('selection-dock'),
  selectedCount: document.getElementById('selected-count'),
  selectionChips: document.getElementById('selection-chips'),
  openVoteModal: document.getElementById('open-vote-modal'),
  voteModal: document.getElementById('vote-modal'),
  modalClose: document.getElementById('modal-close'),
  modalCancel: document.getElementById('modal-cancel'),
  modalTeachersList: document.getElementById('modal-teachers-list'),
  modalError: document.getElementById('modal-error'),
  voteForm: document.getElementById('vote-form'),
  submitVoteBtn: document.getElementById('submit-vote-btn'),
  votedScreen: document.getElementById('voted-screen'),
  votedIcon: document.getElementById('voted-icon'),
  votedBadge: document.getElementById('voted-badge'),
  votedTitle: document.getElementById('voted-title'),
  votedMessage: document.getElementById('voted-message'),
  votedTotalCount: document.getElementById('voted-total-count'),
  votedTotalWord: document.getElementById('voted-total-word'),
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
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return fullName.slice(0, 2).toUpperCase();
}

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
 * ӘДЕПСІЗ СӨЗДЕР СҮЗГІСІ (ҚАЗАҚША / ОРЫСША / АҒЫЛШЫНША)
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
 * FINGERPRINTJS (ЖАСЫРЫН ҚҰРЫЛҒЫ ХЭШІ)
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
  try {
    if (window.FingerprintJS && typeof window.FingerprintJS.load === 'function') {
      const fp = await window.FingerprintJS.load();
      const result = await fp.get();
      if (result && result.visitorId) {
        return result.visitorId;
      }
    }
  } catch (err) {
    console.warn('FingerprintJS қолжетімсіз, резервтік хэш қолданылады:', err);
  }
  return fallbackDeviceHash();
}

/* ============================================================================
 * САНАУЫШ ПЕН ШАМ ЖАРЫҒЫ
 * ============================================================================ */

function updateVoteCounterUI(count) {
  state.totalVoters = Math.max(0, Number(count) || 0);
  el.voteCount.textContent = state.totalVoters;
  el.voteWord.textContent = 'дауыс';
  el.votedTotalCount.textContent = state.totalVoters;
  el.votedTotalWord.textContent = 'дауыс';

  const intensity = Math.min(1.3, Math.max(0.65, 0.65 + state.totalVoters / 65));
  document.documentElement.style.setProperty('--garland-intensity', intensity.toFixed(2));
}

/* ============================================================================
 * ҰСТАЗДАРДЫ АРАЛАСТЫРУ ЖӘНЕ САНАТ СҮЗГІСІ
 * ============================================================================ */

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

function renderCategoryLegend() {
  const allBtn = `
    <button
      type="button"
      class="legend-chip ${state.activeCategory === 'all' ? 'is-active' : ''}"
      data-category="all"
      aria-pressed="${state.activeCategory === 'all' ? 'true' : 'false'}"
    >Барлығы</button>
  `;

  const catButtons = Object.values(CATEGORIES)
    .map((cat) => {
      const active = state.activeCategory === cat.id;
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

  el.categoryLegend.innerHTML = allBtn + catButtons;
}

/* ============================================================================
 * БІРТҰТАС ИЛЛЮСТРАЦИЯЛЫҚ ШЫРША ЖӘНЕ ОЙЫНШЫҚТАР
 * ============================================================================ */

function buildTreeTiers(teachers, isMobile) {
  const tiers = [];
  let cursor = 0;

  if (isMobile) {
    const first = teachers.slice(0, 1);
    if (first.length) tiers.push(first);
    cursor = 1;
    while (cursor < teachers.length) {
      tiers.push(teachers.slice(cursor, cursor + 2));
      cursor += 2;
    }
    return tiers;
  }

  let rowPattern;
  if (teachers.length === 25) {
    rowPattern = [1, 3, 4, 5, 6, 6];
  } else {
    rowPattern = [];
    let remaining = teachers.length;
    let size = 1;
    while (remaining > 0) {
      const take = Math.min(remaining, size);
      rowPattern.push(take);
      remaining -= take;
      size = size === 1 ? 3 : Math.min(6, size + 1);
    }
  }

  for (const count of rowPattern) {
    if (cursor >= teachers.length) break;
    tiers.push(teachers.slice(cursor, cursor + count));
    cursor += count;
  }
  return tiers;
}

/**
 * Біртұтас сәулетті шырша SVG-сұлбасы + жіңішке жез гирлянда доғалары + жылы нүктелі шамдар.
 */
function buildUnifiedTreeBackdrop(isMobile) {
  const garlandArcs = isMobile
    ? [
        [120, 110, 500, 150, 880, 110, 4],
        [86, 250, 500, 296, 914, 250, 4],
        [70, 390, 500, 438, 930, 390, 4],
        [58, 530, 500, 578, 942, 530, 4],
        [50, 670, 500, 718, 950, 670, 4],
        [44, 810, 500, 858, 956, 810, 4],
      ]
    : [
        [410, 138, 500, 168, 590, 138, 4],
        [330, 290, 500, 336, 670, 290, 6],
        [248, 456, 500, 514, 752, 456, 7],
        [168, 628, 500, 694, 832, 628, 9],
        [98, 800, 500, 876, 902, 800, 10],
        [56, 950, 500, 1012, 944, 950, 8],
      ];

  const wirePaths = garlandArcs
    .map(
      ([x1, y1, cx, cy, x2, y2]) =>
        `<path d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" fill="none" stroke="rgba(214, 179, 106, 0.34)" stroke-width="${isMobile ? 1.5 : 1.3}" />`
    )
    .join('');

  const bulbsHtml = [];
  garlandArcs.forEach(([x1, y1, cx, cy, x2, y2, count], arcIdx) => {
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      const size = 4 + ((i + arcIdx) % 2) * 1.4;
      const delay = ((i * 0.61 + arcIdx * 0.83) % 4.0).toFixed(2);
      const dur = (2.8 + ((i + arcIdx) % 4) * 0.55).toFixed(2);
      bulbsHtml.push(
        `<span class="garland-bulb" style="left:${(x / 10).toFixed(1)}%; top:${(y / 10).toFixed(1)}%; --bulb-size:${size}px; --bulb-delay:${delay}s; --bulb-dur:${dur}s;"></span>`
      );
    }
  });

  if (isMobile) {
    return `
      <svg class="tree-backdrop-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        <defs>
          <linearGradient id="spruceBodyMob" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#193b2e" />
            <stop offset="48%" stop-color="#122d23" />
            <stop offset="100%" stop-color="#0d211a" />
          </linearGradient>
        </defs>
        <path
          d="M 500 0
             C 620 42, 760 88, 910 130
             Q 878 148, 932 230
             Q 896 252, 954 360
             Q 918 386, 968 500
             Q 930 526, 976 640
             Q 938 668, 982 785
             Q 940 818, 984 950
             Q 750 1000, 500 986
             Q 250 1000, 16 950
             Q 60 818, 18 785
             Q 62 668, 24 640
             Q 70 526, 32 500
             Q 82 386, 46 360
             Q 104 252, 68 230
             Q 122 148, 90 130
             C 240 88, 380 42, 500 0 Z"
          fill="url(#spruceBodyMob)"
          stroke="rgba(214, 179, 106, 0.2)"
          stroke-width="1.4"
        />
        ${wirePaths}
      </svg>
      ${bulbsHtml.join('')}
    `;
  }

  return `
    <svg class="tree-backdrop-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs>
        <linearGradient id="spruceDeep" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#1a3e30" />
          <stop offset="45%" stop-color="#132e24" />
          <stop offset="100%" stop-color="#0b1d17" />
        </linearGradient>
        <linearGradient id="spruceBough" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#224f3e" stop-opacity="0.7" />
          <stop offset="100%" stop-color="#0d231b" stop-opacity="0.1" />
        </linearGradient>
      </defs>

      <!-- Біртұтас шырша сұлбасы (қабат-қабат бұтақтармен) -->
      <path
        d="M 500 0
           C 535 58, 578 112, 628 164
           Q 596 172, 608 184
           C 656 242, 704 294, 756 346
           Q 714 358, 728 370
           C 778 428, 824 484, 868 544
           Q 822 558, 836 572
           C 886 634, 926 694, 958 758
           Q 914 776, 928 790
           C 962 848, 984 904, 996 966
           Q 880 998, 748 978
           Q 622 1004, 500 982
           Q 378 1004, 252 978
           Q 120 998, 4 966
           C 16 904, 38 848, 72 790
           Q 86 776, 42 758
           C 74 694, 114 634, 164 572
           Q 178 558, 132 544
           C 176 484, 222 428, 272 370
           Q 286 358, 244 346
           C 296 294, 344 242, 392 184
           Q 404 172, 372 164
           C 422 112, 465 58, 500 0 Z"
        fill="url(#spruceDeep)"
        stroke="rgba(214, 179, 106, 0.22)"
        stroke-width="1.2"
      />

      <!-- Ботаникалық көлеңке қатпарлары -->
      <path d="M 500 8 C 534 62, 574 114, 622 162 Q 500 198, 378 162 C 426 114, 466 62, 500 8 Z" fill="url(#spruceBough)" />
      <path d="M 500 170 C 568 232, 650 288, 742 340 Q 500 398, 258 340 C 350 288, 432 232, 500 170 Z" fill="url(#spruceBough)" />
      <path d="M 500 358 C 594 426, 710 486, 850 538 Q 500 606, 150 538 C 290 486, 406 426, 500 358 Z" fill="url(#spruceBough)" />
      <path d="M 500 560 C 626 632, 774 696, 940 750 Q 500 826, 60 750 C 226 696, 374 632, 500 560 Z" fill="url(#spruceBough)" />

      <!-- Орталық діңгек сызығының нәзік көлеңкесі -->
      <line x1="500" y1="24" x2="500" y2="965" stroke="rgba(214, 179, 106, 0.08)" stroke-width="1" />

      <!-- Жіңішке жез гирлянда доғалары -->
      ${wirePaths}
    </svg>
    ${bulbsHtml.join('')}
  `;
}

function buildOrnamentHtml(teacher, tierIdx, itemIdx, isMobile) {
  const cat = getCategoryById(teacher.category);
  const isSelected = state.selectedIds.includes(teacher.id);
  const isTopLone = tierIdx === 0 && itemIdx === 0;
  const offsetPatternDesktop = [-8, 8, -4, 10, -6, 6];
  const offsetPatternMobile = [-5, 6, -3, 5];
  const hangOffset = isTopLone
    ? 0
    : isMobile
      ? offsetPatternMobile[(tierIdx + itemIdx) % offsetPatternMobile.length]
      : offsetPatternDesktop[(tierIdx * 2 + itemIdx) % offsetPatternDesktop.length];

  const stringLen = isTopLone ? 16 : 14 + Math.max(0, hangOffset);
  const initials = getInitials(teacher.name);

  return `
    <button
      type="button"
      class="ornament ${isSelected ? 'is-selected' : ''}"
      data-teacher-id="${escapeHtml(teacher.id)}"
      aria-pressed="${isSelected ? 'true' : 'false'}"
      aria-label="${escapeHtml(teacher.name)}, ${escapeHtml(teacher.subject)}"
      style="
        --cat-main:${cat.colorMain};
        --cat-dark:${cat.colorDark};
        --cat-light:${cat.colorLight};
        --cat-glow:${cat.glow};
        --string-len:${stringLen}px;
        --hang-offset:${hangOffset}px;
      "
    >
      <span class="ornament__pendulum">
        <span class="ornament__string" aria-hidden="true"></span>
        <span class="ornament__cap" aria-hidden="true"></span>
        <span class="ornament__ball">
          <span class="ornament__ignite" aria-hidden="true"></span>
          <span class="ornament__monogram" aria-hidden="true">${escapeHtml(initials)}</span>
          <span class="ornament__check" aria-hidden="true">${CHECK_SEAL_SVG}</span>
        </span>
        <span class="ornament__label">
          <span class="ornament__name">${escapeHtml(teacher.shortName)}</span>
          <span class="ornament__subject">${escapeHtml(teacher.subject)}</span>
        </span>
      </span>
    </button>
  `;
}

function renderTree() {
  const isMobile = MOBILE_QUERY.matches;
  el.treeBackdrop.innerHTML = buildUnifiedTreeBackdrop(isMobile);

  const tiers = buildTreeTiers(DISPLAY_TEACHERS, isMobile);
  const totalTiers = tiers.length;

  el.treeTiers.innerHTML = tiers
    .map((group, idx) => {
      const progress = totalTiers > 1 ? idx / (totalTiers - 1) : 1;
      const desktopW = Math.round(320 + progress * 860);
      const mobileW = idx === 0 ? 220 : Math.min(360, Math.round(328 + progress * 32));

      return `
        <div
          class="tree-tier"
          style="--tier-desktop-w:${desktopW}px; --tier-mobile-w:${mobileW}px;"
        >
          <div class="tree-tier__ornaments">
            ${group.map((teacher, i) => buildOrnamentHtml(teacher, idx, i, isMobile)).join('')}
          </div>
        </div>
      `;
    })
    .join('');

  applyTreeFilters();
}

/* ============================================================================
 * ҰСТАЗДАРДЫ ТАҢДАУ
 * ============================================================================ */

function toggleTeacherSelection(teacherId) {
  const teacher = getTeacherById(teacherId);
  if (!teacher) return;

  const ornamentEl = el.treeTiers.querySelector(`.ornament[data-teacher-id="${teacherId}"]`);
  if (ornamentEl) {
    ornamentEl.classList.remove('is-swaying');
    void ornamentEl.offsetWidth;
    ornamentEl.classList.add('is-swaying');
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
    if (ornamentEl) {
      ornamentEl.classList.remove('is-igniting');
      void ornamentEl.offsetWidth;
      ornamentEl.classList.add('is-igniting');
      setTimeout(() => ornamentEl.classList.remove('is-igniting'), 680);
    }
  }

  syncSelectionUI();
}

function syncSelectionUI() {
  el.treeTiers.querySelectorAll('.ornament').forEach((node) => {
    const id = node.getAttribute('data-teacher-id');
    const selected = state.selectedIds.includes(id);
    node.classList.toggle('is-selected', selected);
    node.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });

  const count = state.selectedIds.length;
  el.selectedCount.textContent = count;
  el.openVoteModal.disabled = count === 0;

  if (count === 0) {
    el.selectionChips.innerHTML = '<span class="selection-chips__hint">Шыршадағы ойыншықтарды басыңыз</span>';
    return;
  }

  el.selectionChips.innerHTML = state.selectedIds
    .map((id) => {
      const t = getTeacherById(id);
      if (!t) return '';
      return `
        <span class="selected-chip">
          <span>${escapeHtml(t.shortName)}</span>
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

/* ============================================================================
 * ІЗДЕУ ЖӘНЕ СҮЗГІ
 * ============================================================================ */

function teacherMatchesQuery(teacher, q) {
  if (!q) return true;
  const cat = getCategoryById(teacher.category);
  const haystack = `${teacher.name} ${teacher.shortName} ${teacher.subject} ${cat.label}`.toLowerCase();
  return haystack.includes(q);
}

function applyTreeFilters() {
  const q = state.searchQuery.trim().toLowerCase();
  const cat = state.activeCategory;
  const hasFilter = Boolean(q) || cat !== 'all';

  el.treeTiers.querySelectorAll('.ornament').forEach((node) => {
    const id = node.getAttribute('data-teacher-id');
    const t = getTeacherById(id);
    if (!hasFilter) {
      node.classList.remove('is-dimmed', 'is-match');
      return;
    }
    const matchesCat = cat === 'all' || (t && t.category === cat);
    const matchesQuery = !q || (t && teacherMatchesQuery(t, q));
    const matches = matchesCat && matchesQuery;
    node.classList.toggle('is-dimmed', !matches);
    node.classList.toggle('is-match', matches);
  });
}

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

function scrollToTeacher(teacherId) {
  const node = el.treeTiers.querySelector(`.ornament[data-teacher-id="${teacherId}"]`);
  if (!node) return;

  el.searchSuggestions.hidden = true;
  node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  node.classList.remove('is-highlighted', 'is-swaying');
  void node.offsetWidth;
  node.classList.add('is-highlighted', 'is-swaying');
}

/* ============================================================================
 * МОДАЛДЫ ТЕРЕЗЕ ЖӘНЕ ЖІБЕРУ
 * ============================================================================ */

function openModal() {
  if (state.selectedIds.length === 0) return;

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
  document.body.classList.add('modal-open');
}

function closeModal() {
  el.voteModal.hidden = true;
  document.body.classList.remove('modal-open');
}

function launchConfetti() {
  if (typeof window.confetti !== 'function') return;

  const colors = ['#d6b36a', '#f4efe4', '#246b53', '#99313d', '#2d5a87'];
  window.confetti({
    particleCount: 80,
    spread: 72,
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
  el.votingView.hidden = true;
  el.selectionDock.hidden = true;
  el.searchInput.closest('.search-wrap').style.visibility = 'hidden';
  el.votedScreen.hidden = false;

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
  } else if (IS_LOCALHOST) {
    el.demoResetBtn.hidden = false;
    el.demoResetBtn.textContent = 'Шыршаны алдын ала қарау';
  } else {
    el.demoResetBtn.hidden = true;
  }

  updateVoteCounterUI(state.totalVoters);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function handleVoteSubmit(e) {
  e.preventDefault();
  if (state.submitting) return;

  if (IS_PREVIEW) {
    showToast('Алдын ала қарау режимі: дауыс жіберілмейді', 'info');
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
      localStorage.setItem(getVotedStorageKey(), new Date().toISOString());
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

    localStorage.setItem(getVotedStorageKey(), new Date().toISOString());
    updateVoteCounterUI(result.totalVoters);

    closeModal();
    showVotedScreen('just-voted');
    soundFX.playSuccess();
    launchConfetti();
  } catch (err) {
    console.error('Дауыс жіберу қатесі:', err);
    if (err && err.code === 'ALREADY_VOTED') {
      localStorage.setItem(getVotedStorageKey(), new Date().toISOString());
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
  el.treeTiers.addEventListener('click', (e) => {
    const ornament = e.target.closest('.ornament');
    if (!ornament) return;
    toggleTeacherSelection(ornament.getAttribute('data-teacher-id'));
  });

  el.selectionChips.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-id]');
    if (!removeBtn) return;
    const id = removeBtn.getAttribute('data-remove-id');
    const idx = state.selectedIds.indexOf(id);
    if (idx !== -1) {
      state.selectedIds.splice(idx, 1);
      soundFX.playDeselect();
      syncSelectionUI();
    }
  });

  el.categoryLegend.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-category]');
    if (!chip) return;
    const catId = chip.getAttribute('data-category');
    state.activeCategory =
      catId === 'all' || state.activeCategory === catId ? 'all' : catId;

    el.categoryLegend.querySelectorAll('[data-category]').forEach((btn) => {
      const active = btn.getAttribute('data-category') === state.activeCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    applyTreeFilters();
  });

  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value;
    applyTreeFilters();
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
      if (first) scrollToTeacher(first.id);
    } else if (e.key === 'Escape') {
      el.searchSuggestions.hidden = true;
    }
  });

  el.searchClear.addEventListener('click', () => {
    state.searchQuery = '';
    el.searchInput.value = '';
    applyTreeFilters();
    renderSuggestions();
    el.searchInput.focus();
  });

  el.searchSuggestions.addEventListener('click', (e) => {
    const item = e.target.closest('[data-focus-id]');
    if (!item) return;
    scrollToTeacher(item.getAttribute('data-focus-id'));
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#search-wrap')) {
      el.searchSuggestions.hidden = true;
    }
  });

  el.soundToggle.addEventListener('click', () => {
    const enabled = soundFX.toggle();
    el.soundToggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    el.soundToggle.setAttribute(
      'aria-label',
      enabled ? 'Дыбыстарды өшіру' : 'Жаңа жылдық дыбыстарды қосу'
    );
    el.soundIcon.innerHTML = enabled ? SPEAKER_ON_SVG : SPEAKER_OFF_SVG;
    showToast(enabled ? 'Дыбыстар қосылды' : 'Дыбыстар өшірілді', 'info');
  });

  el.openVoteModal.addEventListener('click', openModal);
  el.modalClose.addEventListener('click', closeModal);
  el.modalCancel.addEventListener('click', closeModal);
  el.voteModal.addEventListener('click', (e) => {
    if (e.target === el.voteModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.voteModal.hidden) closeModal();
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
      state.selectedIds = [];
      state.nominations = {};
      state.comments = {};
      el.votedScreen.hidden = true;
      el.votingView.hidden = false;
      el.selectionDock.hidden = false;
      el.searchInput.closest('.search-wrap').style.visibility = '';
      renderTree();
      syncSelectionUI();
      showToast('Демо-дауыс тазартылды. Қайта тексеруге болады.', 'info');
      return;
    }
    if (IS_LOCALHOST) {
      localStorage.removeItem(getVotedStorageKey());
      window.location.href = './index.html?preview=1';
    }
  });

  if (typeof MOBILE_QUERY.addEventListener === 'function') {
    MOBILE_QUERY.addEventListener('change', renderTree);
  } else if (typeof MOBILE_QUERY.addListener === 'function') {
    MOBILE_QUERY.addListener(renderTree);
  }
}

/* ============================================================================
 * ІСКЕ ҚОСУ
 * ============================================================================ */

async function init() {
  initWinterSky(el.snowCanvas);
  renderCategoryLegend();
  renderTree();
  syncSelectionUI();
  bindEvents();

  if (IS_PREVIEW) {
    el.demoPill.textContent = 'Алдын ала қарау режимі: дауыс жіберілмейді';
    el.demoPill.hidden = false;
  } else if (DEMO_MODE) {
    el.demoPill.hidden = false;
  }

  const [totalResult, visitorId] = await Promise.all([
    getTotalVoters().catch((err) => {
      console.warn('Дауыс санын алу мүмкін болмады:', err);
      return 0;
    }),
    getVisitorId(),
  ]);

  state.visitorId = visitorId;
  updateVoteCounterUI(totalResult);

  if (IS_PREVIEW) {
    return;
  }

  const votedLocally = Boolean(localStorage.getItem(getVotedStorageKey()));
  let votedInDb = false;
  try {
    votedInDb = await hasFingerprintVoted(visitorId);
  } catch (err) {
    console.warn('Базадан fingerprint тексеру мүмкін болмады:', err);
  }

  if (votedLocally || votedInDb) {
    showVotedScreen('already-voted');
  }
}

init();
