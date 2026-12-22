let grimoires = [];
const NOTES_STORAGE_KEY = "firelink_grimoire_notes_v1";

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

const grid = document.getElementById("bookshelfGrid");
const countLabel = document.getElementById("tomeCount");
const shelfTitle = document.getElementById("shelfTitle");
const searchInput = document.getElementById("searchInput");
const navButtons = document.querySelectorAll(".nav-btn");

const modal = document.getElementById("bookModal");
const closeModalBtn = document.getElementById("closeModal");
const modalResources = document.getElementById("modalResources");
const modalNoteInput = document.getElementById("modalNoteInput");
const noteStatus = document.getElementById("noteStatus");

let currentFilter = "all";
let activeBookId = null;
let saveTimer = null;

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

/* --- Render Bookshelf --- */
function renderBooks() {
  const query = searchInput.value.trim().toLowerCase();

  const filtered = grimoires.filter(book => {
    const matchesCategory = currentFilter === "all" || book.category === currentFilter;
    const matchesSearch =
      book.titleEn.toLowerCase().includes(query) ||
      book.titleFa.includes(query);
    return matchesCategory && matchesSearch;
  });

  countLabel.textContent = `${filtered.length} ${filtered.length === 1 ? "Tome" : "Tomes"}`;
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
        <img src="${book.cover}" alt="${book.titleEn}" />
      </div>
      <div class="shelf-ledge"></div>
      <div class="book-meta">
        <div class="book-title-en">${book.titleEn}</div>
        <div class="book-title-fa">${book.titleFa}</div>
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
  document.getElementById("modalCategory").textContent =
    book.category === "medical" ? "MEDICAL ARCHIVES" : "PERSONAL LORE";
  document.getElementById("modalTitle").textContent = book.titleEn;
  document.getElementById("modalFaTitle").textContent = book.titleFa;

  // Load saved note at the top
  const notes = loadAllNotes();
  modalNoteInput.value = notes[book.id] || "";
  noteStatus.textContent = "";

  // Render resource links below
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
            <span class="resource-title">${item.title}</span>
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

/* --- Filters & Modal Close --- */
navButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    navButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    shelfTitle.textContent = btn.textContent.toUpperCase();
    renderBooks();
  });
});

searchInput.addEventListener("input", renderBooks);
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