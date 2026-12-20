/* P’tits Pas — logique de l’app
   Tout est gardé dans le navigateur (localStorage), sans compte ni serveur. */

(() => {
  "use strict";

  const STORAGE_KEY = "petits-pas:v1";
  const SYNC_CODE_KEY = "petits-pas:sync-code";
  const DEFAULT_NAMES = Object.freeze({ a: "Moi", b: "Ma copine" });
  const OWNER_KEYS = ["nous", "a", "b"];
  const CATEGORY_KEYS = ["sortie", "cocooning", "voyage", "surprise"];
  const MAX_TITLE = 90;
  const MAX_NAME = 18;
  const SYNC_CODE_LENGTH = 6;
  const SYNC_POLL_MS = 12000;
  const SYNC_DEBOUNCE_MS = 700;

  const CATEGORIES = {
    sortie: { label: "Sortie", icon: "i-sun", color: "#E8563F", soft: "#FFE2DA", ink: "#8E2F24" },
    cocooning: { label: "Cocooning", icon: "i-cup", color: "#D99A1F", soft: "#FFF0C9", ink: "#7C5510" },
    voyage: { label: "Voyage", icon: "i-plane", color: "#5E8966", soft: "#E1EFE0", ink: "#35573F" },
    surprise: { label: "Surprise", icon: "i-gift", color: "#9B6BB0", soft: "#F0E4F7", ink: "#673D7C" }
  };

  const SUGGESTIONS = [
    { title: "Un pique-nique au coucher du soleil", category: "sortie" },
    { title: "Une soirée plaid, série et chocolat chaud", category: "cocooning" },
    { title: "Un week-end à la mer", category: "voyage" },
    { title: "Un petit cadeau juste comme ça", category: "surprise" }
  ];

  const EMPTY_ART = `
    <div class="empty-art" aria-hidden="true">
      <svg viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg">
        <circle cx="160" cy="86" r="68" fill="#FFF0C9" opacity=".75"/>
        <circle cx="160" cy="86" r="80" fill="none" stroke="#F2604A" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 11" opacity=".55"/>
        <path d="M36 136c26 14 52 16 76 4" fill="none" stroke="#2C2420" stroke-width="2.5" stroke-linecap="round" opacity=".22"/>
        <path d="M240 142c18-4 32-12 44-26" fill="none" stroke="#2C2420" stroke-width="2.5" stroke-linecap="round" opacity=".22"/>
        <g transform="translate(120 88) rotate(-11)">
          <path d="M0 40C-44 13-62-9-56-28c5-15 25-20 37-8L0-17l19-19c12-12 32-7 37 8 6 19-12 41-56 68Z" fill="#8E2F24" transform="translate(5 6)"/>
          <path d="M0 40C-44 13-62-9-56-28c5-15 25-20 37-8L0-17l19-19c12-12 32-7 37 8 6 19-12 41-56 68Z" fill="#F2604A"/>
          <path d="M-38-24c4-9 15-12 25-7" fill="none" stroke="#FFD9CF" stroke-width="6" stroke-linecap="round"/>
        </g>
        <g transform="translate(206 94) rotate(13)">
          <path d="M0 40C-44 13-62-9-56-28c5-15 25-20 37-8L0-17l19-19c12-12 32-7 37 8 6 19-12 41-56 68Z" fill="#35573F" transform="translate(4 5)"/>
          <path d="M0 40C-44 13-62-9-56-28c5-15 25-20 37-8L0-17l19-19c12-12 32-7 37 8 6 19-12 41-56 68Z" fill="#84A98A"/>
          <path d="M-38-24c4-9 15-12 25-7" fill="none" stroke="#E1EFE0" stroke-width="6" stroke-linecap="round"/>
        </g>
        <path d="M268 36c1.7 9.8 7.2 15.3 17 17-9.8 1.7-15.3 7.2-17 17-1.7-9.8-7.2-15.3-17-17 9.8-1.7 15.3-7.2 17-17Z" fill="#FFC95C"/>
        <path d="M47 38c1.1 6.4 4.6 9.9 11 11-6.4 1.1-9.9 4.6-11 11-1.1-6.4-4.6-9.9-11-11 6.4-1.1 9.9-4.6 11-11Z" fill="#F2604A" opacity=".7"/>
        <path d="M156 132c2-6 9-6 11 0 2-6 9-6 11 0 1.5 5-5 10-11 15-6-5-12.5-10-11-15Z" fill="#FFB3A5"/>
        <path d="M72 80c-1.8 2-4 2-5.8 0M81 80c-1.8 2-4 2-5.8 0" fill="none" stroke="#2C2420" stroke-width="2.2" stroke-linecap="round" opacity=".35"/>
      </svg>
    </div>`;

  // ---------- Raccourcis DOM ----------

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const els = {
    goalForm: $("#goalForm"),
    goalTitle: $("#goalTitle"),
    titleError: $("#titleError"),
    charCount: $("#charCount"),
    formHint: $(".form-hint"),
    ownerPicker: $("#ownerPicker"),
    categoryPicker: $("#categoryPicker"),
    listContent: $("#listContent"),
    tabs: $$(".tab"),
    ownerFilters: $$(".filter-chip"),
    ringFill: $("#ringFill"),
    ringValue: $("#ringValue"),
    progressRing: $("#progressRing"),
    progressTitle: $("#progressTitle"),
    progressMsg: $("#progressMsg"),
    progressAvatars: $("#progressAvatars"),
    progressNames: $("#progressNames"),
    countAll: $("#countAll"),
    countActive: $("#countActive"),
    countDone: $("#countDone"),
    editDialog: $("#editDialog"),
    editForm: $("#editForm"),
    editId: $("#editId"),
    editGoalTitle: $("#editGoalTitle"),
    editError: $("#editError"),
    editOwnerPicker: $("#editOwnerPicker"),
    editCategoryPicker: $("#editCategoryPicker"),
    settingsDialog: $("#settingsDialog"),
    settingsForm: $("#settingsForm"),
    nameA: $("#nameA"),
    nameB: $("#nameB"),
    nameAError: $("#nameAError"),
    nameBError: $("#nameBError"),
    installDialog: $("#installDialog"),
    installBtn: $("#installBtn"),
    settingsBtn: $("#settingsBtn"),
    installStep1: $("#installStep1"),
    installStep2: $("#installStep2"),
    installTip: $("#installTip"),
    offlineNote: $("#offlineNote"),
    offlineText: $("#offlineText"),
    toast: $("#toast"),
    toastText: $("#toastText"),
    toastAction: $("#toastAction"),
    liveRegion: $("#liveRegion"),
    syncCodeInput: $("#syncCode"),
    syncCodeError: $("#syncCodeError"),
    syncEnableBtn: $("#syncEnableBtn"),
    syncDisableBtn: $("#syncDisableBtn"),
    syncNowBtn: $("#syncNowBtn"),
    syncGenerateBtn: $("#syncGenerateBtn"),
    syncCopyBtn: $("#syncCopyBtn"),
    syncStatus: $("#syncStatus")
  };

  // ---------- État ----------

  let state = loadState();
  let filters = { status: "all", owner: "all" };
  let justAddedId = null;
  let justDoneId = null;
  let lastDeleted = null;
  let toastTimer = null;
  let deferredPrompt = null;
  let syncCode = loadSyncCode();
  let syncTimer = null;
  let syncDebounceTimer = null;
  let syncInFlight = false;
  let syncQueued = false;

  function defaultState() {
    return { names: { ...DEFAULT_NAMES }, namesUpdatedAt: 0, items: [], deletions: [], updatedAt: 0 };
  }

  function sanitizeName(value, fallback) {
    if (typeof value !== "string") return fallback;
    const clean = value.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
    return clean || fallback;
  }

  function sanitizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (typeof raw.title !== "string") return null;
    const title = raw.title.trim().slice(0, MAX_TITLE);
    if (!title) return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
      title,
      owner: OWNER_KEYS.includes(raw.owner) ? raw.owner : "nous",
      category: CATEGORY_KEYS.includes(raw.category) ? raw.category : "sortie",
      done: raw.done === true,
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
      doneAt: raw.done === true && Number.isFinite(raw.doneAt) ? raw.doneAt : null,
      updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : (Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now())
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const fresh = defaultState();
      if (!parsed || typeof parsed !== "object") return fresh;
      fresh.names.a = sanitizeName(parsed.names && parsed.names.a, DEFAULT_NAMES.a);
      fresh.names.b = sanitizeName(parsed.names && parsed.names.b, DEFAULT_NAMES.b);
      if (Array.isArray(parsed.items)) {
        fresh.items = parsed.items.map(sanitizeItem).filter(Boolean);
      }
      if (Array.isArray(parsed.deletions)) {
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        fresh.deletions = parsed.deletions
          .filter((entry) => entry && typeof entry.id === "string" && entry.id && Number.isFinite(entry.at) && entry.at > cutoff)
          .map((entry) => ({ id: entry.id, at: entry.at }));
      }
      fresh.namesUpdatedAt = Number.isFinite(parsed.namesUpdatedAt) ? parsed.namesUpdatedAt : 0;
      return fresh;
    } catch (error) {
      return defaultState();
    }
  }

  function loadSyncCode() {
    try {
      const raw = localStorage.getItem(SYNC_CODE_KEY);
      return normalizeSyncCode(raw || "");
    } catch (error) {
      return "";
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      showToast("Impossible d’enregistrer sur cet appareil. Vos changements restent pour cette visite.");
    }
    if (syncCode) scheduleSync();
  }

  function saveSyncCode(code) {
    try {
      if (code) localStorage.setItem(SYNC_CODE_KEY, code);
      else localStorage.removeItem(SYNC_CODE_KEY);
    } catch (error) {
      // Stockage indisponible : la synchro restera active pour cette visite.
    }
    syncCode = code;
    updateSyncUI();
  }

  function normalizeSyncCode(value) {
    return String(value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, SYNC_CODE_LENGTH);
  }

  function makeSyncCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(SYNC_CODE_LENGTH);
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "envie-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  // ---------- Utilitaires ----------

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function plural(count, singular, pluralForm) {
    return count > 1 ? pluralForm : singular;
  }

  function ownerLabel(owner) {
    if (owner === "nous") return "Nous deux";
    if (owner === "a" || owner === "b") return state.names[owner];
    return "Tout le monde";
  }

  function initialFor(owner) {
    if (owner === "nous") return "♥";
    const name = state.names[owner] || "";
    const first = Array.from(name.trim())[0];
    return first ? first.toLocaleUpperCase("fr") : "?";
  }

  function categoryFor(item) {
    return CATEGORIES[item.category] || CATEGORIES.sortie;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function announce(message) {
    els.liveRegion.textContent = "";
    window.setTimeout(() => {
      els.liveRegion.textContent = message;
    }, 40);
  }

  function cardFor(id) {
    return $$(".goal-card", els.listContent).find((card) => card.dataset.id === id) || null;
  }

  // ---------- Toast ----------

  function hideToast({ keepDeleted = false } = {}) {
    window.clearTimeout(toastTimer);
    els.toast.hidden = true;
    els.toastAction.hidden = true;
    els.toastAction.onclick = null;
    if (!keepDeleted) lastDeleted = null;
  }

  function showToast(message, options = {}) {
    const { actionLabel = "", onAction = null, duration = 4500 } = options;
    window.clearTimeout(toastTimer);
    els.toastText.textContent = message;
    if (actionLabel && typeof onAction === "function") {
      els.toastAction.hidden = false;
      els.toastAction.textContent = actionLabel;
      els.toastAction.onclick = () => {
        hideToast();
        onAction();
      };
    } else {
      els.toastAction.hidden = true;
      els.toastAction.onclick = null;
      lastDeleted = null;
    }
    els.toast.hidden = false;
    // Relance l’animation d’entrée si un toast est déjà affiché.
    els.toast.style.animation = "none";
    void els.toast.offsetWidth;
    els.toast.style.animation = "";
    if (duration > 0) {
      toastTimer = window.setTimeout(() => hideToast(), duration);
    }
  }

  // ---------- Rendu ----------

  function syncIdentityUI() {
    $$("[data-owner-label]").forEach((node) => {
      node.textContent = ownerLabel(node.dataset.ownerLabel);
    });
    $$("[data-initial]").forEach((node) => {
      node.textContent = initialFor(node.dataset.initial);
    });
    $$("[data-owner-filter-label]").forEach((node) => {
      node.textContent = state.names[node.dataset.ownerFilterLabel] || "";
    });
    els.progressNames.textContent = `${state.names.a} & ${state.names.b}`;
    els.progressAvatars.innerHTML =
      `<span class="avatar avatar--a">${escapeHTML(initialFor("a"))}</span>` +
      `<span class="avatar avatar--b">${escapeHTML(initialFor("b"))}</span>`;
  }

  function renderProgress() {
    const total = state.items.length;
    const done = state.items.filter((item) => item.done).length;
    const active = total - done;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    els.ringFill.style.strokeDashoffset = String(100 - percent);
    els.ringValue.textContent = `${percent}%`;
    els.progressRing.setAttribute(
      "aria-label",
      total === 0
        ? "Aucune envie pour l’instant"
        : `${done} ${plural(done, "envie vécue", "envies vécues")} sur ${total}`
    );

    let title;
    let message;

    if (total === 0) {
      title = "La première page est à écrire.";
      message = "Ajoutez une envie, puis cochez-la quand elle devient un souvenir.";
    } else if (done === total) {
      title = total === 1 ? "Premier souvenir, ça se fête !" : "Tout est vécu. Bravo à vous deux !";
      message = total === 1
        ? "Cette première envie est cochée. Il ne reste plus qu’à rêver à la prochaine."
        : "Toutes vos envies sont devenues des souvenirs. Le prochain rêve n’attend que vous.";
    } else if (done === 0) {
      title = "Vos envies n’attendent que vous.";
      message = "La première envie cochée fera naître votre premier souvenir. Choisissez celle qui vous fait le plus sourire.";
    } else if (done === 1) {
      title = "Un premier souvenir, ça se fête !";
      message = `Il reste ${active} ${plural(active, "envie", "envies")} à vivre. Un petit pas après l’autre.`;
    } else {
      title = "Vous avancez, petit pas après petit pas.";
      message = `${done} souvenirs au compteur et ${active} ${plural(active, "envie", "envies")} qui pétillent encore.`;
    }

    els.progressTitle.textContent = title;
    els.progressMsg.textContent = message;

    els.countAll.textContent = String(total);
    els.countActive.textContent = String(active);
    els.countDone.textContent = String(done);
  }

  function ownerBadgeHTML(owner) {
    let avatars;
    let label;

    if (owner === "nous") {
      avatars =
        `<span class="owner-avatar owner-avatar--a" aria-hidden="true">${escapeHTML(initialFor("a"))}</span>` +
        `<span class="owner-avatar owner-avatar--b" aria-hidden="true">${escapeHTML(initialFor("b"))}</span>`;
      label = "Pour nous deux";
    } else {
      avatars = `<span class="owner-avatar owner-avatar--${owner}" aria-hidden="true">${escapeHTML(initialFor(owner))}</span>`;
      label = `Pour ${state.names[owner]}`;
    }

    return `<div class="owner-badge"><span class="owner-avatars" aria-hidden="true">${avatars}</span><span class="owner-name">${escapeHTML(label)}</span></div>`;
  }

  function goalCardHTML(item, index) {
    const category = categoryFor(item);
    const title = escapeHTML(item.title);
    const doneClass = item.done ? " is-done" : "";
    const popClass = item.id === justAddedId
      ? " just-added"
      : (item.id === justDoneId ? " just-done" : "");
    const delayIndex = Math.min(index, 5);

    return `
      <article class="goal-card${doneClass}${popClass}" data-id="${escapeHTML(item.id)}" data-category="${item.category}" style="--i:${delayIndex}">
        <div class="goal-top">
          <span class="cat-badge">
            <svg class="icon" aria-hidden="true"><use href="#${category.icon}"></use></svg>
            ${category.label}
          </span>
          <div class="goal-actions">
            <button class="mini-btn" type="button" data-action="edit" aria-label="Modifier « ${title} »" title="Modifier">
              <svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>
            </button>
            <button class="mini-btn mini-btn--danger" type="button" data-action="delete" aria-label="Supprimer « ${title} »" title="Supprimer">
              <svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>
            </button>
          </div>
        </div>
        <h3 class="goal-title">${title}</h3>
        ${item.done ? `<span class="done-stamp"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>Vécu !</span>` : ""}
        <div class="goal-foot">
          ${ownerBadgeHTML(item.owner)}
          <button class="goal-toggle" type="button" data-action="toggle" aria-pressed="${item.done}" aria-label="${item.done ? `Remettre « ${title} » dans les envies à vivre` : `Marquer « ${title} » comme vécue`}">
            <span class="toggle-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"></use></svg></span>
            <span>${item.done ? "Vécu" : "C’est vécu !"}</span>
          </button>
        </div>
      </article>`;
  }

  function gridHTML(items) {
    return `<div class="goals-grid">${items.map(goalCardHTML).join("")}</div>`;
  }

  function groupHTML(kind, title, items) {
    const headingId = `group-${kind}-${Math.random().toString(36).slice(2, 7)}`;
    return `
      <section class="list-group" aria-labelledby="${headingId}">
        <div class="group-head">
          <span class="group-dot${kind === "done" ? " group-dot--done" : ""}" aria-hidden="true"></span>
          <h3 class="group-title" id="${headingId}">${title}</h3>
          <span class="group-count">${items.length}</span>
          <span class="group-rule" aria-hidden="true"></span>
        </div>
        ${gridHTML(items)}
      </section>`;
  }

  function suggestionsHTML() {
    return SUGGESTIONS.map((suggestion) => {
      const category = CATEGORIES[suggestion.category];
      return `
        <button class="suggestion" type="button" data-action="suggest" data-title="${escapeHTML(suggestion.title)}" data-category="${suggestion.category}" style="--cat-color:${category.color};--cat-soft:${category.soft};--cat-ink:${category.ink}">
          <svg class="icon" aria-hidden="true"><use href="#${category.icon}"></use></svg>
          <span>${escapeHTML(suggestion.title)}</span>
        </button>`;
    }).join("");
  }

  function emptyAllHTML() {
    return `
      <div class="empty">
        ${EMPTY_ART}
        <p class="empty-kicker hand">La page est encore blanche</p>
        <h3>Quelle est la première envie&nbsp;?</h3>
        <p>Ajoute-la ci-dessus, ou pioche une idée pour commencer. Un tactile sur « C’est vécu ! » plus tard, et hop&nbsp;: un souvenir de plus.</p>
        <p class="suggestion-label">Ou pioche une idée&nbsp;:</p>
        <div class="suggestions">${suggestionsHTML()}</div>
      </div>`;
  }

  function emptyOwnerHTML() {
    const who = filters.owner === "nous"
      ? "vous deux"
      : escapeHTML(state.names[filters.owner] || "");
    return `
      <div class="empty empty--small">
        ${EMPTY_ART}
        <p class="empty-kicker hand">Rien par ici… pour l’instant</p>
        <h3>Aucune envie pour ${who}.</h3>
        <p>Change de filtre pour revoir toute la liste, ou ajoute une nouvelle envie.</p>
        <button class="btn btn-quiet" type="button" data-action="reset-filters">Voir toutes nos envies</button>
      </div>`;
  }

  function emptyActiveHTML() {
    return `
      <div class="empty empty--small">
        ${EMPTY_ART}
        <p class="empty-kicker hand">Tout est coché par ici</p>
        <h3>Plus rien à vivre pour l’instant.</h3>
        <p>Toutes les envies de ce filtre sont déjà devenues des souvenirs. Il est temps d’en ajouter une nouvelle&nbsp;!</p>
        <button class="btn btn-quiet" type="button" data-action="set-status" data-status="done">Voir les souvenirs</button>
      </div>`;
  }

  function emptyDoneHTML() {
    return `
      <div class="empty empty--small">
        ${EMPTY_ART}
        <p class="empty-kicker hand">Pas encore de souvenir coché</p>
        <h3>La première page de souvenirs est vide.</h3>
        <p>Dès que vous vivez une envie, touchez « C’est vécu ! » et elle viendra se ranger ici.</p>
        <button class="btn btn-quiet" type="button" data-action="set-status" data-status="active">Voir les envies à vivre</button>
      </div>`;
  }

  function syncFilterUI() {
    els.tabs.forEach((tab) => {
      const active = tab.dataset.status === filters.status;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
    els.ownerFilters.forEach((chip) => {
      const active = chip.dataset.ownerFilter === filters.owner;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
  }

  function renderList() {
    syncFilterUI();

    const allItems = state.items;
    if (allItems.length === 0) {
      els.listContent.innerHTML = emptyAllHTML();
      return;
    }

    const byOwner = filters.owner === "all"
      ? allItems.slice()
      : allItems.filter((item) => item.owner === filters.owner);

    if (byOwner.length === 0) {
      els.listContent.innerHTML = emptyOwnerHTML();
      return;
    }

    const activeItems = byOwner
      .filter((item) => !item.done)
      .sort((first, second) => second.createdAt - first.createdAt);
    const doneItems = byOwner
      .filter((item) => item.done)
      .sort((first, second) => (second.doneAt || second.createdAt) - (first.doneAt || first.createdAt));

    let markup = "";

    if (filters.status === "all") {
      if (activeItems.length > 0) {
        markup += groupHTML("active", "À vivre", activeItems);
      }
      if (doneItems.length > 0) {
        markup += groupHTML("done", "Déjà vécues", doneItems);
      }
      if (!markup) markup = emptyAllHTML();
    } else if (filters.status === "active") {
      markup = activeItems.length > 0 ? gridHTML(activeItems) : emptyActiveHTML();
    } else {
      markup = doneItems.length > 0 ? gridHTML(doneItems) : emptyDoneHTML();
    }

    els.listContent.innerHTML = markup;
  }

  function renderAll() {
    syncIdentityUI();
    renderProgress();
    renderList();
  }

  function clearPopFlags() {
    justAddedId = null;
    justDoneId = null;
  }

  // ---------- Actions sur les envies ----------

  function addGoal({ title, owner, category }) {
    const cleanTitle = String(title || "").trim().replace(/\s+/g, " ").slice(0, MAX_TITLE);
    if (!cleanTitle) return null;

    const safeOwner = OWNER_KEYS.includes(owner) ? owner : "nous";
    const safeCategory = CATEGORY_KEYS.includes(category) ? category : "sortie";

    const item = {
      id: makeId(),
      title: cleanTitle,
      owner: safeOwner,
      category: safeCategory,
      done: false,
      createdAt: Date.now(),
      doneAt: null,
      updatedAt: Date.now()
    };

    state.items.push(item);

    // Une envie tout juste ajoutée doit rester visible, même si un filtre la cachait.
    filters.status = "all";
    if (filters.owner !== "all" && filters.owner !== safeOwner) {
      filters.owner = "all";
    }

    clearPopFlags();
    justAddedId = item.id;
    saveState();
    renderAll();
    return item;
  }

  function toggleGoal(id) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;

    item.done = !item.done;
    item.doneAt = item.done ? Date.now() : null;
    item.updatedAt = Date.now();
    clearPopFlags();
    if (item.done) justDoneId = item.id;

    saveState();
    renderAll();

    const card = cardFor(item.id);
    if (card) {
      const button = $("[data-action='toggle']", card);
      if (item.done && !prefersReducedMotion()) spawnHearts(card);
      if (button) button.focus({ preventScroll: true });
      card.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } else {
      const activeTab = $(".tab.is-active");
      if (activeTab) activeTab.focus({ preventScroll: true });
    }

    announce(item.done
      ? `« ${item.title} » est maintenant vécue. Bravo !`
      : `« ${item.title} » est de retour dans les envies à vivre.`);
  }

  function deleteGoal(id) {
    const index = state.items.findIndex((entry) => entry.id === id);
    if (index === -1) return;

    const [removed] = state.items.splice(index, 1);
    markDeleted(removed);
    clearPopFlags();
    saveState();
    renderAll();

    lastDeleted = { item: removed, index };
    showToast(`« ${removed.title} » a été supprimée.`, {
      actionLabel: "Annuler",
      duration: 6500,
      onAction: () => {
        const restore = lastDeleted || { item: removed, index };
        const position = Math.max(0, Math.min(restore.index, state.items.length));
        state.items.splice(position, 0, restore.item);
        unmarkDeleted(restore.item.id);
        clearPopFlags();
        saveState();
        renderAll();
        const card = cardFor(restore.item.id);
        if (card) {
          const button = $("[data-action='toggle']", card);
          if (button) button.focus({ preventScroll: true });
          card.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
        announce(`« ${restore.item.title} » est restaurée.`);
      }
    });

    const activeTab = $(".tab.is-active");
    if (activeTab) activeTab.focus({ preventScroll: true });

    announce(`« ${removed.title} » a été supprimée. Vous pouvez annuler avec le bouton Annuler.`);
  }

  function spawnHearts(card) {
    if (!card) return;
    const colors = ["#F2604A", "#FFC95C", "#84A98A", "#9B6BB0", "#FF8D7A"];
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const heart = document.createElement("span");
      heart.className = "heart-pop";
      heart.textContent = "♥";
      heart.setAttribute("aria-hidden", "true");
      const spreadX = Math.round((Math.random() - 0.5) * 120);
      const rise = -34 - Math.round(Math.random() * 58);
      const drift = Math.round((Math.random() - 0.5) * 34);
      const rotation = Math.round((Math.random() - 0.5) * 90);
      const size = (0.7 + Math.random() * 0.7).toFixed(2);
      heart.style.setProperty("--tx", `${spreadX + drift}px`);
      heart.style.setProperty("--ty", `${rise}px`);
      heart.style.setProperty("--rot", `${rotation}deg`);
      heart.style.setProperty("--sc", size);
      heart.style.setProperty("--cl", colors[i % colors.length]);
      heart.style.setProperty("--delay", `${Math.round(Math.random() * 90)}ms`);
      card.appendChild(heart);
      window.setTimeout(() => heart.remove(), 1100);
    }
  }

  function openEditDialog(id) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;

    els.editForm.reset();
    els.editId.value = item.id;
    els.editGoalTitle.value = item.title;
    els.editGoalTitle.removeAttribute("aria-invalid");
    els.editError.hidden = true;

    const ownerInput = $(`input[name="owner"][value="${item.owner}"]`, els.editOwnerPicker);
    if (ownerInput) ownerInput.checked = true;
    const categoryInput = $(`input[name="category"][value="${item.category}"]`, els.editCategoryPicker);
    if (categoryInput) categoryInput.checked = true;

    els.editDialog.showModal();
    window.setTimeout(() => {
      els.editGoalTitle.focus();
      els.editGoalTitle.select();
    }, 30);
  }

  function submitEdit() {
    const id = els.editId.value;
    const item = state.items.find((entry) => entry.id === id);
    const title = els.editGoalTitle.value.trim().replace(/\s+/g, " ").slice(0, MAX_TITLE);

    if (!title) {
      els.editError.hidden = false;
      els.editGoalTitle.setAttribute("aria-invalid", "true");
      els.editGoalTitle.focus();
      return;
    }

    els.editGoalTitle.removeAttribute("aria-invalid");
    els.editError.hidden = true;

    if (!item) {
      els.editDialog.close();
      showToast("Cette envie n’existe plus dans la liste.");
      return;
    }

    const ownerInput = $("input[name='owner']:checked", els.editOwnerPicker);
    const categoryInput = $("input[name='category']:checked", els.editCategoryPicker);
    const newOwner = ownerInput && OWNER_KEYS.includes(ownerInput.value) ? ownerInput.value : item.owner;
    const newCategory = categoryInput && CATEGORY_KEYS.includes(categoryInput.value) ? categoryInput.value : item.category;

    item.title = title;
    item.owner = newOwner;
    item.category = newCategory;
    item.updatedAt = Date.now();

    if (filters.owner !== "all" && filters.owner !== newOwner) {
      filters.owner = "all";
    }

    clearPopFlags();
    saveState();
    els.editDialog.close();
    renderAll();
    showToast("Envie modifiée.");
    announce(`« ${item.title} » a été modifiée.`);
  }

  // ---------- Réglages / prénoms ----------

  function openSettings() {
    els.settingsForm.reset();
    els.nameA.value = state.names.a;
    els.nameB.value = state.names.b;
    els.nameA.removeAttribute("aria-invalid");
    els.nameB.removeAttribute("aria-invalid");
    els.nameAError.hidden = true;
    els.nameBError.hidden = true;
    clearSyncError();
    updateSyncUI();
    els.settingsDialog.showModal();
    window.setTimeout(() => {
      els.nameA.focus();
      els.nameA.select();
    }, 30);
  }

  function submitSettings() {
    const nameA = els.nameA.value.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
    const nameB = els.nameB.value.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);

    els.nameAError.hidden = Boolean(nameA);
    els.nameBError.hidden = Boolean(nameB);
    if (nameA) els.nameA.removeAttribute("aria-invalid");
    else els.nameA.setAttribute("aria-invalid", "true");
    if (nameB) els.nameB.removeAttribute("aria-invalid");
    else els.nameB.setAttribute("aria-invalid", "true");

    if (!nameA || !nameB) {
      if (!nameA) els.nameA.focus();
      else els.nameB.focus();
      return;
    }

    state.names.a = nameA;
    state.names.b = nameB;
    state.namesUpdatedAt = Date.now();
    saveState();
    els.settingsDialog.close();
    renderAll();
    showToast("Prénoms enregistrés.");
    announce(`Les prénoms sont maintenant ${nameA} et ${nameB}.`);
  }

  // ---------- Installation ----------

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }

  function updateInstallButton() {
    els.installBtn.hidden = isStandalone();
  }

  function isIOS() {
    const ua = window.navigator.userAgent || "";
    return /iphone|ipad|ipod/i.test(ua) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  }

  function openInstallHelp() {
    if (isIOS()) {
      els.installStep1.textContent = "Ouvre P’tits Pas dans Safari, puis touche le bouton Partager (le carré avec une flèche vers le haut).";
      els.installStep2.textContent = "Fais défiler le menu et choisis « Sur l’écran d’accueil ».";
      els.installTip.textContent = "Sur iPhone et iPad, l’installation se fait toujours depuis le menu Partager du navigateur.";
    } else {
      els.installStep1.textContent = "Ouvre le menu de ton navigateur (les trois points, en haut à droite).";
      els.installStep2.textContent = "Choisis « Installer P’tits Pas » ou « Ajouter à l’écran d’accueil ».";
      els.installTip.textContent = "Sur ordinateur, l’icône d’installation apparaît aussi à droite de la barre d’adresse.";
    }
    els.installDialog.showModal();
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === "accepted") {
          showToast("Installation lancée ! P’tits Pas rejoint votre appareil.");
        }
      } catch (error) {
        openInstallHelp();
      }
      updateInstallButton();
      return;
    }
    openInstallHelp();
  }

  // ---------- Synchronisation (Cloudflare KV) ----------

  function syncURL() {
    const base = new URL("/", window.location.href);
    return new URL(`api/sync/${encodeURIComponent(syncCode)}`, base).href;
  }

  function syncPayload() {
    return {
      names: { ...state.names },
      namesUpdatedAt: state.namesUpdatedAt || 0,
      items: state.items.map((item) => ({ ...item })),
      deletions: (state.deletions || []).map((entry) => ({ ...entry })),
      updatedAt: Date.now()
    };
  }

  function mergeSyncState(remote) {
    if (!remote || typeof remote !== "object") return;
    const now = Date.now();
    const byId = new Map();

    (remote.items || []).forEach((raw) => {
      const item = sanitizeItem(raw);
      if (item) byId.set(item.id, item);
    });
    state.items.forEach((item) => {
      const incoming = byId.get(item.id);
      if (!incoming || item.updatedAt > incoming.updatedAt ||
          (item.updatedAt === incoming.updatedAt && JSON.stringify(item) > JSON.stringify(incoming))) {
        byId.set(item.id, item);
      }
    });

    const deletions = new Map();
    [remote.deletions || [], state.deletions || []].forEach((list) => {
      list.forEach((entry) => {
        if (!entry || typeof entry.id !== "string" || !Number.isFinite(entry.at)) return;
        const existing = deletions.get(entry.id);
        if (!existing || entry.at > existing.at) deletions.set(entry.id, { id: entry.id, at: entry.at });
      });
    });
    const cutoff = now - 30 * 24 * 60 * 60 * 1000;

    state.items = Array.from(byId.values()).filter((item) => {
      const deleted = deletions.get(item.id);
      return !deleted || item.updatedAt > deleted.at;
    });
    state.deletions = Array.from(deletions.values()).filter((entry) => entry.at > cutoff);

    const remoteNamesAt = Number.isFinite(remote.namesUpdatedAt) ? remote.namesUpdatedAt : 0;
    const localNamesAt = Number.isFinite(state.namesUpdatedAt) ? state.namesUpdatedAt : 0;
    if (remoteNamesAt > localNamesAt && remote.names && typeof remote.names === "object") {
      state.names.a = sanitizeName(remote.names.a, DEFAULT_NAMES.a);
      state.names.b = sanitizeName(remote.names.b, DEFAULT_NAMES.b);
      state.namesUpdatedAt = remoteNamesAt;
    }

    state.updatedAt = now;
  }

  function setSyncStatus(text, kind = "") {
    if (!els.syncStatus) return;
    els.syncStatus.textContent = text;
    els.syncStatus.classList.toggle("is-on", kind === "on");
    els.syncStatus.classList.toggle("is-error", kind === "error");
  }

  function updateSyncUI() {
    const active = Boolean(syncCode);
    if (els.syncCodeInput) els.syncCodeInput.value = syncCode;
    if (els.syncEnableBtn) els.syncEnableBtn.hidden = active;
    if (els.syncDisableBtn) els.syncDisableBtn.hidden = !active;
    if (els.syncNowBtn) els.syncNowBtn.hidden = !active;
    if (els.syncCopyBtn) els.syncCopyBtn.hidden = !active;
    if (els.syncGenerateBtn) els.syncGenerateBtn.hidden = active;

    if (!active) setSyncStatus("Synchro désactivée — liste sur cet appareil");
    else if (syncInFlight || syncQueued) setSyncStatus(`Synchro ${syncCode} · en cours…`, "on");
    else setSyncStatus(`Synchro ${syncCode} · à jour`, "on");
  }

  function markDeleted(item) {
    if (!item) return;
    state.deletions = (state.deletions || []).filter((entry) => entry.id !== item.id);
    state.deletions.push({ id: item.id, at: Date.now() });
  }

  function unmarkDeleted(id) {
    state.deletions = (state.deletions || []).filter((entry) => entry.id !== id);
  }

  function scheduleSync() {
    if (!syncCode) return;
    syncQueued = true;
    updateSyncUI();
    window.clearTimeout(syncDebounceTimer);
    syncDebounceTimer = window.setTimeout(() => {
      syncDebounceTimer = null;
      syncNow();
    }, SYNC_DEBOUNCE_MS);
  }

  async function syncNow({ silent = false } = {}) {
    if (!syncCode || syncInFlight) return;
    if (navigator.onLine === false) {
      if (!silent) showToast("Hors-ligne : la synchro reprendra dès que tu seras connecté·e.");
      return;
    }

    window.clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
    syncInFlight = true;
    updateSyncUI();

    try {
      const response = await fetch(syncURL(), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: syncPayload() }),
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);

      let namesChanged = false;
      const oldA = state.names.a;
      const oldB = state.names.b;
      mergeSyncState(data.state);
      namesChanged = oldA !== state.names.a || oldB !== state.names.b;
      saveLocalOnly();
      renderAll();
      syncQueued = false;
      updateSyncUI();
      if (!silent) showToast("Liste synchronisée.");
      if (namesChanged) announce("Les prénoms ont été mis à jour par la synchronisation.");
    } catch (error) {
      syncQueued = false;
      updateSyncUI();
      console.warn("P’tits Pas : synchro impossible.", error);
      if (!silent) {
        const message = String(error && error.message || "");
        showToast(message.includes("pas configurée")
          ? "Synchro non configurée sur le déploiement (KV manquant)."
          : "Synchro impossible pour le moment. La liste locale est conservée.");
      }
    } finally {
      syncInFlight = false;
      updateSyncUI();
    }
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // Rien de plus à faire ici.
    }
  }

  function startSyncLoop() {
    window.clearInterval(syncTimer);
    if (!syncCode) return;
    syncTimer = window.setInterval(() => syncNow({ silent: true }), SYNC_POLL_MS);
  }

  function stopSyncLoop() {
    window.clearInterval(syncTimer);
    syncTimer = null;
  }

  function clearSyncError() {
    if (els.syncCodeError) els.syncCodeError.hidden = true;
    if (els.syncCodeInput) els.syncCodeInput.removeAttribute("aria-invalid");
  }

  function enableSync() {
    const code = normalizeSyncCode(els.syncCodeInput.value);
    els.syncCodeInput.value = code;
    if (code.length !== SYNC_CODE_LENGTH) {
      if (els.syncCodeError) els.syncCodeError.hidden = false;
      els.syncCodeInput.setAttribute("aria-invalid", "true");
      els.syncCodeInput.focus();
      return;
    }
    clearSyncError();
    saveSyncCode(code);
    startSyncLoop();
    syncNow();
    const dialog = els.settingsDialog;
    if (dialog && dialog.open) dialog.close();
    announce(`Synchronisation activée avec le code ${code}.`);
  }

  function disableSync() {
    window.clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
    stopSyncLoop();
    saveSyncCode("");
    clearSyncError();
    showToast("Synchro désactivée. Vos envies restent sur cet appareil.");
    announce("Synchronisation désactivée.");
  }

  async function copySyncCode() {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(syncCode);
      showToast(`Code ${syncCode} copié.`);
    } catch (error) {
      showToast(`Votre code : ${syncCode}`);
    }
  }

  // ---------- État réseau ----------

  function updateNetworkStatus() {
    const offline = navigator.onLine === false;
    els.offlineNote.classList.toggle("is-offline", offline);
    els.offlineText.textContent = offline
      ? "Hors-ligne — vos envies restent bien au chaud"
      : "Disponible même sans connexion";
  }

  // ---------- Formulaire d’ajout ----------

  function updateCharCounter() {
    const length = els.goalTitle.value.length;
    els.charCount.textContent = String(length);
    els.formHint.classList.toggle("is-near", length > MAX_TITLE - 12);
  }

  function clearTitleError() {
    els.titleError.hidden = true;
    els.goalTitle.removeAttribute("aria-invalid");
  }

  function handleAddSubmit(event) {
    event.preventDefault();
    const title = els.goalTitle.value.trim();
    if (!title) {
      els.titleError.hidden = false;
      els.goalTitle.setAttribute("aria-invalid", "true");
      els.goalTitle.focus();
      return;
    }

    const ownerInput = $("input[name='owner']:checked", els.ownerPicker);
    const categoryInput = $("input[name='category']:checked", els.categoryPicker);
    const owner = ownerInput ? ownerInput.value : "nous";
    const category = categoryInput ? categoryInput.value : "sortie";

    const item = addGoal({ title, owner, category });
    if (!item) return;

    clearTitleError();
    els.goalTitle.value = "";
    updateCharCounter();
    els.goalTitle.focus({ preventScroll: true });

    showToast(`« ${item.title} » rejoint votre liste.`);
    announce(`Envie ajoutée : ${item.title}.`);
  }

  // ---------- Événements ----------

  function bindEvents() {
    // Ajout
    els.goalForm.addEventListener("submit", handleAddSubmit);
    els.goalTitle.addEventListener("input", () => {
      updateCharCounter();
      if (els.goalTitle.value.trim()) clearTitleError();
    });

    // Liste : délégation pour les boutons des cartes et des états vides
    els.listContent.addEventListener("click", (event) => {
      const target = event.target instanceof Element
        ? event.target.closest("[data-action]")
        : null;
      if (!target || !els.listContent.contains(target)) return;

      const action = target.dataset.action;

      if (action === "suggest") {
        const title = target.dataset.title || "";
        const category = target.dataset.category || "sortie";
        const item = addGoal({ title, owner: "nous", category });
        if (!item) return;
        showToast(`« ${item.title} » rejoint votre liste.`);
        announce(`Envie ajoutée : ${item.title}.`);
        window.requestAnimationFrame(() => {
          const card = cardFor(item.id);
          if (!card) return;
          card.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
          const button = $("[data-action='toggle']", card);
          if (button) button.focus({ preventScroll: true });
        });
        return;
      }

      if (action === "reset-filters") {
        filters = { status: "all", owner: "all" };
        clearPopFlags();
        renderList();
        const tab = $(".tab[data-status='all']");
        if (tab) tab.focus({ preventScroll: true });
        announce("Tous les filtres sont retirés.");
        return;
      }

      if (action === "set-status") {
        const nextStatus = target.dataset.status;
        if (["all", "active", "done"].includes(nextStatus)) {
          filters.status = nextStatus;
          clearPopFlags();
          renderList();
          const tab = $(`.tab[data-status='${nextStatus}']`);
          if (tab) tab.focus({ preventScroll: true });
        }
        return;
      }

      const card = target.closest(".goal-card");
      if (!card) return;
      const id = card.dataset.id;

      if (action === "toggle") toggleGoal(id);
      else if (action === "edit") openEditDialog(id);
      else if (action === "delete") deleteGoal(id);
    });

    // Filtres de statut
    els.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        if (filters.status === tab.dataset.status) return;
        filters.status = tab.dataset.status;
        clearPopFlags();
        renderList();
      });
    });

    // Filtres de personne
    els.ownerFilters.forEach((chip) => {
      chip.addEventListener("click", () => {
        if (filters.owner === chip.dataset.ownerFilter) return;
        filters.owner = chip.dataset.ownerFilter;
        clearPopFlags();
        renderList();
      });
    });

    // Édition
    els.editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      submitEdit();
    });
    els.editGoalTitle.addEventListener("input", () => {
      if (els.editGoalTitle.value.trim()) {
        els.editError.hidden = true;
        els.editGoalTitle.removeAttribute("aria-invalid");
      }
    });

    // Réglages
    els.settingsBtn.addEventListener("click", openSettings);
    els.settingsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      submitSettings();
    });

    // Synchro
    if (els.syncEnableBtn) els.syncEnableBtn.addEventListener("click", enableSync);
    if (els.syncDisableBtn) els.syncDisableBtn.addEventListener("click", disableSync);
    if (els.syncNowBtn) els.syncNowBtn.addEventListener("click", () => syncNow());
    if (els.syncGenerateBtn) {
      els.syncGenerateBtn.addEventListener("click", () => {
        els.syncCodeInput.value = makeSyncCode();
        clearSyncError();
        els.syncCodeInput.focus();
      });
    }
    if (els.syncCopyBtn) els.syncCopyBtn.addEventListener("click", copySyncCode);
    if (els.syncCodeInput) {
      els.syncCodeInput.addEventListener("input", () => {
        const cursor = els.syncCodeInput.selectionStart;
        const clean = normalizeSyncCode(els.syncCodeInput.value);
        els.syncCodeInput.value = clean;
        if (cursor !== null) els.syncCodeInput.setSelectionRange(cursor, cursor);
        if (clean.length === SYNC_CODE_LENGTH) clearSyncError();
      });
    }
    window.addEventListener("online", () => {
      updateNetworkStatus();
      if (syncCode) syncNow({ silent: true });
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && syncCode) syncNow({ silent: true });
    });
    [
      [els.nameA, els.nameAError],
      [els.nameB, els.nameBError]
    ].forEach(([input, error]) => {
      input.addEventListener("input", () => {
        if (input.value.trim()) {
          error.hidden = true;
          input.removeAttribute("aria-invalid");
        }
      });
    });

    // Fermeture des dialogues (bouton, fond, croix)
    $$("dialog.modal").forEach((dialog) => {
      $$("[data-close-dialog]", dialog).forEach((button) => {
        button.addEventListener("click", () => dialog.close());
      });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
    });
    els.editDialog.addEventListener("close", () => {
      els.editError.hidden = true;
      els.editGoalTitle.removeAttribute("aria-invalid");
    });
    els.settingsDialog.addEventListener("close", () => {
      els.nameAError.hidden = true;
      els.nameBError.hidden = true;
      els.nameA.removeAttribute("aria-invalid");
      els.nameB.removeAttribute("aria-invalid");
    });

    // Installation
    els.installBtn.addEventListener("click", handleInstallClick);
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredPrompt = event;
      updateInstallButton();
    });
    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      updateInstallButton();
      showToast("P’tits Pas est installée sur votre appareil !");
    });
    window.matchMedia("(display-mode: standalone)").addEventListener?.("change", updateInstallButton);

    // Réseau
    window.addEventListener("offline", updateNetworkStatus);

    // Synchronisation douce entre deux onglets ouverts
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY) return;
      state = loadState();
      clearPopFlags();
      renderAll();
    });
  }

  // ---------- Démarrage ----------

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((error) => {
        console.warn("P’tits Pas : le service worker n’a pas pu s’enregistrer.", error);
      });
    });
  }

  function focusShortcutTarget() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("add")) return;
    window.setTimeout(() => {
      const composer = $("#ajouter");
      if (composer) composer.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      els.goalTitle.focus({ preventScroll: true });
    }, 120);
  }

  function init() {
    bindEvents();
    updateInstallButton();
    updateNetworkStatus();
    updateCharCounter();
    updateSyncUI();
    renderAll();
    if (syncCode) {
      startSyncLoop();
      syncNow({ silent: true });
    }
    registerServiceWorker();
    focusShortcutTarget();
  }

  init();
})();
