/**
 * ЖАБЫҚ ӘКІМШІЛІК ПАНЕЛІ (admin.html)
 * -----------------------------------
 * - Email/құпиясөз арқылы кіру (Firebase Auth) немесе DEMO_MODE батырмасы
 * - KPI карталары, динамикалық биіктіктегі Chart.js рейтинг диаграммасы
 * - Номинация көшбасшылары кестесі
 * - Пікірлер модерациясы (сүзгілер, іздеу, Жасыру/Көрсету)
 * - CSV экспорты (Excel, UTF-8 BOM)
 * - Жаңа жылдық PNG ашықхат генераторы (html2canvas)
 */

import {
  NOMINATIONS,
  TEACHERS,
  getCategoryById,
  getTeacherById,
} from './teachers.js';
import {
  DEMO_MODE,
  clearAllVotingData,
  fetchAllVotes,
  onAuthChange,
  signInAdmin,
  signInDemoAdmin,
  signOutAdmin,
  toggleCommentVisibility,
} from './firebase-config.js';

const adminState = {
  user: null,
  votes: [],
  stats: null,
  chartInstance: null,
  selectedPostcardTeacherId: TEACHERS[0] ? TEACHERS[0].id : '',
  selectedPostcardCommentKeys: new Set(),
  toastTimer: null,
};

const el = {
  demoBanner: document.getElementById('demo-banner'),
  loginView: document.getElementById('login-view'),
  loginForm: document.getElementById('login-form'),
  adminEmail: document.getElementById('admin-email'),
  adminPassword: document.getElementById('admin-password'),
  loginError: document.getElementById('login-error'),
  loginSubmitBtn: document.getElementById('login-submit-btn'),
  demoLoginBox: document.getElementById('demo-login-box'),
  demoLoginBtn: document.getElementById('demo-login-btn'),
  dashboardView: document.getElementById('dashboard-view'),
  adminUserEmail: document.getElementById('admin-user-email'),
  refreshBtn: document.getElementById('refresh-btn'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
  clearDataBtn: document.getElementById('clear-data-btn'),
  clearDataModal: document.getElementById('clear-data-modal'),
  clearModalClose: document.getElementById('clear-modal-close'),
  clearCancelBtn: document.getElementById('clear-cancel-btn'),
  clearConfirmInput: document.getElementById('clear-confirm-input'),
  clearConfirmBtn: document.getElementById('clear-confirm-btn'),
  logoutBtn: document.getElementById('logout-btn'),
  kpiVoters: document.getElementById('kpi-voters'),
  kpiSelections: document.getElementById('kpi-selections'),
  kpiComments: document.getElementById('kpi-comments'),
  kpiCommentsHint: document.getElementById('kpi-comments-hint'),
  kpiNomLeader: document.getElementById('kpi-nom-leader'),
  kpiNomLeaderHint: document.getElementById('kpi-nom-leader-hint'),
  chartContainer: document.getElementById('chart-container'),
  ratingChartCanvas: document.getElementById('rating-chart'),
  nomLeadersBody: document.getElementById('nomination-leaders-body'),
  filterTeacher: document.getElementById('filter-teacher'),
  filterSearch: document.getElementById('filter-search'),
  filterVisibility: document.getElementById('filter-visibility'),
  commentsFilteredCount: document.getElementById('comments-filtered-count'),
  commentsList: document.getElementById('comments-list'),
  postcardTeacher: document.getElementById('postcard-teacher'),
  postcardSelectedCount: document.getElementById('postcard-selected-count'),
  postcardChecklist: document.getElementById('postcard-checklist'),
  downloadPostcardBtn: document.getElementById('download-postcard-btn'),
  postcardPreview: document.getElementById('postcard-preview'),
  pcOrnament: document.getElementById('pc-ornament'),
  pcName: document.getElementById('pc-name'),
  pcSubject: document.getElementById('pc-subject'),
  pcNomination: document.getElementById('pc-nomination'),
  pcQuotes: document.getElementById('pc-quotes'),
  pcMeta: document.getElementById('pc-meta'),
  toast: document.getElementById('admin-toast'),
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

function showToast(message) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(adminState.toastTimer);
  adminState.toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, 2800);
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('kk-KZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function translitSlug(str) {
  const map = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
    ә: 'a', і: 'i', ң: 'n', ғ: 'g', ү: 'u', ұ: 'u', қ: 'q', ө: 'o', һ: 'h',
  };
  return String(str || 'teacher')
    .toLowerCase()
    .split('')
    .map((ch) => (ch in map ? map[ch] : /[a-z0-9]/.test(ch) ? ch : '_'))
    .join('')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
}

function csvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

/* ============================================================================
 * ДЕРЕКТЕРДІ ЖИНАҚТАУ
 * ============================================================================ */

function computeStats(votes) {
  const byTeacher = new Map();
  TEACHERS.forEach((t) => {
    byTeacher.set(t.id, {
      teacher: t,
      votes: 0,
      nominationsCount: 0,
      nominations: {},
      comments: [],
    });
  });

  let totalSelections = 0;
  let totalComments = 0;
  let hiddenComments = 0;
  const allComments = [];

  votes.forEach((vote) => {
    const selections = Array.isArray(vote.selections) ? vote.selections : [];
    selections.forEach((sel, idx) => {
      totalSelections += 1;
      const teacher = getTeacherById(sel.teacherId);
      if (!byTeacher.has(sel.teacherId)) {
        byTeacher.set(sel.teacherId, {
          teacher: teacher || {
            id: sel.teacherId,
            name: sel.teacherName || sel.teacherId,
            shortName: sel.teacherName || sel.teacherId,
            subject: '—',
            category: 'exact',
          },
          votes: 0,
          nominationsCount: 0,
          nominations: {},
          comments: [],
        });
      }

      const entry = byTeacher.get(sel.teacherId);
      entry.votes += 1;

      if (sel.nomination) {
        entry.nominationsCount += 1;
        entry.nominations[sel.nomination] = (entry.nominations[sel.nomination] || 0) + 1;
      }

      const text = (sel.comment || '').trim();
      if (text) {
        totalComments += 1;
        const isHidden = Boolean(sel.hidden);
        if (isHidden) hiddenComments += 1;

        const commentObj = {
          key: `${vote.id}__${idx}`,
          voteId: vote.id,
          selectionIndex: idx,
          teacherId: sel.teacherId,
          teacherName: entry.teacher.name,
          subject: entry.teacher.subject,
          nomination: sel.nomination || '',
          comment: text,
          hidden: isHidden,
          createdAt: vote.createdAt,
        };
        entry.comments.push(commentObj);
        allComments.push(commentObj);
      }
    });
  });

  const ranking = Array.from(byTeacher.values()).sort(
    (a, b) =>
      b.votes - a.votes ||
      b.nominationsCount - a.nominationsCount ||
      a.teacher.name.localeCompare(b.teacher.name, 'kk')
  );

  const nomLeader = [...ranking].sort(
    (a, b) => b.nominationsCount - a.nominationsCount || b.votes - a.votes
  )[0] || null;

  const nominationLeaders = NOMINATIONS.map((nom) => {
    let maxCount = 0;
    let leaders = [];
    ranking.forEach((entry) => {
      const c = entry.nominations[nom.label] || 0;
      if (c > maxCount) {
        maxCount = c;
        leaders = [entry.teacher];
      } else if (c > 0 && c === maxCount) {
        leaders.push(entry.teacher);
      }
    });
    return { nomination: nom, count: maxCount, leaders };
  });

  return {
    totalVoters: votes.length,
    totalSelections,
    totalComments,
    hiddenComments,
    ranking,
    nomLeader,
    nominationLeaders,
    allComments,
    byTeacher,
  };
}

/* ============================================================================
 * ПАНЕЛЬДІ КӨРСЕТУ
 * ============================================================================ */

function populateTeacherSelects() {
  const teacherOptions = adminState.stats.ranking
    .map(
      (entry) =>
        `<option value="${escapeHtml(entry.teacher.id)}">${escapeHtml(entry.teacher.name)} (${entry.votes})</option>`
    )
    .join('');

  const prevFilter = el.filterTeacher.value || 'all';
  el.filterTeacher.innerHTML = `<option value="all">Барлық ұстаздар</option>${teacherOptions}`;
  el.filterTeacher.value =
    Array.from(el.filterTeacher.options).some((o) => o.value === prevFilter)
      ? prevFilter
      : 'all';

  const prevPostcard = adminState.selectedPostcardTeacherId;
  el.postcardTeacher.innerHTML = teacherOptions;
  if (Array.from(el.postcardTeacher.options).some((o) => o.value === prevPostcard)) {
    el.postcardTeacher.value = prevPostcard;
  } else if (adminState.stats.ranking.length > 0) {
    const withComments = adminState.stats.ranking.find((e) =>
      e.comments.some((c) => !c.hidden)
    );
    adminState.selectedPostcardTeacherId = withComments
      ? withComments.teacher.id
      : adminState.stats.ranking[0].teacher.id;
    el.postcardTeacher.value = adminState.selectedPostcardTeacherId;
  }
}

function renderKPIs() {
  const s = adminState.stats;
  el.kpiVoters.textContent = s.totalVoters;
  el.kpiSelections.textContent = s.totalSelections;
  el.kpiComments.textContent = s.totalComments;
  el.kpiCommentsHint.textContent = `ашық: ${s.totalComments - s.hiddenComments}, жасырылғаны: ${s.hiddenComments}`;

  if (s.nomLeader && s.nomLeader.nominationsCount > 0) {
    el.kpiNomLeader.textContent = s.nomLeader.teacher.shortName;
    el.kpiNomLeaderHint.textContent = `${s.nomLeader.nominationsCount} номинация (${s.nomLeader.teacher.subject})`;
  } else {
    el.kpiNomLeader.textContent = '—';
    el.kpiNomLeaderHint.textContent = 'әзірге белгі жоқ';
  }
}

function renderChart() {
  if (typeof window.Chart !== 'function') {
    console.warn('Chart.js жүктелмеген');
    return;
  }

  const ranking = adminState.stats.ranking;
  const dynamicHeight = Math.max(420, ranking.length * 36);
  el.chartContainer.style.height = `${dynamicHeight}px`;

  if (adminState.chartInstance) {
    adminState.chartInstance.destroy();
    adminState.chartInstance = null;
  }

  const labels = ranking.map((e) => `${e.teacher.shortName} · ${e.teacher.subject}`);
  const data = ranking.map((e) => e.votes);
  const bgColors = ranking.map((e) => getCategoryById(e.teacher.category).colorMain);
  const borderColors = ranking.map((e) => getCategoryById(e.teacher.category).colorLight);

  adminState.chartInstance = new window.Chart(el.ratingChartCanvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Дауыс саны',
          data,
          backgroundColor: bgColors,
          borderColor: borderColors,
          borderWidth: 1,
          borderRadius: 4,
          barPercentage: 0.72,
          categoryPercentage: 0.82,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 420 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0d1c17',
          titleColor: '#edd39c',
          bodyColor: '#f4efe4',
          borderColor: 'rgba(214, 179, 106, 0.35)',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title(items) {
              return ranking[items[0].dataIndex].teacher.name;
            },
            label(item) {
              const entry = ranking[item.dataIndex];
              return ` Дауыс: ${entry.votes} | Номинация: ${entry.nominationsCount} | Пікір: ${entry.comments.length}`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: 'rgba(244, 239, 228, 0.7)',
            font: { family: 'Golos Text, sans-serif', size: 12 },
          },
          grid: { color: 'rgba(244, 239, 228, 0.08)' },
        },
        y: {
          ticks: {
            autoSkip: false,
            color: '#f4efe4',
            font: { family: 'Golos Text, sans-serif', size: 12, weight: '500' },
          },
          grid: { display: false },
        },
      },
    },
  });
}

function renderNominationLeaders() {
  const rows = adminState.stats.nominationLeaders
    .map((item) => {
      if (item.count === 0 || item.leaders.length === 0) {
        return `
          <tr>
            <td><strong>${escapeHtml(item.nomination.label)}</strong></td>
            <td style="color:rgba(244,239,228,0.48);">Әзірге дауыс жоқ</td>
            <td>—</td>
            <td class="text-right"><span class="nom-count-badge">0</span></td>
          </tr>
        `;
      }
      const names = item.leaders.map((t) => escapeHtml(t.name)).join('<br>');
      const subjects = item.leaders.map((t) => escapeHtml(t.subject)).join('<br>');
      return `
        <tr>
          <td><strong>${escapeHtml(item.nomination.label)}</strong></td>
          <td>${names}</td>
          <td style="color:rgba(244,239,228,0.72);">${subjects}</td>
          <td class="text-right"><span class="nom-count-badge">${item.count}</span></td>
        </tr>
      `;
    })
    .join('');

  el.nomLeadersBody.innerHTML = rows;
}

function getFilteredComments() {
  const teacherId = el.filterTeacher.value;
  const query = el.filterSearch.value.trim().toLowerCase();
  const vis = el.filterVisibility.value;

  return adminState.stats.allComments.filter((c) => {
    if (teacherId !== 'all' && c.teacherId !== teacherId) return false;
    if (vis === 'visible' && c.hidden) return false;
    if (vis === 'hidden' && !c.hidden) return false;
    if (query) {
      const hay = `${c.comment} ${c.teacherName} ${c.subject} ${c.nomination}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

function renderComments() {
  const items = getFilteredComments();
  el.commentsFilteredCount.textContent = `${items.length} пікір`;

  if (!items.length) {
    el.commentsList.innerHTML = '<div class="empty-state">Таңдалған сүзгі бойынша пікір табылмады.</div>';
    return;
  }

  el.commentsList.innerHTML = items
    .map(
      (c) => `
      <article class="comment-item ${c.hidden ? 'is-hidden' : ''}">
        <div class="comment-item__top">
          <div class="comment-item__meta">
            <span class="comment-teacher">${escapeHtml(c.teacherName)}</span>
            <span class="comment-subject">${escapeHtml(c.subject)}</span>
            ${c.nomination ? `<span class="comment-nom-pill">${escapeHtml(c.nomination)}</span>` : ''}
            ${c.hidden ? '<span class="comment-hidden-pill">Жасырылған</span>' : ''}
          </div>
          <span class="comment-date">${escapeHtml(formatDate(c.createdAt))}</span>
        </div>

        <p class="comment-text">${escapeHtml(c.comment)}</p>

        <div class="comment-item__actions">
          <button
            type="button"
            class="btn-mod ${c.hidden ? 'btn-mod--show' : ''}"
            data-toggle-vote="${escapeHtml(c.voteId)}"
            data-toggle-idx="${c.selectionIndex}"
            data-next-hidden="${c.hidden ? '0' : '1'}"
          >
            ${c.hidden ? 'Көрсету' : 'Жасыру'}
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

/* ============================================================================
 * PNG АШЫҚХАТ ГЕНЕРАТОРЫ
 * ============================================================================ */

function getTopNominationForTeacher(entry) {
  let bestLabel = '';
  let bestCount = 0;
  Object.entries(entry.nominations || {}).forEach(([label, count]) => {
    if (count > bestCount) {
      bestCount = count;
      bestLabel = label;
    }
  });
  return bestLabel;
}

function renderPostcardChecklist(autoSelect = false) {
  const teacherId = adminState.selectedPostcardTeacherId;
  const entry = adminState.stats.byTeacher.get(teacherId);
  if (!entry) {
    el.postcardChecklist.innerHTML = '<div class="empty-state">Ұстаз таңдалмаған.</div>';
    return;
  }

  const visibleComments = entry.comments.filter((c) => !c.hidden);

  if (autoSelect) {
    adminState.selectedPostcardCommentKeys = new Set(
      visibleComments.slice(0, 4).map((c) => c.key)
    );
  } else {
    const valid = new Set(visibleComments.map((c) => c.key));
    adminState.selectedPostcardCommentKeys = new Set(
      Array.from(adminState.selectedPostcardCommentKeys).filter((k) => valid.has(k))
    );
  }

  if (!visibleComments.length) {
    el.postcardChecklist.innerHTML =
      '<div class="empty-state">Бұл ұстазға әзірге ашық пікір жоқ. Басқа ұстазды таңдаңыз немесе жасырылған пікірді ашыңыз.</div>';
  } else {
    el.postcardChecklist.innerHTML = visibleComments
      .map((c) => {
        const checked = adminState.selectedPostcardCommentKeys.has(c.key);
        return `
          <label class="pc-check-item">
            <input type="checkbox" data-pc-key="${escapeHtml(c.key)}" ${checked ? 'checked' : ''} />
            <span>${escapeHtml(c.comment)}</span>
          </label>
        `;
      })
      .join('');
  }

  renderPostcardPreview();
}

function renderPostcardPreview() {
  const entry = adminState.stats.byTeacher.get(adminState.selectedPostcardTeacherId);
  if (!entry) return;

  const { teacher } = entry;
  const cat = getCategoryById(teacher.category);
  const topNom = getTopNominationForTeacher(entry);

  el.pcOrnament.textContent = getInitials(teacher.name);
  el.pcOrnament.style.background = `radial-gradient(circle at 32% 28%, ${cat.colorMain} 0%, ${cat.colorDark} 100%)`;
  el.pcName.textContent = teacher.name;
  el.pcSubject.textContent = teacher.subject;

  if (topNom) {
    el.pcNomination.textContent = `Басты номинация: ${topNom}`;
    el.pcNomination.hidden = false;
  } else {
    el.pcNomination.hidden = true;
  }

  const chosen = entry.comments.filter(
    (c) => !c.hidden && adminState.selectedPostcardCommentKeys.has(c.key)
  );
  el.postcardSelectedCount.textContent = `${chosen.length} таңдалды`;

  if (!chosen.length) {
    el.pcQuotes.innerHTML =
      '<div class="postcard-quote" style="text-align:center;">Жаңа жыл сізге шабыт, зор денсаулық және қуанышты күндер әкелсін!</div>';
  } else {
    el.pcQuotes.innerHTML = chosen
      .map((c) => `<div class="postcard-quote">«${escapeHtml(c.comment)}»</div>`)
      .join('');
  }

  el.pcMeta.textContent = `Мектептің жаңа жылдық шыршасы · Дауыс: ${entry.votes}`;
}

async function downloadPostcardPng() {
  if (typeof window.html2canvas !== 'function') {
    showToast('Қате: html2canvas кітапханасы жүктелмеген.');
    return;
  }

  const entry = adminState.stats.byTeacher.get(adminState.selectedPostcardTeacherId);
  if (!entry) return;

  el.downloadPostcardBtn.disabled = true;
  el.downloadPostcardBtn.textContent = 'PNG дайындалуда...';

  try {
    const canvas = await window.html2canvas(el.postcardPreview, {
      scale: 2,
      backgroundColor: '#0a1712',
      useCORS: true,
      logging: false,
    });
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `quttyqtau_${translitSlug(entry.teacher.shortName)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`${entry.teacher.shortName} үшін ашықхат сақталды`);
  } catch (err) {
    console.error('PNG жасау қатесі:', err);
    showToast('Ашықхатты жасау мүмкін болмады. Қайта көріңіз.');
  } finally {
    el.downloadPostcardBtn.disabled = false;
    el.downloadPostcardBtn.textContent = 'PNG ашықхатты жүктеу';
  }
}

/* ============================================================================
 * CSV ЭКСПОРТЫ (EXCEL, UTF-8 BOM)
 * ============================================================================ */

function exportCsv() {
  const s = adminState.stats;
  if (!s) return;

  const lines = [];
  lines.push(['ҰСТАЗДАР РЕЙТИНГІ'].map(csvCell).join(';'));
  lines.push(
    [
      'Орын',
      'Ұстаздың аты-жөні',
      'Пәні',
      'Санаты',
      'Барлық дауыс',
      'Барлық номинация',
      ...NOMINATIONS.map((n) => n.label),
      'Ашық пікір саны',
    ]
      .map(csvCell)
      .join(';')
  );

  s.ranking.forEach((entry, idx) => {
    const cat = getCategoryById(entry.teacher.category);
    const visCount = entry.comments.filter((c) => !c.hidden).length;
    lines.push(
      [
        idx + 1,
        entry.teacher.name,
        entry.teacher.subject,
        cat.label,
        entry.votes,
        entry.nominationsCount,
        ...NOMINATIONS.map((n) => entry.nominations[n.label] || 0),
        visCount,
      ]
        .map(csvCell)
        .join(';')
    );
  });

  lines.push('');
  lines.push(['ОҚУШЫЛАРДЫҢ ПІКІРЛЕРІ'].map(csvCell).join(';'));
  lines.push(
    ['Күні', 'Ұстаз', 'Пәні', 'Номинация', 'Күйі', 'Пікір']
      .map(csvCell)
      .join(';')
  );

  s.allComments.forEach((c) => {
    lines.push(
      [
        formatDate(c.createdAt),
        c.teacherName,
        c.subject,
        c.nomination || '—',
        c.hidden ? 'Жасырылған' : 'Ашық',
        c.comment,
      ]
        .map(csvCell)
        .join(';')
    );
  });

  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zhana_zhyl_dauys_beru_${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('CSV (Excel) файлы жүктелді');
}

/* ============================================================================
 * ДЕРЕКТЕРДІ ЖҮКТЕУ ЖӘНЕ АВТОРИЗАЦИЯ
 * ============================================================================ */

async function loadDashboardData({ keepPostcardSelection = false } = {}) {
  el.refreshBtn.disabled = true;
  try {
    const votes = await fetchAllVotes();
    adminState.votes = votes;
    adminState.stats = computeStats(votes);

    renderKPIs();
    populateTeacherSelects();
    renderChart();
    renderNominationLeaders();
    renderComments();
    renderPostcardChecklist(!keepPostcardSelection);
  } catch (err) {
    console.error('Нәтижелерді жүктеу қатесі:', err);
    showToast('Деректерді жүктеу мүмкін болмады. Firestore ережелерін тексеріңіз.');
  } finally {
    el.refreshBtn.disabled = false;
  }
}

function handleAuthState(user) {
  adminState.user = user;
  if (!user) {
    el.dashboardView.hidden = true;
    el.loginView.hidden = false;
    return;
  }

  el.loginView.hidden = true;
  el.dashboardView.hidden = false;
  el.adminUserEmail.textContent = user.isDemo
    ? 'Демо-әкімші (localStorage)'
    : user.email || 'Әкімші';
  loadDashboardData();
}

function bindEvents() {
  el.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.loginError.hidden = true;

    if (DEMO_MODE) {
      el.loginError.textContent =
        'Қазір DEMO MODE қосулы. Төмендегі «Демо-режимге кіру» батырмасын басыңыз.';
      el.loginError.hidden = false;
      return;
    }

    const email = el.adminEmail.value.trim();
    const password = el.adminPassword.value;
    if (!email || !password) {
      el.loginError.textContent = 'Электрондық пошта мен құпиясөзді енгізіңіз.';
      el.loginError.hidden = false;
      return;
    }

    el.loginSubmitBtn.disabled = true;
    el.loginSubmitBtn.textContent = 'Кіру...';
    try {
      await signInAdmin(email, password);
    } catch (err) {
      console.error('Кіру қатесі:', err);
      el.loginError.textContent = 'Электрондық пошта немесе құпиясөз қате.';
      el.loginError.hidden = false;
    } finally {
      el.loginSubmitBtn.disabled = false;
      el.loginSubmitBtn.textContent = 'Кіру';
    }
  });

  el.demoLoginBtn.addEventListener('click', () => {
    signInDemoAdmin();
  });

  el.logoutBtn.addEventListener('click', () => {
    signOutAdmin();
  });

  el.refreshBtn.addEventListener('click', () => {
    loadDashboardData({ keepPostcardSelection: true });
    showToast('Деректер жаңартылды');
  });

  el.exportCsvBtn.addEventListener('click', exportCsv);

  // Барлық деректерді растау арқылы тазарту
  const openClearModal = () => {
    el.clearConfirmInput.value = '';
    el.clearConfirmBtn.disabled = true;
    el.clearDataModal.hidden = false;
    el.clearConfirmInput.focus();
  };

  const closeClearModal = () => {
    el.clearDataModal.hidden = true;
    el.clearConfirmInput.value = '';
    el.clearConfirmBtn.disabled = true;
  };

  el.clearDataBtn.addEventListener('click', openClearModal);
  el.clearModalClose.addEventListener('click', closeClearModal);
  el.clearCancelBtn.addEventListener('click', closeClearModal);
  el.clearDataModal.addEventListener('click', (e) => {
    if (e.target === el.clearDataModal) closeClearModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.clearDataModal.hidden) closeClearModal();
  });

  el.clearConfirmInput.addEventListener('input', () => {
    const ok = el.clearConfirmInput.value.trim().toUpperCase() === 'ТАЗАРТУ';
    el.clearConfirmBtn.disabled = !ok;
  });

  el.clearConfirmBtn.addEventListener('click', async () => {
    if (el.clearConfirmInput.value.trim().toUpperCase() !== 'ТАЗАРТУ') return;

    el.clearConfirmBtn.disabled = true;
    el.clearConfirmBtn.textContent = 'Өшірілуде...';
    try {
      const res = await clearAllVotingData();
      closeClearModal();
      await loadDashboardData();
      const suffix = DEMO_MODE
        ? ' (Demo Mode)'
        : ` (дауыс: ${res.deletedVotes}, құрылғы: ${res.deletedFingerprints})`;
      showToast(`Барлық деректер тазартылды${suffix}`);
    } catch (err) {
      console.error('Деректерді тазарту қатесі:', err);
      showToast('Тазарту мүмкін болмады. Жаңартылған firestore.rules файлын жариялаңыз.');
      el.clearConfirmBtn.disabled = false;
    } finally {
      el.clearConfirmBtn.textContent = 'Барлығын өшіру';
    }
  });

  el.filterTeacher.addEventListener('change', renderComments);
  el.filterSearch.addEventListener('input', renderComments);
  el.filterVisibility.addEventListener('change', renderComments);

  el.commentsList.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-toggle-vote]');
    if (!btn) return;

    const voteId = btn.getAttribute('data-toggle-vote');
    const selectionIndex = Number(btn.getAttribute('data-toggle-idx'));
    const nextHidden = btn.getAttribute('data-next-hidden') === '1';

    btn.disabled = true;
    try {
      await toggleCommentVisibility(voteId, selectionIndex, nextHidden);
      await loadDashboardData({ keepPostcardSelection: true });
      showToast(nextHidden ? 'Пікір жасырылды' : 'Пікір қайта ашылды');
    } catch (err) {
      console.error('Модерация қатесі:', err);
      showToast('Пікір күйін өзгерту мүмкін болмады.');
      btn.disabled = false;
    }
  });

  el.postcardTeacher.addEventListener('change', () => {
    adminState.selectedPostcardTeacherId = el.postcardTeacher.value;
    renderPostcardChecklist(true);
  });

  el.postcardChecklist.addEventListener('change', (e) => {
    const cb = e.target.closest('input[type="checkbox"][data-pc-key]');
    if (!cb) return;
    const key = cb.getAttribute('data-pc-key');
    if (cb.checked) {
      adminState.selectedPostcardCommentKeys.add(key);
    } else {
      adminState.selectedPostcardCommentKeys.delete(key);
    }
    renderPostcardPreview();
  });

  el.downloadPostcardBtn.addEventListener('click', downloadPostcardPng);
}

function init() {
  if (DEMO_MODE) {
    el.demoBanner.hidden = false;
    el.demoLoginBox.hidden = false;
  }

  bindEvents();
  onAuthChange(handleAuthState);
}

init();
