const offersGrid = document.querySelector("#offers-grid");
const offersGridStatus = document.querySelector("#offers-grid-status");
const accountStatus = document.querySelector("#offers-account-status");
const unlockedCount = document.querySelector("#offers-unlocked-count");
const progressBar = document.querySelector("#offers-progress-bar");
const progressFill = document.querySelector("#offers-progress-fill");
const progressNext = document.querySelector("#offers-progress-next");
const filterUnlockedCount = document.querySelector("#offers-filter-unlocked");
const filterLockedCount = document.querySelector("#offers-filter-locked");
const searchInput = document.querySelector("#offers-search");

if (
  !(offersGrid instanceof HTMLElement) ||
  !(offersGridStatus instanceof HTMLElement) ||
  !(accountStatus instanceof HTMLElement) ||
  !(unlockedCount instanceof HTMLElement) ||
  !(progressBar instanceof HTMLElement) ||
  !(progressFill instanceof HTMLElement) ||
  !(progressNext instanceof HTMLElement) ||
  !(filterUnlockedCount instanceof HTMLElement) ||
  !(filterLockedCount instanceof HTMLElement) ||
  !(searchInput instanceof HTMLInputElement)
) {
  throw new Error("The Offer Club page is missing a required element.");
}

const rewardTypes = [
  { title: "A little something extra", detail: "Add a complimentary chai to your next campus break.", icon: "☕", color: "peach" },
  { title: "Snack-time sidekick", detail: "A crispy side to make your favourite meal even better.", icon: "🍟", color: "lemon" },
  { title: "Sweet break treat", detail: "A bite-sized dessert for a well-earned study break.", icon: "🍰", color: "pink" },
  { title: "Cool down reward", detail: "A refreshing drink for your next campus stroll.", icon: "🥤", color: "blue" },
  { title: "More bite for your buck", detail: "A little saving on a meal you already love.", icon: "🧡", color: "lilac" },
  { title: "Campus classic", detail: "A student-favourite add-on, picked just for you.", icon: "🍕", color: "mint" },
  { title: "Coffee break bonus", detail: "A cosy coffee treat to power your next lecture.", icon: "🧋", color: "peach" },
  { title: "Share-the-love snack", detail: "A shareable snack for you and your favourite people.", icon: "🥪", color: "lemon" },
  { title: "Golden hour munchies", detail: "An evening snack to make the long day a little brighter.", icon: "🌯", color: "pink" },
  { title: "Your next-meal surprise", detail: "A surprise reward from your campus food favourites.", icon: "🎉", color: "blue" }
];
const collectionNames = [
  "First-bite bonus", "Break-time buddy", "Snack attack", "Study fuel",
  "Midweek pick-me-up", "Campus comfort", "Little lunch luxury",
  "Afternoon delight", "Golden crunch", "The big happy bite"
];
const offers = Array.from({ length: 100 }, (_, index) => {
  const reward = rewardTypes[index % rewardTypes.length];
  const collection = Math.floor(index / rewardTypes.length) + 1;
  return {
    number: index + 1,
    title: `Round ${collection} · ${collectionNames[index % collectionNames.length]}`,
    detail: reward.detail,
    icon: reward.icon,
    color: reward.color,
    collection,
    code: `BITE${String(index + 1).padStart(3, "0")}`
  };
});

let unlockedOffers = 0;
let activeFilter = "all";
const revealedOffers = new Set();
const revealedOffersStorageKey = "kite-bite-revealed-offers";
let revealStorageUnavailable = false;

try {
  const savedRevealedOffers = localStorage.getItem(revealedOffersStorageKey);
  if (savedRevealedOffers) {
    const parsedOffers = JSON.parse(savedRevealedOffers);
    if (!Array.isArray(parsedOffers)) {
      throw new Error("Saved revealed offers were invalid.");
    }
    parsedOffers.forEach((offerNumber) => {
      if (Number.isInteger(offerNumber) && offerNumber >= 1 && offerNumber <= offers.length) {
        revealedOffers.add(offerNumber);
      }
    });
  }
} catch {
  revealStorageUnavailable = true;
}

function showRevealStorageWarning() {
  const warning = "Scratch-card reveals could not be saved or restored in this browser.";
  if (!accountStatus.textContent.includes(warning)) {
    accountStatus.append(document.createTextNode(`${accountStatus.textContent ? " " : ""}${warning}`));
  }
}

function saveRevealedOffers() {
  try {
    localStorage.setItem(revealedOffersStorageKey, JSON.stringify([...revealedOffers]));
  } catch {
    revealStorageUnavailable = true;
    showRevealStorageWarning();
  }
}

function createOfferCard(offer) {
  const isUnlocked = offer.number <= unlockedOffers;
  const isRevealed = revealedOffers.has(offer.number);
  const card = document.createElement("article");
  card.className = `offer-tile offer-tile-${offer.color}${isUnlocked ? " is-unlocked" : " is-locked"}${isRevealed ? " is-revealed" : ""}`;
  card.dataset.offerNumber = String(offer.number);
  card.dataset.searchText = `${offer.title} ${offer.detail}`.toLowerCase();
  card.setAttribute("aria-label", `Offer ${offer.number}: ${isUnlocked ? (isRevealed ? offer.title : "scratch to reveal") : "Locked offer"}`);

  const top = document.createElement("div");
  top.className = "offer-tile-top";
  const number = document.createElement("span");
  number.className = "offer-tile-number";
  number.textContent = `#${String(offer.number).padStart(2, "0")}`;
  const state = document.createElement("span");
  state.className = "offer-tile-state";
  state.textContent = isUnlocked ? (isRevealed ? "REVEALED" : "SCRATCH ME") : "LOCKED";
  top.append(number, state);

  const icon = document.createElement("span");
  icon.className = "offer-tile-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = isUnlocked ? offer.icon : "🔒";

  const title = document.createElement("h3");
  title.textContent = isUnlocked ? offer.title : "A surprise awaits";
  const description = document.createElement("p");
  description.textContent = isUnlocked ? offer.detail : "Place an order to reveal this reward.";
  const button = document.createElement("button");
  button.className = "offer-tile-button";
  button.type = "button";
  button.disabled = !isUnlocked;
  button.textContent = isUnlocked ? `BITE${String(offer.number).padStart(3, "0")} · Copy` : `Unlock at #${String(offer.number).padStart(2, "0")}`;
  button.setAttribute("aria-label", isUnlocked ? `Copy demo code BITE${String(offer.number).padStart(3, "0")}` : `Unlock offer ${offer.number} by placing an order`);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      button.textContent = "Copied!";
      window.setTimeout(() => {
        button.textContent = `${offer.code} · Copy`;
      }, 1400);
    } catch {
      button.textContent = offer.code;
      offersGridStatus.textContent = "Clipboard access is unavailable. Select the code shown on the offer card.";
    }
  });

  if (isUnlocked) {
    const scratchArea = document.createElement("div");
    scratchArea.className = "offer-scratch-area";

    const content = document.createElement("div");
    content.className = "offer-scratch-content";
    if (!isRevealed) content.setAttribute("aria-hidden", "true");
    content.append(icon, title, description, button);
    scratchArea.append(content);

    if (!isRevealed) {
      const canvas = document.createElement("canvas");
      canvas.className = "offer-scratch-surface";
      canvas.dataset.offerNumber = String(offer.number);
      canvas.setAttribute("aria-hidden", "true");
      scratchArea.append(canvas);
    }

    const revealButton = document.createElement("button");
    revealButton.className = "offer-reveal-button";
    revealButton.type = "button";
    revealButton.textContent = "Reveal without scratching";
    revealButton.setAttribute("aria-label", `Reveal offer ${offer.number} without scratching`);
    revealButton.hidden = isRevealed;
    revealButton.addEventListener("click", () => revealOffer(card, offer.number));

    card.append(top, scratchArea, revealButton);
  } else {
    card.append(top, icon, title, description, button);
  }

  return card;
}

function revealOffer(card, offerNumber) {
  revealedOffers.add(offerNumber);
  saveRevealedOffers();
  card.classList.add("is-revealed");
  card.setAttribute("aria-label", `Offer ${offerNumber}: ${offers[offerNumber - 1].title}`);
  const content = card.querySelector(".offer-scratch-content");
  const canvas = card.querySelector(".offer-scratch-surface");
  const revealButton = card.querySelector(".offer-reveal-button");
  const state = card.querySelector(".offer-tile-state");
  const shouldMoveFocus = document.activeElement === revealButton;

  if (content instanceof HTMLElement) content.removeAttribute("aria-hidden");
  if (canvas instanceof HTMLCanvasElement) canvas.remove();
  if (revealButton instanceof HTMLButtonElement) revealButton.hidden = true;
  if (state instanceof HTMLElement) state.textContent = "REVEALED";
  if (shouldMoveFocus) {
    const copyButton = card.querySelector(".offer-tile-button");
    if (copyButton instanceof HTMLButtonElement) copyButton.focus();
  }
}

function setupScratchSurface(canvas) {
  const card = canvas.closest(".offer-tile");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!(card instanceof HTMLElement)) return;
  if (!context) {
    canvas.classList.add("is-unavailable");
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  const width = Math.round(bounds.width * scale);
  const height = Math.round(bounds.height * scale);
  if (width === 0 || height === 0) return;

  canvas.width = width;
  canvas.height = height;
  context.scale(scale, scale);
  const gradient = context.createLinearGradient(0, 0, bounds.width, bounds.height);
  gradient.addColorStop(0, "#ffd447");
  gradient.addColorStop(0.48, "#ff8738");
  gradient.addColorStop(1, "#e3427c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, bounds.width, bounds.height);

  context.strokeStyle = "rgba(255, 255, 255, 0.34)";
  context.lineWidth = 1;
  for (let x = -bounds.height; x < bounds.width; x += 14) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + bounds.height, bounds.height);
    context.stroke();
  }

  context.fillStyle = "#fff";
  context.shadowColor = "rgba(91, 24, 71, 0.5)";
  context.shadowBlur = 4;
  context.shadowOffsetY = 1;
  context.font = "700 12px Space Grotesk, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("SCRATCH TO REVEAL", bounds.width / 2, bounds.height / 2);
  context.shadowColor = "transparent";
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;

  let isScratching = false;
  let previousPoint = null;
  const scratch = (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    context.globalCompositeOperation = "destination-out";
    context.lineWidth = 46;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    if (previousPoint) {
      context.moveTo(previousPoint.x, previousPoint.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    context.arc(point.x, point.y, 23, 0, Math.PI * 2);
    context.fill();
    previousPoint = point;
  };
  const checkScratchProgress = () => {
    const pixels = context.getImageData(0, 0, width, height).data;
    const sampleStep = 8 * 4;
    let sampledPixels = 0;
    let clearedPixels = 0;
    for (let index = 3; index < pixels.length; index += sampleStep) {
      sampledPixels += 1;
      if (pixels[index] === 0) clearedPixels += 1;
    }
    if (clearedPixels / sampledPixels >= 0.4) {
      revealOffer(card, Number(canvas.dataset.offerNumber));
    }
  };

  canvas.addEventListener("pointerdown", (event) => {
    isScratching = true;
    previousPoint = null;
    canvas.setPointerCapture(event.pointerId);
    scratch(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (isScratching) scratch(event);
  });
  canvas.addEventListener("pointerup", () => {
    if (!isScratching) return;
    isScratching = false;
    previousPoint = null;
    checkScratchProgress();
  });
  canvas.addEventListener("pointercancel", () => {
    isScratching = false;
    previousPoint = null;
  });
}

function renderOffers() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const visibleOffers = offers.filter((offer) => {
    const isUnlocked = offer.number <= unlockedOffers;
    const matchesFilter = activeFilter === "all" ||
      (activeFilter === "unlocked" && isUnlocked) ||
      (activeFilter === "locked" && !isUnlocked);
    const matchesSearch = `${offer.title} ${offer.detail} ${offer.code}`.toLowerCase().includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  offersGrid.replaceChildren(...visibleOffers.map(createOfferCard));
  offersGrid.querySelectorAll(".offer-scratch-surface").forEach((canvas) => {
    if (canvas instanceof HTMLCanvasElement) setupScratchSurface(canvas);
  });
  offersGridStatus.textContent = visibleOffers.length === 0
    ? "No rewards match your search. Try another word."
    : `${visibleOffers.length} ${visibleOffers.length === 1 ? "offer" : "offers"} to explore`;
}

function setProgress(orderCount) {
  unlockedOffers = Math.min(orderCount, offers.length);
  unlockedCount.textContent = String(unlockedOffers);
  filterUnlockedCount.textContent = String(unlockedOffers);
  filterLockedCount.textContent = String(offers.length - unlockedOffers);
  progressBar.setAttribute("aria-valuenow", String(unlockedOffers));
  progressFill.style.width = `${unlockedOffers}%`;
  progressNext.textContent = unlockedOffers === offers.length
    ? "You found them all. Thanks for being a KITE Bite regular!"
    : `${unlockedOffers === 0 ? "Place your first order" : "Place one more order"} to unlock offer #${String(unlockedOffers + 1).padStart(2, "0")}.`;
  renderOffers();
}

document.querySelectorAll(".offers-filter").forEach((button) => {
  button.addEventListener("click", () => {
    if (!(button instanceof HTMLButtonElement)) return;
    activeFilter = button.dataset.filter || "all";
    document.querySelectorAll(".offers-filter").forEach((filterButton) => {
      if (!(filterButton instanceof HTMLButtonElement)) return;
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderOffers();
  });
});

searchInput.addEventListener("input", renderOffers);

async function loadOfferProgress() {
  try {
    const response = await fetch("/api/offers/progress", { credentials: "same-origin" });
    if (response.status === 401) {
      const loginLink = document.createElement("a");
      loginLink.href = "login.html?next=offers.html";
      loginLink.textContent = "Log in";
      const signupLink = document.createElement("a");
      signupLink.href = "signup.html?next=offers.html";
      signupLink.textContent = "create an account";
      accountStatus.replaceChildren(
        document.createTextNode("Sign in to see your progress. "),
        loginLink,
        document.createTextNode(" or "),
        signupLink,
        document.createTextNode(".")
      );
      if (revealStorageUnavailable) showRevealStorageWarning();
      setProgress(0);
      return;
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Could not load your offer progress.");
    }
    if (!Number.isInteger(result.completedOrders) || result.completedOrders < 0) {
      throw new Error("Your offer progress response was incomplete.");
    }

    accountStatus.textContent = "";
    if (revealStorageUnavailable) showRevealStorageWarning();
    setProgress(result.completedOrders);
  } catch (error) {
    accountStatus.textContent = error instanceof TypeError
      ? "Could not connect to KITE Bite. Your reward progress could not be synced."
      : error.message;
    if (revealStorageUnavailable) showRevealStorageWarning();
    setProgress(0);
  }
}

setProgress(0);
loadOfferProgress();
