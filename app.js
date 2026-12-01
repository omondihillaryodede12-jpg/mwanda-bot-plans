const BOT_USERNAME = "Bells12_bot";
const USD_TO_KES_RATE = 129; // Update as needed or fetch from a live FX endpoint
const ADMIN_PIN = "2026"; // Change to your preferred admin PIN
const VAULT_STORAGE_KEY = "mwanda_vault_items_v1";

const PLAN_DETAILS = {
  bronze: {
    key: "bronze",
    title: "Bronze — 1 week",
    duration: "7 Days",
    amountKes: 199,
  },
  silver: {
    key: "silver",
    title: "Silver — 1 month",
    duration: "30 Days",
    amountKes: 499,
  },
};

const PAYMENT_OPTIONS = {
  mpesa: {
    key: "mpesa",
    label: "M-Pesa",
    requiresPhone: true,
    fieldLabel: "M-Pesa Phone Number",
    placeholder: "0712345678 or 0112345678 or 254712345678",
  },
  airtel: {
    key: "airtel",
    label: "Airtel Money",
    requiresPhone: true,
    fieldLabel: "Airtel Money Phone Number",
    placeholder: "0712345678 or 0112345678 or 254712345678",
  },
  bank: {
    key: "bank",
    label: "Bank Transfer",
    requiresPhone: false,
    fieldLabel: "Optional Reference / Note",
    placeholder: "Optional: your name or bank reference",
  },
  card: {
    key: "card",
    label: "Card",
    requiresPhone: false,
    fieldLabel: "Optional Reference / Note",
    placeholder: "Optional: checkout note",
  },
  crypto: {
    key: "crypto",
    label: "Crypto",
    requiresPhone: false,
    fieldLabel: "Optional Network / Asset (e.g. USDT, BNB, POL)",
    placeholder: "Optional: USDT / BNB / POL",
  },
};

const DEFAULT_VAULT_ITEMS = [
  {
    id: "vault-1",
    title: "Private Breakdown Video: Execution & Systems",
    format: "Video",
    priceKes: 350,
    preview:
      "Short preview: Watch the full walkthrough on structuring workflows and keeping momentum without burnout.",
    mediaUrl: "",
  },
  {
    id: "vault-2",
    title: "Community Playbook & Checklists",
    format: "Guide",
    priceKes: 650,
    preview:
      "Short preview: Actionable templates, decision checklists, and step-by-step notes for members.",
    mediaUrl: "",
  },
];

let currentCurrency = "KES";
let isAdminMode = false;
let vaultItems = loadVaultItems();
let activeVaultPushItem = null;
let pushTimer = null;
let vaultPushTimer = null;

const params = new URLSearchParams(window.location.search);
const tgUserId = params.get("user_id");
const requestedPage = params.get("page");

const tgUserBadge = document.getElementById("tgUserBadge");
const currencySelect = document.getElementById("currencySelect");
const roleToggleBtn = document.getElementById("roleToggleBtn");
const navButtons = document.querySelectorAll(".nav-btn");
const jumpButtons = document.querySelectorAll(".jump-page-btn");
const pageViews = {
  home: document.getElementById("page-home"),
  payments: document.getElementById("page-payments"),
  vault: document.getElementById("page-vault"),
};

// Payment section elements
const drawer = document.getElementById("checkoutDrawer");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");
const selectedPlanHeading = document.getElementById("selectedPlanHeading");
const planDropdown = document.getElementById("planDropdown");
const paymentMethodDropdown = document.getElementById("paymentMethodDropdown");
const detailLabel = document.getElementById("detailLabel");
const detailInput = document.getElementById("detailInput");
const checkoutForm = document.getElementById("checkoutForm");
const formError = document.getElementById("formError");
const botPromptBox = document.getElementById("botPromptBox");
const promptSummary = document.getElementById("promptSummary");
const telegramDeepLink = document.getElementById("telegramDeepLink");
const sendPushBtn = document.getElementById("sendPushBtn");
const pushStatusBox = document.getElementById("pushStatusBox");
const pushStatusTitle = document.getElementById("pushStatusTitle");
const pushStatusText = document.getElementById("pushStatusText");
const pushTelegramLink = document.getElementById("pushTelegramLink");
const planCards = document.querySelectorAll(".plan-card");
const selectButtons = document.querySelectorAll(".select-plan-btn");

// Vault & Admin elements
const vaultRoleBadge = document.getElementById("vaultRoleBadge");
const vaultTitle = document.getElementById("vaultTitle");
const vaultSubtitle = document.getElementById("vaultSubtitle");
const adminVaultPanel = document.getElementById("adminVaultPanel");
const adminVaultForm = document.getElementById("adminVaultForm");
const vaultTitleInput = document.getElementById("vaultTitleInput");
const vaultTypeSelect = document.getElementById("vaultTypeSelect");
const vaultPriceInput = document.getElementById("vaultPriceInput");
const vaultPriceCurrency = document.getElementById("vaultPriceCurrency");
const vaultPreviewInput = document.getElementById("vaultPreviewInput");
const vaultMediaUrlInput = document.getElementById("vaultMediaUrlInput");
const vaultFormError = document.getElementById("vaultFormError");
const resetVaultBtn = document.getElementById("resetVaultBtn");
const vaultGrid = document.getElementById("vaultGrid");
const rateFooterText = document.getElementById("rateFooterText");

// Vault push-up modal elements
const vaultPushModal = document.getElementById("vaultPushModal");
const closePushModalBtn = document.getElementById("closePushModalBtn");
const modalItemTitle = document.getElementById("modalItemTitle");
const modalPriceSummary = document.getElementById("modalPriceSummary");
const modalPreviewSummary = document.getElementById("modalPreviewSummary");
const vaultPushForm = document.getElementById("vaultPushForm");
const vaultPayMethod = document.getElementById("vaultPayMethod");
const vaultPayDetailLabel = document.getElementById("vaultPayDetailLabel");
const vaultPayDetailInput = document.getElementById("vaultPayDetailInput");
const vaultPushError = document.getElementById("vaultPushError");
const triggerVaultPushBtn = document.getElementById("triggerVaultPushBtn");
const vaultPushFeedback = document.getElementById("vaultPushFeedback");
const vaultPushStatusTitle = document.getElementById("vaultPushStatusTitle");
const vaultPushStatusDesc = document.getElementById("vaultPushStatusDesc");
const vaultBotFallbackLink = document.getElementById("vaultBotFallbackLink");

if (tgUserId && /^\d+$/.test(tgUserId)) {
  tgUserBadge.textContent = `Telegram ID: ${tgUserId}`;
  tgUserBadge.classList.remove("hidden");
}

function loadVaultItems() {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [...DEFAULT_VAULT_ITEMS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length
      ? parsed
      : [...DEFAULT_VAULT_ITEMS];
  } catch {
    return [...DEFAULT_VAULT_ITEMS];
  }
}

function saveVaultItems() {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaultItems));
  } catch {
    // Ignore storage quota issues
  }
}

function kesToUsd(kesAmount) {
  return Number(kesAmount) / USD_TO_KES_RATE;
}

function usdToKes(usdAmount) {
  return Math.round(Number(usdAmount) * USD_TO_KES_RATE);
}

function formatPriceDual(kesAmount) {
  const kesNum = Math.round(Number(kesAmount) || 0);
  const usdNum = kesToUsd(kesNum).toFixed(2);
  if (currentCurrency === "USD") {
    return {
      primary: `$${usdNum}`,
      secondary: `≈ Ksh ${kesNum.toLocaleString()}`,
    };
  }
  return {
    primary: `Ksh ${kesNum.toLocaleString()}`,
    secondary: `≈ $${usdNum}`,
  };
}

function setActivePage(pageKey) {
  const target = pageViews[pageKey] ? pageKey : "home";
  Object.entries(pageViews).forEach(([key, el]) => {
    if (el) el.classList.toggle("is-active", key === target);
  });
  navButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.page === target);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => setActivePage(btn.dataset.page));
});

jumpButtons.forEach((btn) => {
  btn.addEventListener("click", () => setActivePage(btn.dataset.target));
});

function refreshCurrencyDisplays() {
  document.querySelectorAll(".plan-card").forEach((card) => {
    const planKey = card.dataset.plan || card.id.replace("card-", "");
    const plan = PLAN_DETAILS[planKey];
    if (!plan) return;
    const formatted = formatPriceDual(plan.amountKes);
    const amountEl = card.querySelector(".amount");
    const altEl = card.querySelector(".alt-price");
    const btnEl = card.querySelector(".select-plan-btn");
    if (amountEl) amountEl.textContent = formatted.primary;
    if (altEl) altEl.textContent = formatted.secondary;
    if (btnEl) {
      btnEl.textContent = `Select ${plan.title.split(" — ")[0]} — ${formatted.primary}`;
    }
  });

  if (planDropdown) {
    const currentVal = planDropdown.value || "bronze";
    planDropdown.innerHTML = Object.values(PLAN_DETAILS)
      .map((p) => {
        const f = formatPriceDual(p.amountKes);
        return `<option value="${p.key}">${p.title} (${p.duration}) — ${f.primary} (${f.secondary})</option>`;
      })
      .join("");
    planDropdown.value = PLAN_DETAILS[currentVal] ? currentVal : "bronze";
  }

  if (rateFooterText) {
    rateFooterText.textContent = `MWANDA COMMUNITY • Conversion rate: $1 USD = Ksh ${USD_TO_KES_RATE} • Display: ${currentCurrency}`;
  }

  if (drawer && !drawer.classList.contains("hidden")) {
    syncCheckoutUI();
  }
  renderVault();
}

currencySelect.addEventListener("change", () => {
  currentCurrency = currencySelect.value === "USD" ? "USD" : "KES";
  refreshCurrencyDisplays();
});

function syncRoleAppearance() {
  if (roleToggleBtn) {
    roleToggleBtn.textContent = isAdminMode ? "Mode: Admin" : "Mode: User";
    roleToggleBtn.classList.toggle("is-admin", isAdminMode);
  }
  if (adminVaultPanel) {
    adminVaultPanel.classList.toggle("hidden", !isAdminMode);
  }
  if (vaultRoleBadge) {
    vaultRoleBadge.textContent = isAdminMode
      ? "Admin Mode — Publish & Price Content"
      : "Member Vault — Locked Preview";
  }
  if (vaultTitle) {
    vaultTitle.textContent = isAdminMode
      ? "Vault Publisher Studio"
      : "Locked Content Vault";
  }
  if (vaultSubtitle) {
    vaultSubtitle.textContent = isAdminMode
      ? "Add new locked items, set prices in KSh or USD with automatic conversion, and preview how members see them."
      : "Locked content shows a blurred preview and short summary. Tap Buy below any item to trigger a payment push-up.";
  }
  renderVault();
}

roleToggleBtn.addEventListener("click", () => {
  if (!isAdminMode) {
    const enteredPin = window.prompt("Enter Admin PIN:");
    if (enteredPin !== ADMIN_PIN) {
      window.alert("Incorrect Admin PIN.");
      return;
    }
    isAdminMode = true;
  } else {
    isAdminMode = false;
  }
  syncRoleAppearance();
});

function normalizeKenyaPhone(raw) {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  const match = cleaned.match(/^(?:\+?254|0)([17]\d{8})$/);
  return match ? `254${match[1]}` : null;
}

function sanitizePayloadSegment(raw) {
  return raw.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24);
}

function buildCheckoutPayload() {
  const plan = PLAN_DETAILS[planDropdown.value] || PLAN_DETAILS.bronze;
  const method =
    PAYMENT_OPTIONS[paymentMethodDropdown.value] || PAYMENT_OPTIONS.mpesa;
  const rawDetail = detailInput ? detailInput.value.trim() : "";

  let detailSegment = "";
  let summaryDetail = method.label;

  if (method.requiresPhone) {
    const normalizedPhone = normalizeKenyaPhone(rawDetail);
    if (!normalizedPhone) {
      formError.textContent = `Enter a valid ${method.label} number (07XXXXXXXX, 01XXXXXXXX, or 2547XXXXXXXX).`;
      formError.classList.remove("hidden");
      if (detailInput) detailInput.focus();
      return null;
    }
    detailSegment = `_${normalizedPhone}`;
    summaryDetail = `${method.label} (+${normalizedPhone})`;
  } else if (rawDetail) {
    const cleaned = sanitizePayloadSegment(rawDetail);
    if (cleaned) {
      detailSegment = `_${cleaned}`;
      summaryDetail = `${method.label} (${cleaned})`;
    }
  }

  formError.classList.add("hidden");
  const payload = `plan_${plan.key}_${method.key}${detailSegment}`;
  const deepLink = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payload)}`;
  return { plan, method, summaryDetail, deepLink };
}

function hideResultBoxes() {
  clearTimeout(pushTimer);
  if (sendPushBtn) {
    sendPushBtn.disabled = false;
    sendPushBtn.textContent = "Send & Wait for Push";
  }
  if (botPromptBox) botPromptBox.classList.add("hidden");
  if (pushStatusBox) pushStatusBox.classList.add("hidden");
  if (pushTelegramLink) pushTelegramLink.classList.add("hidden");
}

function syncCheckoutUI() {
  const plan = PLAN_DETAILS[planDropdown.value] || PLAN_DETAILS.bronze;
  const method =
    PAYMENT_OPTIONS[paymentMethodDropdown.value] || PAYMENT_OPTIONS.mpesa;
  const price = formatPriceDual(plan.amountKes);

  selectedPlanHeading.textContent = `${plan.title} (${plan.duration}) — ${price.primary} (${price.secondary}) • ${method.label}`;
  detailLabel.textContent = method.fieldLabel;
  detailInput.placeholder = method.placeholder;

  planCards.forEach((card) => {
    card.classList.toggle("plan-card--selected", card.id === `card-${plan.key}`);
  });

  hideResultBoxes();
  formError.classList.add("hidden");
}

function openDrawerForPlan(planKey) {
  planDropdown.value = PLAN_DETAILS[planKey] ? planKey : "bronze";
  syncCheckoutUI();
  drawer.classList.remove("hidden");
  drawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
  setTimeout(() => detailInput.focus(), 150);
}

selectButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    openDrawerForPlan(btn.dataset.plan);
  });
});

planDropdown.addEventListener("change", syncCheckoutUI);
paymentMethodDropdown.addEventListener("change", syncCheckoutUI);

closeDrawerBtn.addEventListener("click", () => {
  hideResultBoxes();
  drawer.classList.add("hidden");
  planCards.forEach((card) => card.classList.remove("plan-card--selected"));
});

if (sendPushBtn) {
  sendPushBtn.addEventListener("click", () => {
    const built = buildCheckoutPayload();
    if (!built) return;
    const { plan, summaryDetail, deepLink } = built;
    const price = formatPriceDual(plan.amountKes);

    hideResultBoxes();
    sendPushBtn.disabled = true;
    sendPushBtn.textContent = "Waiting for push...";
    pushTelegramLink.href = deepLink;
    pushStatusTitle.textContent = "Waiting for push...";
    pushStatusText.textContent = `Preparing ${plan.title} (${price.primary} / ${price.secondary}) via ${summaryDetail}.`;
    pushStatusBox.classList.remove("hidden");

    pushTimer = setTimeout(() => {
      sendPushBtn.disabled = false;
      sendPushBtn.textContent = "Send & Wait for Push";
      pushStatusTitle.textContent = "Continue in Telegram to complete";
      pushStatusText.textContent = `Connect your backend payment API for automatic push confirmation, or open @${BOT_USERNAME} with ${summaryDetail}.`;
      pushTelegramLink.classList.remove("hidden");
    }, 2500);
  });
}

checkoutForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const built = buildCheckoutPayload();
  if (!built) return;
  const { plan, summaryDetail, deepLink } = built;
  const price = formatPriceDual(plan.amountKes);

  hideResultBoxes();
  telegramDeepLink.href = deepLink;
  promptSummary.textContent = `${plan.title} (${price.primary} • ${price.secondary}) • ${summaryDetail}. Tap below to open the bot and continue.`;
  botPromptBox.classList.remove("hidden");
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderVault() {
  if (!vaultGrid) return;
  if (!vaultItems.length) {
    vaultGrid.innerHTML = `<p class="subtitle">No vault items published yet.</p>`;
    return;
  }

  vaultGrid.innerHTML = vaultItems
    .map((item) => {
      const price = formatPriceDual(item.priceKes);
      const blurClass = isAdminMode ? "" : "is-blurred";
      const lockLabel = isAdminMode ? "🔓 Admin Preview" : "🔒 Locked Content";
      const mediaHtml = item.mediaUrl
        ? `<img src="${escapeHtml(item.mediaUrl)}" alt="${escapeHtml(item.title)}" />`
        : `<div class="vault-placeholder-art">${escapeHtml(item.format)} • ${escapeHtml(item.title)}</div>`;

      const adminControls = isAdminMode
        ? `<div class="admin-card-actions">
             <button type="button" class="btn-delete-sm" data-delete-id="${escapeHtml(item.id)}">
               Delete Item
             </button>
           </div>`
        : "";

      return `
        <article class="vault-card">
          <div class="vault-media-stage ${blurClass}">
            <div class="vault-media-content">${mediaHtml}</div>
            <span class="lock-chip">${lockLabel}</span>
            <span class="format-chip">${escapeHtml(item.format)}</span>
          </div>
          <div class="vault-body">
            <h3>${escapeHtml(item.title)}</h3>
            <p class="vault-preview-text">${escapeHtml(item.preview)}</p>
            <div class="vault-price-row">
              <span class="vault-main-price">${price.primary}</span>
              <span class="vault-sub-price">${price.secondary}</span>
            </div>
            <button
              type="button"
              class="btn btn-accent vault-buy-btn"
              data-vault-id="${escapeHtml(item.id)}"
            >
              Buy ${price.primary} — Payment Push
            </button>
            ${adminControls}
          </div>
        </article>
      `;
    })
    .join("");

  vaultGrid.querySelectorAll(".vault-buy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = vaultItems.find((i) => i.id === btn.dataset.vaultId);
      if (found) openVaultPushModal(found);
    });
  });

  vaultGrid.querySelectorAll(".btn-delete-sm").forEach((btn) => {
    btn.addEventListener("click", () => {
      vaultItems = vaultItems.filter((i) => i.id !== btn.dataset.deleteId);
      saveVaultItems();
      renderVault();
    });
  });
}

adminVaultForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = vaultTitleInput.value.trim();
  const format = vaultTypeSelect.value;
  const rawPrice = Number(vaultPriceInput.value);
  const inputCurr = vaultPriceCurrency.value;
  const preview = vaultPreviewInput.value.trim();
  const mediaUrl = vaultMediaUrlInput.value.trim();

  if (!title || !preview || Number.isNaN(rawPrice) || rawPrice <= 0) {
    vaultFormError.textContent =
      "Enter a title, a short preview, and a valid price greater than 0.";
    vaultFormError.classList.remove("hidden");
    return;
  }

  vaultFormError.classList.add("hidden");
  const priceKes = inputCurr === "USD" ? usdToKes(rawPrice) : Math.round(rawPrice);

  vaultItems.unshift({
    id: `vault-${Date.now()}`,
    title,
    format,
    priceKes,
    preview,
    mediaUrl,
  });
  saveVaultItems();
  renderVault();
  adminVaultForm.reset();
});

resetVaultBtn.addEventListener("click", () => {
  vaultItems = [...DEFAULT_VAULT_ITEMS];
  saveVaultItems();
  renderVault();
});

function syncVaultPushMethodUI() {
  const needsPhone =
    vaultPayMethod.value === "mpesa" || vaultPayMethod.value === "airtel";
  if (needsPhone) {
    vaultPayDetailLabel.textContent =
      vaultPayMethod.value === "airtel"
        ? "Airtel Money Phone Number"
        : "M-Pesa Phone Number";
    vaultPayDetailInput.placeholder = "0712345678 or 0112345678 or 254712345678";
  } else {
    vaultPayDetailLabel.textContent = "Optional Reference / Wallet Note";
    vaultPayDetailInput.placeholder = "Optional: reference or asset (USDT/BNB/POL)";
  }
}

vaultPayMethod.addEventListener("change", syncVaultPushMethodUI);

function openVaultPushModal(item) {
  activeVaultPushItem = item;
  clearTimeout(vaultPushTimer);
  const price = formatPriceDual(item.priceKes);

  modalItemTitle.textContent = item.title;
  modalPriceSummary.textContent = `Price: ${price.primary} (${price.secondary}) • ${item.format}`;
  modalPreviewSummary.textContent = item.preview;
  vaultPushError.classList.add("hidden");
  vaultPushFeedback.classList.add("hidden");
  vaultBotFallbackLink.classList.add("hidden");
  triggerVaultPushBtn.disabled = false;
  triggerVaultPushBtn.textContent = "Send Payment Push";
  syncVaultPushMethodUI();
  vaultPushModal.classList.remove("hidden");
}

function closeVaultPushModal() {
  clearTimeout(vaultPushTimer);
  activeVaultPushItem = null;
  vaultPushModal.classList.add("hidden");
}

closePushModalBtn.addEventListener("click", closeVaultPushModal);
vaultPushModal.addEventListener("click", (e) => {
  if (e.target === vaultPushModal) closeVaultPushModal();
});

vaultPushForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!activeVaultPushItem) return;

  const method = vaultPayMethod.value;
  const rawDetail = vaultPayDetailInput.value.trim();
  const needsPhone = method === "mpesa" || method === "airtel";
  let detailSegment = "";
  let summaryDetail = method.toUpperCase();

  if (needsPhone) {
    const norm = normalizeKenyaPhone(rawDetail);
    if (!norm) {
      vaultPushError.textContent =
        "Enter a valid phone number (07XXXXXXXX, 01XXXXXXXX, or 2547XXXXXXXX).";
      vaultPushError.classList.remove("hidden");
      vaultPayDetailInput.focus();
      return;
    }
    detailSegment = `_${norm}`;
    summaryDetail = `${method.toUpperCase()} (+${norm})`;
  } else if (rawDetail) {
    const cleaned = sanitizePayloadSegment(rawDetail);
    if (cleaned) {
      detailSegment = `_${cleaned}`;
      summaryDetail = `${method.toUpperCase()} (${cleaned})`;
    }
  }

  vaultPushError.classList.add("hidden");
  triggerVaultPushBtn.disabled = true;
  triggerVaultPushBtn.textContent = "Sending push...";

  const payload = `vault_${activeVaultPushItem.id}_${method}${detailSegment}`;
  const deepLink = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payload)}`;
  const price = formatPriceDual(activeVaultPushItem.priceKes);

  vaultBotFallbackLink.href = deepLink;
  vaultBotFallbackLink.classList.add("hidden");
  vaultPushStatusTitle.textContent = "Payment push sent...";
  vaultPushStatusDesc.textContent = `Awaiting confirmation for "${activeVaultPushItem.title}" (${price.primary} / ${price.secondary}) via ${summaryDetail}.`;
  vaultPushFeedback.classList.remove("hidden");

  vaultPushTimer = setTimeout(() => {
    triggerVaultPushBtn.disabled = false;
    triggerVaultPushBtn.textContent = "Send Payment Push";
    vaultPushStatusTitle.textContent = "Ready for API / Telegram completion";
    vaultPushStatusDesc.textContent = `Connect your payment webhook/API for live push verification, or continue in @${BOT_USERNAME}.`;
    vaultBotFallbackLink.classList.remove("hidden");
  }, 2500);
});

// Initialize view
refreshCurrencyDisplays();
syncRoleAppearance();
if (requestedPage && pageViews[requestedPage]) {
  setActivePage(requestedPage);
}