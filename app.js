const BOT_USERNAME = "Bells12_bot";

const PLAN_DETAILS = {
  bronze: {
    key: "bronze",
    title: "Bronze — 1 week",
    duration: "7 Days",
    amount: 199,
  },
  silver: {
    key: "silver",
    title: "Silver — 1 month",
    duration: "30 Days",
    amount: 499,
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

const params = new URLSearchParams(window.location.search);
const tgUserId = params.get("user_id");

const tgUserBadge = document.getElementById("tgUserBadge");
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
const planCards = document.querySelectorAll(".plan-card");
const selectButtons = document.querySelectorAll(".select-plan-btn");

if (tgUserId && /^\d+$/.test(tgUserId)) {
  tgUserBadge.textContent = `Telegram ID: ${tgUserId}`;
  tgUserBadge.classList.remove("hidden");
}

function normalizeKenyaPhone(raw) {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  const match = cleaned.match(/^(?:\+?254|0)([17]\d{8})$/);
  return match ? `254${match[1]}` : null;
}

function sanitizePayloadSegment(raw) {
  return raw.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24);
}

function syncCheckoutUI() {
  const plan = PLAN_DETAILS[planDropdown.value] || PLAN_DETAILS.bronze;
  const method =
    PAYMENT_OPTIONS[paymentMethodDropdown.value] || PAYMENT_OPTIONS.mpesa;

  selectedPlanHeading.textContent = `${plan.title} (${plan.duration}) — Ksh ${plan.amount} • ${method.label}`;
  detailLabel.textContent = method.fieldLabel;
  detailInput.placeholder = method.placeholder;

  planCards.forEach((card) => {
    card.classList.toggle("plan-card--selected", card.id === `card-${plan.key}`);
  });

  botPromptBox.classList.add("hidden");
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
  drawer.classList.add("hidden");
  planCards.forEach((card) => card.classList.remove("plan-card--selected"));
});

checkoutForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const plan = PLAN_DETAILS[planDropdown.value] || PLAN_DETAILS.bronze;
  const method =
    PAYMENT_OPTIONS[paymentMethodDropdown.value] || PAYMENT_OPTIONS.mpesa;
  const rawDetail = detailInput.value.trim();

  let detailSegment = "";
  let summaryDetail = method.label;

  if (method.requiresPhone) {
    const normalizedPhone = normalizeKenyaPhone(rawDetail);
    if (!normalizedPhone) {
      formError.textContent = `Enter a valid ${method.label} number (07XXXXXXXX, 01XXXXXXXX, or 2547XXXXXXXX).`;
      formError.classList.remove("hidden");
      detailInput.focus();
      return;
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

  // Telegram /start payload: plan_<plan>_<method>[_<detail>]
  const payload = `plan_${plan.key}_${method.key}${detailSegment}`;
  const deepLink = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payload)}`;

  telegramDeepLink.href = deepLink;
  promptSummary.textContent = `${plan.title} (Ksh ${plan.amount}) • ${summaryDetail}. Tap below to open the bot and continue.`;
  botPromptBox.classList.remove("hidden");
});