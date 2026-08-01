import "./style.css";
import { FORTUNES, CATEGORY_LABELS, TOTAL_COUNT, RARE_COUNT } from "./fortunes";
import type { Fortune, MachineState, PullResult } from "./types";
import {
  createLocalStore,
  freshState,
  localDay,
  pullsRemaining,
  applyDailyReset,
  STORAGE_KEY,
  PULLS_PER_DAY
} from "./state";
import { performPull } from "./selection";
import { playRattle, playRareTone, stopRareTone } from "./audio";

const store = createLocalStore(window.localStorage);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let state: MachineState;
let soundOn = false;
let animating = false;
let contextLineShownThisSession = false;

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
};

const leverBtn = $<HTMLButtonElement>("lever");
const machineWrap = document.querySelector<HTMLElement>(".machine-wrap")!;
const ticketArea = $("ticket-area");
const ticketEl = $("ticket");
const ticketLabel = $("ticket-label");
const ticketNo = $("ticket-no");
const ticketText = $("ticket-text");
const ticketCategory = $("ticket-category");
const pullAgainBtn = $<HTMLButtonElement>("pull-again");
const keepBtn = $<HTMLButtonElement>("keep");
const copyNote = $("copy-note");
const pullIndicator = $("pull-indicator");
const gearsHot = $("gears-hot");
const liveRegion = $("live-region");
const contextLine = $("context-line");
const soundToggle = $<HTMLButtonElement>("sound-toggle");
const collectionDialog = $<HTMLDialogElement>("collection");
const collectionGrid = $("collection-grid");
const collectionCounts = $("collection-counts");
const forgetDialog = $<HTMLDialogElement>("forget-confirm");
const plaqueBtn = $<HTMLButtonElement>("plaque");
const plaqueLine = $("plaque-line");

function hadStoredState(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function init(): void {
  const now = new Date();
  const returning = hadStoredState();
  state = store.load(now);
  if (returning) {
    state = {
      ...state,
      visitCount: state.visitCount + 1,
      lastVisitAt: now.toISOString()
    };
  }
  store.save(state);
  maybeShowContextLine(now);
  refreshControls(now);
}

/** At most one quiet, transparent local callback per day per session. */
function maybeShowContextLine(now: Date): void {
  if (contextLineShownThisSession) return;
  if (state.visitCount < 2) return;
  const today = localDay(now);
  if (state.lastContextLineDate === today) return;
  const seen = Object.keys(state.discovered).length;
  const lines = [
    "You have returned. The machine was not expecting you yet.",
    state.totalPulls > 0
      ? `This will be your ${ordinal(state.totalPulls + 1)} question. The machine is keeping count.`
      : "You have returned. The machine was not expecting you yet.",
    seen > 0 && seen < TOTAL_COUNT
      ? `You have seen ${seen} of the machine's faces. There are more.`
      : "The machine has kept your seat."
  ];
  const line = lines[state.visitCount % lines.length];
  contextLine.textContent = line;
  contextLine.hidden = false;
  contextLineShownThisSession = true;
  state = { ...state, lastContextLineDate: today };
  store.save(state);
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

function refreshControls(now: Date): void {
  const remaining = pullsRemaining(state, now);
  const done = state.pullsToday;
  leverBtn.disabled = animating || remaining === 0;
  pullAgainBtn.hidden = remaining === 0;
  pullIndicator.hidden = done === 0;
  pullIndicator.textContent = `${done} of ${PULLS_PER_DAY} pulls today`;
  gearsHot.hidden = remaining > 0;
}

function pull(): void {
  const now = new Date();
  state = applyDailyReset(state, now);
  if (animating || pullsRemaining(state, now) === 0) {
    refreshControls(now);
    return;
  }
  animating = true;
  copyNote.hidden = true;
  ticketArea.hidden = true;
  refreshControls(now);

  const { state: nextState, result } = performPull(state, Math.random, now);
  state = nextState;
  store.save(state);

  const isRare = result.fortune.rarity === "rare";
  const duration = reduceMotion.matches ? 150 : isRare ? 1500 : 1100;

  machineWrap.classList.add("pulling");
  if (isRare) document.body.classList.add("rare-moment");
  if (soundOn) {
    if (isRare) playRareTone();
    else playRattle();
  }

  window.setTimeout(() => {
    machineWrap.classList.remove("pulling");
    animating = false;
    revealTicket(result);
    refreshControls(new Date());
    if (isRare) {
      window.setTimeout(() => document.body.classList.remove("rare-moment"), 3400);
    }
  }, duration);
}

function ticketLabelFor(result: PullResult): string {
  if (result.kind === "rare") return "RARE TRANSMISSION";
  if (result.kind === "archive-reprint") return "ARCHIVE REPRINT";
  return "FORTUNE";
}

function revealTicket(result: PullResult): void {
  const f = result.fortune;
  ticketEl.classList.toggle("rare", f.rarity === "rare");
  ticketEl.classList.remove("printing");
  // restart the print animation
  void ticketEl.offsetWidth;
  if (!reduceMotion.matches) ticketEl.classList.add("printing");
  ticketLabel.textContent = ticketLabelFor(result);
  ticketNo.textContent = `NO. ${f.id.toUpperCase()}`;
  ticketText.textContent = f.text;
  ticketCategory.textContent = CATEGORY_LABELS[f.category];
  ticketArea.hidden = false;
  const spokenLabel =
    result.kind === "rare"
      ? "Rare transmission"
      : result.kind === "archive-reprint"
        ? "Archive reprint"
        : "Your fortune";
  liveRegion.textContent = `${spokenLabel}: ${f.text}`;
}

async function keepFortune(): Promise<void> {
  const text = ticketText.textContent ?? "";
  if (!text) return;
  const full = `${ticketLabel.textContent} — ${text} (The Eng Taing Fortune Machine)`;
  try {
    await navigator.clipboard.writeText(full);
    copyNote.textContent = "Copied. The ticket is yours.";
  } catch {
    copyNote.textContent = "Select and copy the text above.";
  }
  copyNote.hidden = false;
}

/* ---------- collection ---------- */

function renderCollection(): void {
  const discoveredCount = Object.keys(state.discovered).length;
  const rareDiscovered = FORTUNES.filter(
    (f) => f.rarity === "rare" && f.id in state.discovered
  ).length;
  collectionCounts.textContent =
    `Fortunes discovered: ${discoveredCount} / ${TOTAL_COUNT} · ` +
    `Secrets uncovered: ${rareDiscovered} / ${RARE_COUNT}`;

  collectionGrid.textContent = "";
  for (const f of FORTUNES) {
    collectionGrid.appendChild(renderSlot(f));
  }
}

function renderSlot(f: Fortune): HTMLLIElement {
  const li = document.createElement("li");
  const discoveredAt = state.discovered[f.id];
  const isRare = f.rarity === "rare";
  li.className = [
    "slot",
    discoveredAt ? "discovered-slot" : "undiscovered",
    isRare ? "rare-slot" : ""
  ].join(" ");

  const cat = document.createElement("p");
  cat.className = "slot-cat";
  cat.textContent = `${CATEGORY_LABELS[f.category]} · ${f.id.toUpperCase()}`;
  li.appendChild(cat);

  if (isRare && discoveredAt) {
    const seal = document.createElement("span");
    seal.className = "rare-seal";
    seal.textContent = "◉ RARE";
    li.appendChild(seal);
  }

  const body = document.createElement("p");
  body.className = "slot-text-body";
  if (discoveredAt) {
    body.textContent = f.text;
  } else {
    body.textContent = isRare ? "An undiscovered transmission." : "Not yet dispensed.";
  }
  li.appendChild(body);

  if (discoveredAt) {
    const date = document.createElement("p");
    date.className = "slot-date";
    const d = new Date(discoveredAt);
    date.textContent = Number.isNaN(d.getTime())
      ? "Discovered"
      : `Discovered ${d.toLocaleDateString()}`;
    li.appendChild(date);
  }
  return li;
}

function openCollection(): void {
  renderCollection();
  collectionDialog.showModal();
}

function forgetEverything(): void {
  stopRareTone();
  store.clear();
  state = freshState(new Date());
  store.save(state);
  contextLineShownThisSession = true; // no callbacks right after a reset
  contextLine.hidden = true;
  ticketArea.hidden = true;
  plaqueLine.hidden = true;
  copyNote.hidden = true;
  forgetDialog.close();
  collectionDialog.close();
  liveRegion.textContent = "The machine has forgotten this browser. The collection is empty.";
  refreshControls(new Date());
}

/* ---------- small secret ---------- */

function revealPlaque(): void {
  plaqueLine.textContent =
    "The plaque reads: LAST SERVICED — the date has been polished away. Beneath it, smaller: STILL RUNNING.";
  plaqueLine.hidden = false;
  if (!state.unlockedSecrets.includes("easter-egg-01")) {
    state = { ...state, unlockedSecrets: [...state.unlockedSecrets, "easter-egg-01"] };
    store.save(state);
  }
}

/* ---------- wiring ---------- */

leverBtn.addEventListener("click", pull);
pullAgainBtn.addEventListener("click", pull);
keepBtn.addEventListener("click", () => void keepFortune());
$("open-collection").addEventListener("click", openCollection);
$("open-collection-2").addEventListener("click", openCollection);
$("close-collection").addEventListener("click", () => collectionDialog.close());
$("forget").addEventListener("click", () => forgetDialog.showModal());
$("forget-cancel").addEventListener("click", () => forgetDialog.close());
$("forget-do").addEventListener("click", forgetEverything);
plaqueBtn.addEventListener("click", revealPlaque);

soundToggle.addEventListener("click", () => {
  soundOn = !soundOn;
  if (!soundOn) stopRareTone();
  soundToggle.setAttribute("aria-pressed", String(soundOn));
  soundToggle.textContent = soundOn ? "Sound: on" : "Sound: off";
});

// A new local day can begin while the page sits open.
window.setInterval(() => {
  const now = new Date();
  const before = state.pullsToday;
  const after = applyDailyReset(state, now);
  if (after !== state) {
    state = after;
    store.save(state);
    if (before !== state.pullsToday) refreshControls(now);
  }
}, 30_000);

init();
