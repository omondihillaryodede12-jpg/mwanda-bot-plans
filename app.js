const BOT_USERNAME = "Bells12_bot";
const USD_TO_KES_RATE = 129;
const AD_FEE_KES = 20;
const ADMIN_PIN = "Mwanda121";
const VAULT_STORAGE_KEY = "mwanda_vault_items_v3";
const VAULT_USED_CODES_KEY = "mwanda_vault_used_codes_v1";

const DEFAULT_VAULT_ITEMS = [];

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
    requiresReference: false,
    fieldLabel: "M-Pesa Phone Number",
    placeholder: "0712345678 or 0112345678 or 254712345678",
    instructionsTitle: "M-Pesa STK Push",
    instructions:
      "Enter your Safaricom M-Pesa number below to trigger a payment prompt or open @Bells12_bot to pay.",
  },
  airtel: {
    key: "airtel",
    label: "Airtel Money",
    requiresPhone: true,
    requiresReference: false,
    fieldLabel: "Airtel Money Phone Number",
    placeholder: "0712345678 or 0112345678 or 254712345678",
    instructionsTitle: "Airtel Money Push",
    instructions:
      "Enter your Airtel Money number below to initiate a prompt or open @Bells12_bot to complete payment.",
  },
  bank: {
    key: "bank",
    label: "Bank Transfer",
    requiresPhone: false,
    requiresReference: true,
    fieldLabel: "Bank Transfer Reference / Sender Name",
    placeholder: "e.g. EQ-984312 or John Kamau",
    instructionsTitle: "Bank Transfer Details (No Auto Pop-Up — Send Manually)",
    instructions: [
      "Bank: Equity Bank Kenya",
      "Account Name: MWANDA COMMUNITY",
      "Account Number: YOUR_BANK_ACCOUNT_NUMBER",
      "1. Transfer the exact plan amount in your banking app or branch.",
      "2. Enter your bank reference or sender name below.",
      "3. Click Continue in Telegram Bot to submit for verification.",
    ].join("\n"),
  },
  card: {
    key: "card",
    label: "Card",
    requiresPhone: false,
    requiresReference: false,
    fieldLabel: "Cardholder Name / Receipt Note (Optional)",
    placeholder: "Optional: your name or card note",
    instructionsTitle: "Card Checkout via Telegram Bot",
    instructions:
      "Card payments do not trigger a direct bank pop-up from this form. Tap Continue in Telegram Bot below to get your card payment link.",
  },
  crypto: {
    key: "crypto",
    label: "Crypto",
    requiresPhone: false,
    requiresReference: true,
    fieldLabel: "Crypto Transaction Hash (TXID)",
    placeholder: "Paste TXID (e.g. 0x... or network transfer hash)",
    instructionsTitle: "Crypto Transfer Details (No Auto Pop-Up — Send From Wallet)",
    instructions: [
      "Supported Assets: USDT / BNB / POL (BEP20 or Polygon)",
      "Wallet Address: YOUR_CRYPTO_WALLET_ADDRESS",
      "1. Send the exact USD equivalent from your wallet/exchange on a supported network.",
      "2. Paste your Transaction Hash (TXID) below.",
      "3. Click Continue in Telegram Bot to confirm your TXID.",
    ].join("\n"),
  },
};

let currentCurrency = "USD";
let isAdminMode = false;
let vaultItems = loadVaultItems();
let usedAccessCodes = loadUsedAccessCodes();
let unlockedSessions = new Map();
let activeVaultPushItem = null;
let pushTimer = null;
let vaultPushTimer = null;
let adPushTimer = null;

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
  advertise: document.getElementById("page-advertise"),
  vault: document.getElementById("page-vault"),
};

// Payment elements
const drawer = document.getElementById("checkoutDrawer");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");
const selectedPlanHeading = document.getElementById("selectedPlanHeading");
const planDropdown = document.getElementById("planDropdown");
const paymentMethodDropdown = document.getElementById("paymentMethodDropdown");
const paymentInstructionsBox = document.getElementById("paymentInstructionsBox");
const paymentInstructionsTitle = document.getElementById(
  "paymentInstructionsTitle"
);
const paymentInstructionsText = document.getElementById(
  "paymentInstructionsText"
);
const copyPaymentDetailsBtn = document.getElementById("copyPaymentDetailsBtn");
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

// Advertisement section elements
const adFeeHeading = document.getElementById("adFeeHeading");
const adComposerForm = document.getElementById("adComposerForm");
const adPayMethod = document.getElementById("adPayMethod");
const adPayDetailLabel = document.getElementById("adPayDetailLabel");
const adPayDetailInput = document.getElementById("adPayDetailInput");
const adHeadlineInput = document.getElementById("adHeadlineInput");
const adDetailsInput = document.getElementById("adDetailsInput");
const adContactInput = document.getElementById("adContactInput");
const adFormError = document.getElementById("adFormError");
const sendAdPushBtn = document.getElementById("sendAdPushBtn");
const adPushFeedbackBox = document.getElementById("adPushFeedbackBox");
const adPushStatusTitle = document.getElementById("adPushStatusTitle");
const adPushStatusDesc = document.getElementById("adPushStatusDesc");
const adPushBotLink = document.getElementById("adPushBotLink");
const adTemplatePreviewBox = document.getElementById("adTemplatePreviewBox");
const adTemplateOutput = document.getElementById("adTemplateOutput");
const adBotCommandOutput = document.getElementById("adBotCommandOutput");
const adBotOpenLink = document.getElementById("adBotOpenLink");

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
const vaultVideoFileInput = document.getElementById("vaultVideoFileInput");
const vaultVideoUrlInput = document.getElementById("vaultVideoUrlInput");
const vaultUserCountInput = document.getElementById("vaultUserCountInput");
const vaultGeneratedCodesPreview = document.getElementById(
  "vaultGeneratedCodesPreview"
);
const regenerateCodesBtn = document.getElementById("regenerateCodesBtn");
const vaultFormError = document.getElementById("vaultFormError");
const clearVaultBtn = document.getElementById("clearVaultBtn");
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

if (tgUserId && /^\d+$/.test(tgUserId) && tgUserBadge) {
  tgUserBadge.textContent = `Telegram ID: ${tgUserId}`;
  tgUserBadge.classList.remove("hidden");
}

if (currencySelect) {
  currencySelect.value = currentCurrency;
}

document.addEventListener("contextmenu", (e) => {
  if (
    e.target.closest(".vault-media-stage") ||
    e.target.closest(".protected-video-wrap")
  ) {
    e.preventDefault();
  }
});

if (copyPaymentDetailsBtn && paymentInstructionsText) {
  copyPaymentDetailsBtn.addEventListener("click", async () => {
    const textToCopy = paymentInstructionsText.textContent || "";
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      copyPaymentDetailsBtn.textContent = "Copied!";
      setTimeout(() => {
        copyPaymentDetailsBtn.textContent = "Copy Details";
      }, 1800);
    } catch {
      copyPaymentDetailsBtn.textContent = "Copy failed";
    }
  });
}

function generateSingleUseCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let token = "";
  for (let i = 0; i < 8; i += 1) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MW-${token.slice(0, 4)}-${token.slice(4)}`;
}

function generateUniqueCodesBatch(count) {
  const safeCount = Math.max(1, Math.min(200, Number(count) || 5));
  const codes = [];
  const seen = new Set(usedAccessCodes);

  vaultItems.forEach((item) => {
    (item.userCodes || []).forEach((entry) => {
      if (entry && entry.code) seen.add(entry.code.toUpperCase());
    });
  });

  while (codes.length < safeCount) {
    const candidate = generateSingleUseCode();
    if (!seen.has(candidate)) {
      seen.add(candidate);
      codes.push(candidate);
    }
  }
  return codes;
}

function refreshDraftCodesPreview() {
  if (!vaultGeneratedCodesPreview) return;
  const count = vaultUserCountInput ? Number(vaultUserCountInput.value) || 5 : 5;
  const batch = generateUniqueCodesBatch(count);
  vaultGeneratedCodesPreview.value = batch.join(", ");
}

if (regenerateCodesBtn) {
  regenerateCodesBtn.addEventListener("click", refreshDraftCodesPreview);
}
if (vaultUserCountInput) {
  vaultUserCountInput.addEventListener("change", refreshDraftCodesPreview);
}
refreshDraftCodesPreview();

function loadVaultItems() {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [...DEFAULT_VAULT_ITEMS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_VAULT_ITEMS];
  } catch {
    return [...DEFAULT_VAULT_ITEMS];
  }
}

function saveVaultItems() {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaultItems));
  } catch {
    if (vaultFormError) {
      vaultFormError.textContent =
        "Note: Large video is active in this browser session. For permanent storage across reloads, use a smaller clip or upload to a host/URL.";
      vaultFormError.classList.remove("hidden");
    }
  }
}

function loadUsedAccessCodes() {
  try {
    const raw = localStorage.getItem(VAULT_USED_CODES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(arr) ? arr.map((c) => String(c).toUpperCase()) : []
    );
  } catch {
    return new Set();
  }
}

function saveUsedAccessCodes() {
  try {
    localStorage.setItem(
      VAULT_USED_CODES_KEY,
      JSON.stringify([...usedAccessCodes])
    );
  } catch {
    // Ignore storage issues
  }
}

function kesToUsd(kesAmount) {
  return Number(kesAmount) / USD_TO_KES_RATE;
}

function usdToKes(usdAmount) {
  return Math.round(Number(usdAmount) * USD_TO_KES_RATE);
}

// Dollars on top, KSh below it
function formatPriceDual(kesAmount) {
  const kesNum = Math.round(Number(kesAmount) || 0);
  const usdNum = kesToUsd(kesNum).toFixed(2);
  return {
    primary: `$${usdNum}`,
    secondary: `Ksh ${kesNum.toLocaleString()}`,
    combined: `$${usdNum} • Ksh ${kesNum.toLocaleString()}`,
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

  const feeFormatted = formatPriceDual(AD_FEE_KES);
  if (adFeeHeading) {
    adFeeHeading.textContent = `${feeFormatted.primary} • ${feeFormatted.secondary}`;
  }
  if (sendAdPushBtn) {
    sendAdPushBtn.textContent = `Send Ad Fee Push (${feeFormatted.primary} / ${feeFormatted.secondary})`;
  }

  if (planDropdown) {
    const currentVal = planDropdown.value || "bronze";
    planDropdown.innerHTML = Object.values(PLAN_DETAILS)
      .map((p) => {
        const f = formatPriceDual(p.amountKes);
        return `<option value="${p.key}">${p.title} (${p.duration}) — ${f.combined}</option>`;
      })
      .join("");
    planDropdown.value = PLAN_DETAILS[currentVal] ? currentVal : "bronze";
  }

  if (rateFooterText) {
    rateFooterText.textContent = `MWANDA COMMUNITY • Conversion rate: $1 USD = Ksh ${USD_TO_KES_RATE} • Ad Fee: Ksh ${AD_FEE_KES}.`;
  }

  if (drawer && !drawer.classList.contains("hidden")) {
    syncCheckoutUI();
  }
  renderVault();
}

if (currencySelect) {
  currencySelect.addEventListener("change", () => {
    currentCurrency = currencySelect.value === "KES" ? "KES" : "USD";
    refreshCurrencyDisplays();
  });
}

function syncRoleAppearance() {
  if (roleToggleBtn) {
    roleToggleBtn.textContent = isAdminMode ? "Mode: Admin" : "Mode: User";
    roleToggleBtn.classList.toggle("is-admin", isAdminMode);
  }
  if (adminVaultPanel) {
    adminVaultPanel.classList.toggle("hidden", !isAdminMode);
    if (isAdminMode) {
      adminVaultPanel.style.display = "block";
    } else {
      adminVaultPanel.style.removeProperty("display");
    }
  }
  if (vaultRoleBadge) {
    vaultRoleBadge.textContent = isAdminMode
      ? "Admin Mode — Single-Use Codes & Local Video Upload"
      : "Strict Rule: Single-Use Bot Access Code Required";
  }
  if (vaultTitle) {
    vaultTitle.textContent = isAdminMode
      ? "Vault Publisher Studio"
      : "Locked Content Vault";
  }
  if (vaultSubtitle) {
    vaultSubtitle.textContent = isAdminMode
      ? "Choose a video from your PC or enter a video URL, and generate unique single-use codes per user."
      : "Strict Rule: Every item stays locked until you paste a unique, unused access code below the video. Once verified, that code cannot be used again.";
  }
  if (isAdminMode) {
    refreshDraftCodesPreview();
  }
  renderVault();
}

if (roleToggleBtn) {
  roleToggleBtn.addEventListener("click", () => {
    if (!isAdminMode) {
      const enteredPin = window.prompt("Enter Admin PIN:");
      if (enteredPin === null) return;
      if (enteredPin.trim() !== ADMIN_PIN) {
        window.alert("Incorrect Admin PIN.");
        return;
      }
      isAdminMode = true;
      setActivePage("vault");
      syncRoleAppearance();
    } else {
      isAdminMode = false;
      syncRoleAppearance();
    }
  });
}

function normalizeKenyaPhone(raw) {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  const match = cleaned.match(/^(?:\+?254|0)([17]\d{8})$/);
  return match ? `254${match[1]}` : null;
}

function sanitizePayloadSegment(raw) {
  return raw.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24);
}

function syncAdPaymentMethodUI() {
  if (!adPayMethod || !adPayDetailLabel || !adPayDetailInput) return;
  const opt = PAYMENT_OPTIONS[adPayMethod.value] || PAYMENT_OPTIONS.mpesa;
  adPayDetailLabel.textContent = opt.requiresPhone
    ? `${opt.label} Phone Number for STK Push`
    : opt.fieldLabel;
  adPayDetailInput.placeholder = opt.placeholder;
}

if (adPayMethod) {
  adPayMethod.addEventListener("change", syncAdPaymentMethodUI);
  syncAdPaymentMethodUI();
}

function validateAdPaymentDetail() {
  const opt = PAYMENT_OPTIONS[adPayMethod.value] || PAYMENT_OPTIONS.mpesa;
  const raw = (adPayDetailInput.value || "").trim();
  if (opt.requiresPhone) {
    const norm = normalizeKenyaPhone(raw);
    if (!norm) {
      adFormError.textContent = `Enter a valid ${opt.label} phone number (07XXXXXXXX, 01XXXXXXXX, or 2547XXXXXXXX) for the Ksh ${AD_FEE_KES} STK push.`;
      adFormError.classList.remove("hidden");
      adPayDetailInput.focus();
      return null;
    }
    adFormError.classList.add("hidden");
    return {
      methodKey: opt.key,
      summary: `${opt.label} (+${norm})`,
      payload: `adfee_${AD_FEE_KES}_${opt.key}_${norm}`,
    };
  }
  const cleanDetail = sanitizePayloadSegment(raw);
  adFormError.classList.add("hidden");
  return {
    methodKey: opt.key,
    summary: cleanDetail ? `${opt.label} (${cleanDetail})` : opt.label,
    payload: cleanDetail
      ? `adfee_${AD_FEE_KES}_${opt.key}_${cleanDetail}`
      : `adfee_${AD_FEE_KES}_${opt.key}`,
  };
}

if (sendAdPushBtn) {
  sendAdPushBtn.addEventListener("click", () => {
    clearTimeout(adPushTimer);
    const payInfo = validateAdPaymentDetail();
    if (!payInfo) return;

    const feeFormatted = formatPriceDual(AD_FEE_KES);
    const botUrl = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payInfo.payload)}`;

    sendAdPushBtn.disabled = true;
    sendAdPushBtn.textContent = "Sending push...";
    adPushBotLink.href = botUrl;
    adPushBotLink.classList.add("hidden");
    adPushStatusTitle.textContent = "Ad fee push sent...";
    adPushStatusDesc.textContent = `Initiating ${feeFormatted.combined} ad fee via ${payInfo.summary}.`;
    adPushFeedbackBox.classList.remove("hidden");

    adPushTimer = setTimeout(() => {
      sendAdPushBtn.disabled = false;
      sendAdPushBtn.textContent = `Send Ad Fee Push (${feeFormatted.primary} / ${feeFormatted.secondary})`;
      adPushStatusTitle.textContent = "Complete in Telegram DM";
      adPushStatusDesc.textContent = `Approve the ${feeFormatted.combined} ad fee prompt on ${payInfo.summary} or open @${BOT_USERNAME} below.`;
      adPushBotLink.classList.remove("hidden");
    }, 2200);
  });
}

if (adComposerForm) {
  adComposerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const payInfo = validateAdPaymentDetail();
    if (!payInfo) return;

    const headline = (adHeadlineInput.value || "").trim();
    const details = (adDetailsInput.value || "").trim();
    const contact = (adContactInput.value || "").trim();

    if (!details) {
      adFormError.textContent =
        "Please enter what you want to advertise before generating the template.";
      adFormError.classList.remove("hidden");
      adDetailsInput.focus();
      return;
    }

    adFormError.classList.add("hidden");

    const feeFormatted = formatPriceDual(AD_FEE_KES);
    const lines = [
      "📢 MWANDA COMMUNITY — MEMBER ADVERTISEMENT",
      "━━━━━━━━━━━━━━━━━━━━",
    ];
    if (headline) lines.push(`📌 ${headline}`);
    lines.push(details);
    if (contact) lines.push(`📞 Contact: ${contact}`);
    lines.push(`💳 Ad Fee: ${feeFormatted.combined} • ${payInfo.summary}`);
    lines.push("━━━━━━━━━━━━━━━━━━━━");
    lines.push("Shared via MWANDA COMMUNITY Ad Desk");

    const formattedTemplate = lines.join("\n");
    const compactOffer = [headline, details, contact]
      .filter(Boolean)
      .join(" | ");
    const botCommand = `/advertise ${compactOffer}`;

    adTemplateOutput.textContent = formattedTemplate;
    adBotCommandOutput.textContent = botCommand;
    adBotOpenLink.textContent = `Open @Bells12_bot (${payInfo.summary})`;
    adBotOpenLink.href = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payInfo.payload)}`;
    adTemplatePreviewBox.classList.remove("hidden");
  });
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
  } else if (method.requiresReference && !rawDetail) {
    formError.textContent = `Please enter your ${method.fieldLabel.toLowerCase()} after initiating your ${method.label.toLowerCase()}.`;
    formError.classList.remove("hidden");
    if (detailInput) detailInput.focus();
    return null;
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

  selectedPlanHeading.textContent = `${plan.title} (${plan.duration}) — ${price.combined} • ${method.label}`;
  detailLabel.textContent = method.fieldLabel;
  detailInput.placeholder = method.placeholder;
  detailInput.type = method.requiresPhone ? "tel" : "text";
  detailInput.autocomplete = method.requiresPhone ? "tel" : "off";

  if (
    paymentInstructionsBox &&
    paymentInstructionsTitle &&
    paymentInstructionsText
  ) {
    paymentInstructionsTitle.textContent = `${method.instructionsTitle} — ${price.combined}`;
    paymentInstructionsText.textContent = method.instructions;
    paymentInstructionsBox.classList.remove("hidden");
  }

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
    pushStatusText.textContent = `Preparing ${plan.title} (${price.combined}) via ${summaryDetail}.`;
    pushStatusBox.classList.remove("hidden");

    pushTimer = setTimeout(() => {
      sendPushBtn.disabled = false;
      sendPushBtn.textContent = "Send & Wait for Push";
      pushStatusTitle.textContent = "Continue in Telegram to complete";
      pushStatusText.textContent = `Complete payment in @${BOT_USERNAME} with ${summaryDetail}.`;
      pushTelegramLink.classList.remove("hidden");
    }, 2500);
  });
}

if (checkoutForm) {
  checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const built = buildCheckoutPayload();
    if (!built) return;
    const { plan, summaryDetail, deepLink } = built;
    const price = formatPriceDual(plan.amountKes);

    hideResultBoxes();
    telegramDeepLink.href = deepLink;
    promptSummary.textContent = `${plan.title} (${price.combined}) • ${summaryDetail}. Tap below to open the bot and continue.`;
    botPromptBox.classList.remove("hidden");
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

function renderVault() {
  if (!vaultGrid) return;
  if (!vaultItems.length) {
    vaultGrid.innerHTML = `<p class="subtitle">Vault is currently empty. Check back soon for new locked drops.</p>`;
    return;
  }

  vaultGrid.innerHTML = vaultItems
    .map((item) => {
      const price = formatPriceDual(item.priceKes);
      const activeSession = unlockedSessions.get(item.id);
      const isUnlocked = Boolean(activeSession);
      const stageClass = isUnlocked ? "" : "is-blurred";
      const lockLabel = isUnlocked
        ? `✅ Single-Use Code (${activeSession.code}) Consumed`
        : "🔒 Strict Lock — Single-Use Code Required";

      const videoSource = isUnlocked
        ? item.videoDataUrl || item.videoUrl || ""
        : "";

      let mediaContentHtml;
      if (isUnlocked && videoSource) {
        mediaContentHtml = `
          <div class="protected-video-wrap" oncontextmenu="return false;">
            <video
              src="${escapeHtml(videoSource)}"
              controls
              playsinline
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
            ></video>
            <div class="video-watermark">MWANDA • ${escapeHtml(activeSession.code)}</div>
          </div>
        `;
      } else if (item.mediaUrl) {
        mediaContentHtml = `<img src="${escapeHtml(item.mediaUrl)}" alt="${escapeHtml(item.title)}" draggable="false" />`;
      } else {
        mediaContentHtml = `<div class="vault-placeholder-art">${escapeHtml(item.format)} • ${escapeHtml(item.title)}</div>`;
      }

      const remainingCodesCount = (item.userCodes || []).filter(
        (c) => !c.used && !usedAccessCodes.has(String(c.code).toUpperCase())
      ).length;

      const codeBoxHtml = !isUnlocked
        ? `
          <div class="vault-code-box">
            <label class="code-label" for="code-input-${escapeHtml(item.id)}">
              Paste Unique Single-Use Code Below Video (${remainingCodesCount} unused left)
            </label>
            <div class="code-input-row">
              <input
                id="code-input-${escapeHtml(item.id)}"
                type="text"
                class="field-input code-field"
                placeholder="e.g. MW-8492-X7KP"
                autocomplete="off"
              />
              <button
                type="button"
                class="btn btn-primary verify-code-btn"
                data-verify-id="${escapeHtml(item.id)}"
              >
                Verify &amp; Unlock
              </button>
            </div>
            <p class="code-feedback hidden" id="code-msg-${escapeHtml(item.id)}"></p>
          </div>
        `
        : `<p class="verified-note">Code <strong>${escapeHtml(activeSession.code)}</strong> verified and permanently burned so it cannot be reused.</p>`;

      const adminCodeList = isAdminMode
        ? `<div class="vault-code-box">
             <span class="code-label">Generated Per-User Codes:</span>
             <p class="prompt-summary">${
               (item.userCodes || [])
                 .map((entry) => {
                   const burned =
                     entry.used ||
                     usedAccessCodes.has(String(entry.code).toUpperCase());
                   return `${entry.code} [${burned ? "USED" : "UNUSED"}]`;
                 })
                 .join(" • ") || "None"
             }</p>
             <div class="admin-card-actions">
               <button type="button" class="btn-secondary-sm" data-add-code-id="${escapeHtml(item.id)}">
                 + Generate 1 More Code
               </button>
               <button type="button" class="btn-delete-sm" data-delete-id="${escapeHtml(item.id)}">
                 Delete Item
               </button>
             </div>
           </div>`
        : "";

      return `
        <article class="vault-card" id="vault-card-${escapeHtml(item.id)}">
          <div class="vault-media-stage ${stageClass}">
            <div class="vault-media-content">${mediaContentHtml}</div>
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
            ${codeBoxHtml}
            ${adminCodeList}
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

  vaultGrid.querySelectorAll(".verify-code-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const itemId = btn.dataset.verifyId;
      const inputEl = document.getElementById(`code-input-${itemId}`);
      const msgEl = document.getElementById(`code-msg-${itemId}`);
      const item = vaultItems.find((i) => i.id === itemId);
      if (!item || !inputEl) return;

      const enteredCode = inputEl.value.trim().toUpperCase();
      if (!enteredCode) {
        if (msgEl) {
          msgEl.textContent = "Enter your unique access code to unlock.";
          msgEl.classList.remove("hidden");
        }
        return;
      }

      if (usedAccessCodes.has(enteredCode)) {
        if (msgEl) {
          msgEl.textContent =
            "This code has already been used and cannot be used twice.";
          msgEl.classList.remove("hidden");
        }
        return;
      }

      const pool = Array.isArray(item.userCodes) ? item.userCodes : [];
      const matchEntry = pool.find(
        (entry) => String(entry.code || "").toUpperCase() === enteredCode
      );

      if (!matchEntry || matchEntry.used) {
        if (msgEl) {
          msgEl.textContent =
            "Invalid or already-consumed code for this content.";
          msgEl.classList.remove("hidden");
        }
        return;
      }

      matchEntry.used = true;
      matchEntry.usedAt = new Date().toISOString();
      usedAccessCodes.add(enteredCode);
      saveUsedAccessCodes();
      saveVaultItems();

      unlockedSessions.set(itemId, {
        code: enteredCode,
        videoSrc: item.videoDataUrl || item.videoUrl || "",
      });
      renderVault();
    });
  });

  vaultGrid.querySelectorAll("[data-add-code-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const itemId = btn.dataset.addCodeId;
      const item = vaultItems.find((i) => i.id === itemId);
      if (!item) return;
      const [newCode] = generateUniqueCodesBatch(1);
      item.userCodes = item.userCodes || [];
      item.userCodes.push({ code: newCode, used: false });
      saveVaultItems();
      renderVault();
    });
  });

  vaultGrid.querySelectorAll(".btn-delete-sm").forEach((btn) => {
    btn.addEventListener("click", () => {
      vaultItems = vaultItems.filter((i) => i.id !== btn.dataset.deleteId);
      unlockedSessions.delete(btn.dataset.deleteId);
      saveVaultItems();
      renderVault();
    });
  });
}

if (adminVaultForm) {
  adminVaultForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = vaultTitleInput.value.trim();
    const format = vaultTypeSelect.value;
    const rawPrice = Number(vaultPriceInput.value);
    const inputCurr = vaultPriceCurrency.value;
    const preview = vaultPreviewInput.value.trim();
    const mediaUrl = vaultMediaUrlInput.value.trim();
    const videoUrl = vaultVideoUrlInput.value.trim();
    const chosenFile =
      vaultVideoFileInput && vaultVideoFileInput.files
        ? vaultVideoFileInput.files[0]
        : null;

    if (!title || !preview || Number.isNaN(rawPrice) || rawPrice <= 0) {
      vaultFormError.textContent =
        "Enter a title, a short preview, and a valid price greater than 0.";
      vaultFormError.classList.remove("hidden");
      return;
    }

    let videoDataUrl = "";
    if (chosenFile) {
      try {
        videoDataUrl = await readFileAsDataUrl(chosenFile);
      } catch {
        vaultFormError.textContent = "Could not read the selected video file.";
        vaultFormError.classList.remove("hidden");
        return;
      }
    }

    vaultFormError.classList.add("hidden");
    const priceKes =
      inputCurr === "USD" ? usdToKes(rawPrice) : Math.round(rawPrice);

    const previewCodes = (vaultGeneratedCodesPreview.value || "")
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

    const count = vaultUserCountInput
      ? Number(vaultUserCountInput.value) || 5
      : 5;
    const freshCodes =
      previewCodes.length >= count
        ? previewCodes.slice(0, count)
        : generateUniqueCodesBatch(count);

    const newItem = {
      id: `vault-${Date.now()}`,
      title,
      format,
      priceKes,
      preview,
      mediaUrl,
      videoUrl,
      videoDataUrl,
      videoFileName: chosenFile ? chosenFile.name : "",
      userCodes: freshCodes.map((code) => ({ code, used: false })),
    };

    vaultItems.unshift(newItem);
    saveVaultItems();
    renderVault();
    adminVaultForm.reset();
    if (vaultUserCountInput) vaultUserCountInput.value = "5";
    refreshDraftCodesPreview();
  });
}

if (clearVaultBtn) {
  clearVaultBtn.addEventListener("click", () => {
    vaultItems = [];
    unlockedSessions.clear();
    saveVaultItems();
    renderVault();
  });
}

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
    vaultPayDetailInput.placeholder =
      "Optional: reference or asset (USDT/BNB/POL)";
  }
}

if (vaultPayMethod) {
  vaultPayMethod.addEventListener("change", syncVaultPushMethodUI);
}

function openVaultPushModal(item) {
  activeVaultPushItem = item;
  clearTimeout(vaultPushTimer);
  const price = formatPriceDual(item.priceKes);

  modalItemTitle.textContent = item.title;
  modalPriceSummary.textContent = `Price: ${price.combined} • ${item.format}`;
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

if (closePushModalBtn) {
  closePushModalBtn.addEventListener("click", closeVaultPushModal);
}
if (vaultPushModal) {
  vaultPushModal.addEventListener("click", (e) => {
    if (e.target === vaultPushModal) closeVaultPushModal();
  });
}

if (vaultPushForm) {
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
    vaultPushStatusDesc.textContent = `Awaiting confirmation for "${activeVaultPushItem.title}" (${price.combined}) via ${summaryDetail}. After payment, the bot sends your single-use unlock code in Telegram DM.`;
    vaultPushFeedback.classList.remove("hidden");

    vaultPushTimer = setTimeout(() => {
      triggerVaultPushBtn.disabled = false;
      triggerVaultPushBtn.textContent = "Send Payment Push";
      vaultPushStatusTitle.textContent = "Continue in Telegram DM";
      vaultPushStatusDesc.textContent = `Complete payment in @${BOT_USERNAME} to receive your single-use unlock code in DM.`;
      vaultBotFallbackLink.classList.remove("hidden");
    }, 2500);
  });
}

refreshCurrencyDisplays();
syncRoleAppearance();
if (requestedPage && pageViews[requestedPage]) {
  setActivePage(requestedPage);
}