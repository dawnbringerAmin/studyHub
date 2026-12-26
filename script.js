let grimoires = [];
const NOTES_STORAGE_KEY = "firelink_grimoire_notes_v1";
const LORE_PASSCODE_KEY = "firelink_lore_passcode_v1";
const NUTRITION_API_URL = "https://nutrition-bot.6fvk4hn7i4lbf6607x7w78-59q5u0t.workers.dev/api/nutrition";

const DEFAULT_NUTRITION_PROFILE = {
  currentWeight: 75,
  targetWeight: 68,
  bmr: 1533,
  targets: {
    rest: {
      label: "روز استراحت 🛋️",
      calories: 1700, calMin: 1600, calMax: 1800,
      protein: 90, proteinMin: 80,
      carbs: 210, fat: 55, fiber: 28
    },
    training: {
      label: "روز تمرین 🏋️",
      calories: 1950, calMin: 1850, calMax: 2050,
      protein: 105, proteinMin: 90,
      carbs: 260, fat: 55, fiber: 29
    }
  }
};

const resourceMeta = {
  notes: {
    label: "GRIMOIRE NOTES",
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  },
  quiz: {
    label: "TRIAL / QUIZ",
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
  },
  summary: {
    label: "HIGH-YIELD SCROLL",
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
  },
  pdf: {
    label: "ARCHIVE PDF",
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`
  }
};

/* --- DOM Elements --- */
const grid = document.getElementById("bookshelfGrid");
const countLabel = document.getElementById("tomeCount");
const shelfTitle = document.getElementById("shelfTitle");
const searchInput = document.getElementById("searchInput");
const navButtons = document.querySelectorAll(".nav-btn");

const personalFogGate = document.getElementById("personalFogGate");
const fogGateCard = document.getElementById("fogGateCard");
const fogGateForm = document.getElementById("fogGateForm");
const fogPasscodeInput = document.getElementById("fogPasscodeInput");
const fogSubmitBtn = document.getElementById("fogSubmitBtn");
const fogFeedback = document.getElementById("fogFeedback");
const sealLoreBtn = document.getElementById("sealLoreBtn");

const personalLoreHub = document.getElementById("personalLoreHub");
const openNutritionBtn = document.getElementById("openNutritionBtn");
const nutritionDashboard = document.getElementById("nutritionDashboard");
const backToLoreBtn = document.getElementById("backToLoreBtn");
const nutritionUpdatedAt = document.getElementById("nutritionUpdatedAt");
const nutritionStatusMsg = document.getElementById("nutritionStatusMsg");
const nutritionContent = document.getElementById("nutritionContent");
const nutritionTodayCard = document.getElementById("nutritionTodayCard");
const nutritionSummaryGrid = document.getElementById("nutritionSummaryGrid");
const nutritionChartsGrid = document.getElementById("nutritionChartsGrid");
const nutritionArchiveList = document.getElementById("nutritionArchiveList");

const modal = document.getElementById("bookModal");
const closeModalBtn = document.getElementById("closeModal");
const modalResources = document.getElementById("modalResources");
const modalNoteInput = document.getElementById("modalNoteInput");
const noteStatus = document.getElementById("noteStatus");

let currentView = "medical"; // "medical" | "personal-fog" | "personal-hub" | "personal-nutrition"
let activeBookId = null;
let saveTimer = null;
let isLoreUnlocked = false;
let nutritionDataCache = null;

/* --- Helpers --- */
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shortDate(dateStr) {
  const parts = String(dateStr || "").split("-");
  return parts.length === 3 ? `${parts[1]}/${parts[2]}` : dateStr;
}

/* --- Notes Storage Helpers --- */
function loadAllNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveBookNote(bookId, text) {
  const notes = loadAllNotes();
  notes[bookId] = text;
  localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
}

/* --- Fog Gate Helpers --- */
function getSavedPasscode() {
  return (localStorage.getItem(LORE_PASSCODE_KEY) || "").trim();
}

function showFogFeedback(msg, isInfo = false) {
  fogFeedback.textContent = msg;
  fogFeedback.classList.toggle("is-info", isInfo);
  fogFeedback.hidden = !msg;
}

function triggerFogReject(msg) {
  showFogFeedback(msg, false);
  fogGateCard.classList.remove("is-rejected");
  void fogGateCard.offsetWidth;
  fogGateCard.classList.add("is-rejected");
}

async function fetchSecureNutrition(passcode) {
  const res = await fetch(`${NUTRITION_API_URL}?v=${Date.now()}`, {
    method: "GET",
    headers: { "X-Lore-Passcode": passcode }
  });

  if (res.status === 401) {
    const err = new Error("INVALID_PASSCODE");
    err.code = "INVALID_PASSCODE";
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`HTTP_${res.status}`);
    err.code = "SERVER_ERROR";
    throw err;
  }
  return res.json();
}

async function openPersonalLore() {
  if (isLoreUnlocked) {
    setView("personal-hub");
    return;
  }

  const saved = getSavedPasscode();
  setView("personal-fog");

  if (saved) {
    fogSubmitBtn.disabled = true;
    showFogFeedback("Parting the fog...", true);
    try {
      nutritionDataCache = await fetchSecureNutrition(saved);
      isLoreUnlocked = true;
      showFogFeedback("");
      setView("personal-hub");
    } catch (err) {
      if (err.code === "INVALID_PASSCODE") {
        localStorage.removeItem(LORE_PASSCODE_KEY);
        triggerFogReject("The old seal has faded. Speak the new passkey.");
      } else {
        showFogFeedback("The vault is unreachable. Check your connection / VPN and try again.");
      }
    } finally {
      fogSubmitBtn.disabled = false;
    }
  } else {
    showFogFeedback("");
    fogPasscodeInput.value = "";
    fogPasscodeInput.focus();
  }
}

function sealPersonalLore() {
  localStorage.removeItem(LORE_PASSCODE_KEY);
  isLoreUnlocked = false;
  nutritionDataCache = null;
  fogPasscodeInput.value = "";
  showFogFeedback("The fog gate has been sealed once more.", true);
  setView("personal-fog");
}

/* --- View Switching --- */
function setView(viewName) {
  currentView = viewName;

  grid.hidden = viewName !== "medical";
  personalFogGate.hidden = viewName !== "personal-fog";
  personalLoreHub.hidden = viewName !== "personal-hub";
  nutritionDashboard.hidden = viewName !== "personal-nutrition";

  navButtons.forEach(btn => {
    const isMedicalBtn = btn.dataset.filter === "medical";
    const isPersonalBtn = btn.dataset.filter === "personal";
    btn.classList.toggle(
      "active",
      (viewName === "medical" && isMedicalBtn) ||
      (viewName !== "medical" && isPersonalBtn)
    );
  });

  if (viewName === "medical") {
    shelfTitle.textContent = "MEDICAL ARCHIVES";
    renderBooks();
  } else if (viewName === "personal-fog") {
    shelfTitle.textContent = "FOG GATE";
    countLabel.textContent = "Sealed";
  } else if (viewName === "personal-hub") {
    shelfTitle.textContent = "PERSONAL LORE";
    countLabel.textContent = "2 Relics";
  } else if (viewName === "personal-nutrition") {
    shelfTitle.textContent = "ESTUS & NUTRITION";
    countLabel.textContent = "Loading...";
    loadNutritionDashboard();
  }
}

/* --- Render Bookshelf --- */
function renderBooks() {
  const query = searchInput.value.trim().toLowerCase();

  const filtered = grimoires.filter(book => {
    const matchesSearch =
      book.titleEn.toLowerCase().includes(query) ||
      book.titleFa.includes(query);
    return matchesSearch;
  });

  if (currentView === "medical") {
    countLabel.textContent = `${filtered.length} ${filtered.length === 1 ? "Tome" : "Tomes"}`;
  }
  grid.innerHTML = "";

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-shelf">No grimoires rest on this shelf yet...</div>`;
    return;
  }

  filtered.forEach(book => {
    const resCount = book.resources ? book.resources.length : 0;
    const badgeHTML = resCount > 0
      ? `<span class="resource-pip">${resCount} ${resCount === 1 ? "Scroll" : "Scrolls"}</span>`
      : "";

    const card = document.createElement("article");
    card.className = "book-card";
    card.innerHTML = `
      <div class="book-cover-wrap">
        ${badgeHTML}
        <img src="${book.cover}" alt="${escapeHtml(book.titleEn)}" />
      </div>
      <div class="shelf-ledge"></div>
      <div class="book-meta">
        <div class="book-title-en">${escapeHtml(book.titleEn)}</div>
        <div class="book-title-fa">${escapeHtml(book.titleFa)}</div>
      </div>
    `;
    card.addEventListener("click", () => openBookModal(book));
    grid.appendChild(card);
  });
}

/* --- Open Book Modal --- */
function openBookModal(book) {
  activeBookId = book.id;
  document.getElementById("modalCover").src = book.cover;
  document.getElementById("modalCategory").textContent = "MEDICAL ARCHIVES";
  document.getElementById("modalTitle").textContent = book.titleEn;
  document.getElementById("modalFaTitle").textContent = book.titleFa;

  const notes = loadAllNotes();
  modalNoteInput.value = notes[book.id] || "";
  noteStatus.textContent = "";

  modalResources.innerHTML = "";
  if (!book.resources || book.resources.length === 0) {
    modalResources.innerHTML = `
      <div class="modal-empty-res">
        <p>هنوز جزوه یا آزمونی متصل نشده است.<br>فایل را در پوشه <strong>tomes</strong> قرار بده یا از طریق ربات تلگرام اضافه کن.</p>
      </div>
    `;
  } else {
    book.resources.forEach(item => {
      const meta = resourceMeta[item.type] || resourceMeta.notes;
      const link = document.createElement("a");
      link.className = "resource-link";
      link.href = item.path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.innerHTML = `
        <div class="resource-right">
          <div class="resource-icon">${meta.icon}</div>
          <div class="resource-text">
            <span class="resource-title">${escapeHtml(item.title)}</span>
            <span class="resource-tag">${meta.label}</span>
          </div>
        </div>
        <span class="resource-arrow">←</span>
      `;
      modalResources.appendChild(link);
    });
  }

  modal.classList.add("open");
}

/* --- Personal Lore: Nutrition Analytics Dashboard --- */
async function loadNutritionDashboard() {
  const passcode = getSavedPasscode();
  if (!passcode) {
    isLoreUnlocked = false;
    setView("personal-fog");
    return;
  }

  nutritionStatusMsg.hidden = false;
  nutritionStatusMsg.textContent = "در حال بارگذاری داده‌های تغذیه از خزانه امن...";
  nutritionContent.hidden = true;
  nutritionUpdatedAt.textContent = "";

  try {
    const data = await fetchSecureNutrition(passcode);
    nutritionDataCache = data;

    const days = Array.isArray(data.days) ? data.days : [];
    const profile = data.profile || DEFAULT_NUTRITION_PROFILE;

    if (days.length === 0) {
      countLabel.textContent = "0 Days";
      nutritionStatusMsg.textContent = "هنوز هیچ روزی ثبت نشده است. از طریق ربات تلگرام روی دکمه «☁️ ذخیره در Firelink Shrine» بزن.";
      return;
    }

    countLabel.textContent = `${days.length} ${days.length === 1 ? "Day" : "Days"} Logged`;
    nutritionUpdatedAt.textContent = data.updatedAt ? `آخرین همگام‌سازی: ${data.updatedAt}` : "";

    renderNutritionDashboard(days, profile);

    nutritionStatusMsg.hidden = true;
    nutritionContent.hidden = false;
  } catch (err) {
    if (err.code === "INVALID_PASSCODE") {
      sealPersonalLore();
      triggerFogReject("The old seal has faded. Speak the new passkey.");
      return;
    }
    countLabel.textContent = "Offline";
    nutritionStatusMsg.textContent = "خطا در ارتباط با خزانه امن — اگر در ایران هستی، فیلترشکن را روشن کن و دوباره امتحان کن.";
    console.error(err);
  }
}

function getDayTarget(day, profile) {
  const targets = profile.targets || DEFAULT_NUTRITION_PROFILE.targets;
  return day.isTrainingDay ? targets.training : targets.rest;
}

function renderNutritionDashboard(days, profile) {
  const bmr = profile.bmr || 1533;
  const latestDay = days[0];

  renderTodayCard(latestDay, profile, bmr);
  renderSummaryStats(days, profile);
  renderCharts(days, profile, bmr);
  renderArchiveList(days, profile);
}

function renderTodayCard(day, profile, bmr) {
  const mode = getDayTarget(day, profile);
  const t = day.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

  let calFillClass = "fill-cal";
  let statusBadge = "";

  if (day.isIncomplete) {
    statusBadge = `<span class="today-badge is-incomplete">📝 ثبت ناقص</span>`;
  } else if (t.calories > mode.calMax) {
    calFillClass += " is-over";
    statusBadge = `<span class="today-badge is-over">🔴 بالاتر از سقف</span>`;
  } else if (t.calories < bmr) {
    calFillClass += " is-low";
    statusBadge = `<span class="today-badge is-incomplete">⚠️ زیر BMR</span>`;
  } else if (t.calories >= mode.calMin) {
    statusBadge = `<span class="today-badge is-ok">🟢 داخل بازه هدف</span>`;
  } else {
    statusBadge = `<span class="today-badge">🟡 کمتر از هدف</span>`;
  }

  const modeBadge = day.isTrainingDay
    ? `<span class="today-badge is-training">🏋️ روز تمرین</span>`
    : `<span class="today-badge is-rest">🛋️ روز استراحت</span>`;

  const incompleteBanner = day.isIncomplete
    ? `<div class="today-incomplete-note">⚠️ اطلاعات این روز به‌صورت <strong>ناقص</strong> علامت‌گذاری شده است؛ این روز در میانگین‌های هفتگی محاسبه نمی‌شود.</div>`
    : "";

  const pct = (val, target) => Math.min(100, Math.round((val / (target || 1)) * 100));

  nutritionTodayCard.innerHTML = `
    <div class="today-header">
      <div class="today-title">🔥 آخرین گزارش ثبت‌شده (${escapeHtml(day.date)})</div>
      <div class="today-badges">
        ${modeBadge}
        ${statusBadge}
      </div>
    </div>
    ${incompleteBanner}
    <div class="macro-bars-grid">
      <div class="macro-bar-item is-primary">
        <div class="macro-bar-head">
          <span class="macro-bar-label">🔥 کالری کل</span>
          <span class="macro-bar-nums"><strong>${t.calories}</strong> / ${mode.calories} kcal</span>
        </div>
        <div class="macro-track">
          <div class="macro-fill ${calFillClass}" style="width: ${pct(t.calories, mode.calories)}%"></div>
        </div>
      </div>

      <div class="macro-bar-item">
        <div class="macro-bar-head">
          <span class="macro-bar-label">🥩 پروتئین</span>
          <span class="macro-bar-nums"><strong>${t.protein}g</strong> / ${mode.protein}g</span>
        </div>
        <div class="macro-track">
          <div class="macro-fill fill-protein" style="width: ${pct(t.protein, mode.protein)}%"></div>
        </div>
      </div>

      <div class="macro-bar-item">
        <div class="macro-bar-head">
          <span class="macro-bar-label">🍚 کربوهیدرات</span>
          <span class="macro-bar-nums"><strong>${t.carbs}g</strong> / ${mode.carbs}g</span>
        </div>
        <div class="macro-track">
          <div class="macro-fill fill-carbs" style="width: ${pct(t.carbs, mode.carbs)}%"></div>
        </div>
      </div>

      <div class="macro-bar-item">
        <div class="macro-bar-head">
          <span class="macro-bar-label">🥑 چربی</span>
          <span class="macro-bar-nums"><strong>${t.fat}g</strong> / ${mode.fat}g</span>
        </div>
        <div class="macro-track">
          <div class="macro-fill fill-fat" style="width: ${pct(t.fat, mode.fat)}%"></div>
        </div>
      </div>

      <div class="macro-bar-item">
        <div class="macro-bar-head">
          <span class="macro-bar-label">🌿 فیبر</span>
          <span class="macro-bar-nums"><strong>${t.fiber}g</strong> / ${mode.fiber}g</span>
        </div>
        <div class="macro-track">
          <div class="macro-fill fill-fiber" style="width: ${pct(t.fiber, mode.fiber)}%"></div>
        </div>
      </div>
    </div>
  `;
}

function renderSummaryStats(days, profile) {
  const recentComplete = days.filter(d => !d.isIncomplete).slice(0, 7);
  const count = recentComplete.length;

  if (count === 0) {
    nutritionSummaryGrid.innerHTML = `
      <div class="stat-card">
        <span class="stat-label">میانگین روزهای کامل</span>
        <span class="stat-value">—</span>
        <span class="stat-sub">فعلاً همه روزهای ثبت‌شده ناقص هستند</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">تعداد کل روزهای آرشیو</span>
        <span class="stat-value">${days.length} روز</span>
        <span class="stat-sub">ثبت‌شده از طریق تلگرام</span>
      </div>
    `;
    return;
  }

  const avgCal = Math.round(recentComplete.reduce((s, d) => s + (d.totals?.calories || 0), 0) / count);
  const avgPro = Math.round(recentComplete.reduce((s, d) => s + (d.totals?.protein || 0), 0) / count);
  const avgFiber = Math.round(recentComplete.reduce((s, d) => s + (d.totals?.fiber || 0), 0) / count);

  const onTargetDays = recentComplete.filter(d => {
    const mode = getDayTarget(d, profile);
    const c = d.totals?.calories || 0;
    return c >= mode.calMin && c <= mode.calMax;
  }).length;

  nutritionSummaryGrid.innerHTML = `
    <div class="stat-card">
      <span class="stat-label">میانگین کالری (${count} روز کامل)</span>
      <span class="stat-value">${avgCal} kcal</span>
      <span class="stat-sub">BMR پایه: ${profile.bmr || 1533} kcal</span>
    </div>
    <div class="stat-card">
      <span class="stat-label">میانگین پروتئین</span>
      <span class="stat-value">${avgPro}g</span>
      <span class="stat-sub">حداقل هدف: ۸۰ تا ۹۰ گرم</span>
    </div>
    <div class="stat-card">
      <span class="stat-label">روزهای داخل بازه هدف</span>
      <span class="stat-value">${onTargetDays} از ${count}</span>
      <span class="stat-sub">بر اساس حالت تمرین/استراحت</span>
    </div>
    <div class="stat-card">
      <span class="stat-label">میانگین فیبر روزانه</span>
      <span class="stat-value">${avgFiber}g</span>
      <span class="stat-sub">هدف کنترل چربی احشایی: ۲۸g</span>
    </div>
  `;
}

function renderCharts(days, profile, bmr) {
  const chartDays = days.slice(0, 14).reverse();

  const maxCal = Math.max(2200, ...chartDays.map(d => d.totals?.calories || 0));
  const targetRestCal = (profile.targets?.rest?.calories) || 1700;
  const calTargetBottom = Math.round(21 + (targetRestCal / maxCal) * 132);
  const bmrBottom = Math.round(21 + (bmr / maxCal) * 132);

  const calBarsHtml = chartDays.map(d => {
    const c = d.totals?.calories || 0;
    const mode = getDayTarget(d, profile);
    const hPct = Math.max(3, Math.round((c / maxCal) * 100));
    const cls = d.isIncomplete
      ? "is-incomplete"
      : c > mode.calMax ? "is-over" : "is-cal";

    return `
      <div class="bar-col" title="${escapeHtml(d.date)}: ${c} kcal${d.isIncomplete ? " (ناقص)" : ""}">
        <span class="bar-val">${c}</span>
        <div class="bar-track-v">
          <div class="bar-fill-v ${cls}" style="height: ${hPct}%"></div>
        </div>
        <span class="bar-date">${shortDate(d.date)}</span>
      </div>
    `;
  }).join("");

  const maxPro = Math.max(120, ...chartDays.map(d => d.totals?.protein || 0));
  const proTargetBottom = Math.round(21 + (90 / maxPro) * 132);

  const proBarsHtml = chartDays.map(d => {
    const p = d.totals?.protein || 0;
    const hPct = Math.max(3, Math.round((p / maxPro) * 100));
    const cls = d.isIncomplete ? "is-incomplete" : "is-protein";

    return `
      <div class="bar-col" title="${escapeHtml(d.date)}: ${p}g پروتئین${d.isIncomplete ? " (ناقص)" : ""}">
        <span class="bar-val">${p}g</span>
        <div class="bar-track-v">
          <div class="bar-fill-v ${cls}" style="height: ${hPct}%"></div>
        </div>
        <span class="bar-date">${shortDate(d.date)}</span>
      </div>
    `;
  }).join("");

  const latest = days[0].totals || { protein: 0, carbs: 0, fat: 0 };
  const pKcal = (latest.protein || 0) * 4;
  const cKcal = (latest.carbs || 0) * 4;
  const fKcal = (latest.fat || 0) * 9;
  const sumMacroKcal = pKcal + cKcal + fKcal;

  let pPct = 0, cPct = 0, fPct = 0;
  let donutGradient = "conic-gradient(rgba(200,164,93,0.15) 0% 100%)";

  if (sumMacroKcal > 0) {
    pPct = Math.round((pKcal / sumMacroKcal) * 100);
    cPct = Math.round((cKcal / sumMacroKcal) * 100);
    fPct = Math.max(0, 100 - pPct - cPct);
    const pEnd = pPct;
    const cEnd = pPct + cPct;
    donutGradient = `conic-gradient(var(--emerald) 0% ${pEnd}%, var(--steel) ${pEnd}% ${cEnd}%, var(--ember) ${cEnd}% 100%)`;
  }

  nutritionChartsGrid.innerHTML = `
    <div class="chart-card is-wide">
      <div class="chart-header">
        <span class="chart-title">📊 روند کالری روزانه (${chartDays.length} روز اخیر)</span>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot dot-cal"></span>عادی</span>
          <span class="legend-item"><span class="legend-dot dot-over"></span>بالای سقف</span>
          <span class="legend-item"><span class="legend-dot dot-incomplete"></span>ثبت ناقص</span>
        </div>
      </div>
      <div class="bar-chart-wrap">
        <div class="bar-chart-bars">
          <div class="chart-ref-line is-target" style="bottom: ${calTargetBottom}px">
            <span class="chart-ref-label">هدف ${targetRestCal}</span>
          </div>
          <div class="chart-ref-line is-bmr" style="bottom: ${bmrBottom}px">
            <span class="chart-ref-label">BMR ${bmr}</span>
          </div>
          ${calBarsHtml}
        </div>
      </div>
    </div>

    <div class="chart-card">
      <div class="chart-header">
        <span class="chart-title">🥩 روند پروتئین روزانه</span>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot dot-protein"></span>گرم پروتئین</span>
        </div>
      </div>
      <div class="bar-chart-wrap">
        <div class="bar-chart-bars">
          <div class="chart-ref-line is-target" style="bottom: ${proTargetBottom}px">
            <span class="chart-ref-label">هدف 90g</span>
          </div>
          ${proBarsHtml}
        </div>
      </div>
    </div>

    <div class="chart-card">
      <div class="chart-header">
        <span class="chart-title">⚖️ نسبت درشت‌مغذی‌ها (آخرین روز)</span>
      </div>
      <div class="donut-layout">
        <div class="donut-ring" style="background: ${donutGradient}">
          <div class="donut-hole">
            <span class="donut-total">${days[0].totals?.calories || 0}</span>
            <span class="donut-sub">kcal</span>
          </div>
        </div>
        <div class="donut-legend">
          <div class="donut-legend-row">
            <span class="legend-item"><span class="legend-dot dot-protein"></span>پروتئین</span>
            <strong>${pPct}% (${latest.protein || 0}g)</strong>
          </div>
          <div class="donut-legend-row">
            <span class="legend-item"><span class="legend-dot dot-carbs"></span>کربوهیدرات</span>
            <strong>${cPct}% (${latest.carbs || 0}g)</strong>
          </div>
          <div class="donut-legend-row">
            <span class="legend-item"><span class="legend-dot dot-fat"></span>چربی</span>
            <strong>${fPct}% (${latest.fat || 0}g)</strong>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderArchiveList(days, profile) {
  nutritionArchiveList.innerHTML = days.map((day, index) => {
    const t = day.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const mode = getDayTarget(day, profile);
    const modeBadge = day.isTrainingDay
      ? `<span class="today-badge is-training">🏋️ تمرین</span>`
      : `<span class="today-badge is-rest">🛋️ استراحت</span>`;
    const incBadge = day.isIncomplete
      ? `<span class="today-badge is-incomplete">📝 ناقص</span>`
      : "";

    const entriesHtml = (day.entries && day.entries.length)
      ? day.entries.map(e => `
          <div class="archive-entry">
            <div class="archive-entry-top">
              <span class="archive-entry-title">${escapeHtml(e.title)}</span>
              <span class="archive-entry-time">🕒 ${escapeHtml(e.time || "")}</span>
            </div>
            <div class="archive-entry-macros">
              <span>🔥 ${e.calories} kcal</span>
              <span>🥩 ${e.protein}g پرو</span>
              <span>🍚 ${e.carbs}g کرب</span>
              <span>🥑 ${e.fat}g چربی</span>
              <span>🌿 ${e.fiber}g فیبر</span>
            </div>
            ${e.note ? `<div class="archive-entry-note">💬 ${escapeHtml(e.note)}</div>` : ""}
          </div>
        `).join("")
      : `<div class="archive-entry"><span class="archive-entry-note">وعده‌ای برای این روز ثبت نشده است.</span></div>`;

    return `
      <details class="archive-day" ${index === 0 ? "open" : ""}>
        <summary class="archive-day-summary">
          <div class="archive-day-meta">
            <span class="archive-day-date">📅 ${escapeHtml(day.date)}</span>
            ${modeBadge}
            ${incBadge}
          </div>
          <div class="archive-day-stats">
            <span>🔥 <strong>${t.calories}</strong> / ${mode.calories}</span>
            <span>🥩 <strong>${t.protein}g</strong> پرو</span>
            <span>🌿 <strong>${t.fiber}g</strong> فیبر</span>
          </div>
        </summary>
        <div class="archive-entries">
          ${entriesHtml}
        </div>
      </details>
    `;
  }).join("");
}

/* --- Auto-save Note on Typing --- */
modalNoteInput.addEventListener("input", () => {
  if (!activeBookId) return;
  saveBookNote(activeBookId, modalNoteInput.value);
  noteStatus.textContent = "ذخیره شد ✓";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    noteStatus.textContent = "";
  }, 1800);
});

/* --- Export / Import Notes Backup --- */
document.getElementById("exportNotesBtn").addEventListener("click", () => {
  const notes = loadAllNotes();
  const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "firelink-notes-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

const importInput = document.getElementById("importNotesInput");
document.getElementById("importNotesBtn").addEventListener("click", () => importInput.click());
importInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      const merged = { ...loadAllNotes(), ...imported };
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(merged));
      alert("یادداشت‌ها با موفقیت بازیابی شدند.");
    } catch {
      alert("فایل انتخاب‌شده معتبر نیست.");
    }
  };
  reader.readAsText(file);
  importInput.value = "";
});

/* --- Ambient Audio Control --- */
const ambientAudio = document.getElementById("ambientAudio");
const ambientToggle = document.getElementById("ambientToggle");
const ambientVolume = document.getElementById("ambientVolume");
const ambientStatus = document.getElementById("ambientStatus");

ambientAudio.volume = parseFloat(ambientVolume.value);

ambientToggle.addEventListener("click", () => {
  if (ambientAudio.paused) {
    ambientAudio.play()
      .then(() => {
        ambientToggle.textContent = "❚❚ Pause";
        ambientStatus.textContent = "LIT";
        ambientStatus.classList.add("playing");
      })
      .catch(() => {
        ambientStatus.textContent = "NO FILE";
        alert("برای پخش صدای محیطی، یک فایل صوتی با نام ambient.mp3 داخل پوشه assets قرار بده.");
      });
  } else {
    ambientAudio.pause();
    ambientToggle.textContent = "▶ Play";
    ambientStatus.textContent = "OFF";
    ambientStatus.classList.remove("playing");
  }
});

ambientVolume.addEventListener("input", () => {
  ambientAudio.volume = parseFloat(ambientVolume.value);
});

/* --- Navigation & Personal Lore Events --- */
navButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    if (btn.dataset.filter === "personal") {
      openPersonalLore();
    } else {
      setView("medical");
    }
  });
});

fogGateForm.addEventListener("submit", async e => {
  e.preventDefault();
  const entered = fogPasscodeInput.value.trim();
  if (!entered) return;

  fogSubmitBtn.disabled = true;
  showFogFeedback("Parting the fog...", true);

  try {
    nutritionDataCache = await fetchSecureNutrition(entered);
    localStorage.setItem(LORE_PASSCODE_KEY, entered);
    isLoreUnlocked = true;
    fogPasscodeInput.value = "";
    showFogFeedback("");
    setView("personal-hub");
  } catch (err) {
    if (err.code === "INVALID_PASSCODE") {
      triggerFogReject("The fog rejects your offering. Invalid passkey.");
    } else {
      showFogFeedback("The vault is unreachable. Check your connection / VPN and try again.");
    }
  } finally {
    fogSubmitBtn.disabled = false;
  }
});

sealLoreBtn.addEventListener("click", sealPersonalLore);
openNutritionBtn.addEventListener("click", () => setView("personal-nutrition"));
backToLoreBtn.addEventListener("click", () => setView("personal-hub"));

searchInput.addEventListener("input", () => {
  if (currentView !== "medical") {
    setView("medical");
  } else {
    renderBooks();
  }
});

closeModalBtn.addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", e => {
  if (e.target === modal) modal.classList.remove("open");
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") modal.classList.remove("open");
});

/* --- Load Books from books.json --- */
async function loadBooks() {
  try {
    const res = await fetch(`books.json?v=${Date.now()}`);
    if (!res.ok) throw new Error("Failed to fetch books.json");
    grimoires = await res.json();
    renderBooks();
  } catch (err) {
    grid.innerHTML = `<div class="empty-shelf">خطا در بارگذاری لیست کتاب‌ها (books.json)</div>`;
    console.error(err);
  }
}

loadBooks();

/* --- Bonfire Embers --- */
(function initEmbers() {
  const canvas = document.getElementById("emberCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let w, h;
  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const embers = Array.from({ length: 34 }, () => createEmber(true));

  function createEmber(randomY = false) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + Math.random() * 60,
      size: Math.random() * 2 + 0.8,
      speedY: Math.random() * 0.45 + 0.18,
      drift: (Math.random() - 0.5) * 0.35,
      swayOffset: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.55 + 0.2,
      hue: Math.random() > 0.35 ? "230, 175, 95" : "224, 115, 52"
    };
  }

  function animate() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.y -= e.speedY;
      e.swayOffset += 0.015;
      e.x += Math.sin(e.swayOffset) * 0.3 + e.drift;
      const fadeOut = e.y < h * 0.25 ? e.y / (h * 0.25) : 1;
      const currentAlpha = Math.max(0, e.alpha * fadeOut);

      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${e.hue}, ${currentAlpha})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = `rgba(${e.hue}, ${currentAlpha})`;
      ctx.fill();

      if (e.y < -10 || e.x < -20 || e.x > w + 20) {
        embers[i] = createEmber(false);
      }
    }
    requestAnimationFrame(animate);
  }
  animate();
})();
