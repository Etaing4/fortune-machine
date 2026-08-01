// @vitest-environment happy-dom
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STORAGE_KEY, PULLS_PER_DAY } from "../src/state";
import { TOTAL_COUNT } from "../src/fortunes";

// Boots the real page (index.html body + src/main.ts) in a headless DOM and
// exercises the full visitor flow: pull, daily limit, announcement,
// collection, and the forget/reset control.

const NOW = new Date("2026-08-01T12:00:00");

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

beforeAll(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);

  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  const body = html.split(/<body>|<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, "");
  document.body.innerHTML = body;

  // happy-dom's <dialog> lacks showModal/close in some versions.
  const proto = window.HTMLDialogElement?.prototype as
    | (HTMLDialogElement & { showModal?: () => void })
    | undefined;
  if (proto && typeof proto.showModal !== "function") {
    Object.assign(proto, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute("open");
      }
    });
  }

  window.localStorage.clear();
  await import("../src/main");
});

function pullOnce(): void {
  el<HTMLButtonElement>("lever").click();
  vi.advanceTimersByTime(1600);
}

describe("page boot", () => {
  it("presents the core controls and privacy line", () => {
    expect(el<HTMLButtonElement>("lever").getAttribute("aria-label")).toBe("Pull the lever");
    expect(el("open-collection").textContent).toContain("Archive");
    expect(el<HTMLButtonElement>("sound-toggle").getAttribute("aria-pressed")).toBe("false");
    expect(document.body.textContent).toContain("Progress is stored only in this browser.");
    expect(el("ticket-area").hidden).toBe(true);
    expect(el("pull-indicator").hidden).toBe(true);
  });
});

describe("pull flow", () => {
  it("disables the lever during the ritual, then prints and announces", () => {
    const lever = el<HTMLButtonElement>("lever");
    lever.click();
    expect(lever.disabled).toBe(true);
    vi.advanceTimersByTime(1600);
    expect(el("ticket-area").hidden).toBe(false);
    expect(el("ticket-text").textContent?.length).toBeGreaterThan(0);
    expect(el("live-region").textContent).toContain(el("ticket-text").textContent);
    expect(el("pull-indicator").hidden).toBe(false);
    expect(el("pull-indicator").textContent).toBe(`1 of ${PULLS_PER_DAY} pulls today`);
  });

  it("stops at three pulls and shows the gears-hot message", () => {
    pullOnce();
    pullOnce();
    const lever = el<HTMLButtonElement>("lever");
    expect(lever.disabled).toBe(true);
    expect(el("gears-hot").hidden).toBe(false);
    expect(el("pull-indicator").textContent).toBe(`3 of ${PULLS_PER_DAY} pulls today`);
    const before = el("ticket-text").textContent;
    lever.click();
    vi.advanceTimersByTime(1600);
    expect(el("ticket-text").textContent).toBe(before);
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(saved.pullsToday).toBe(3);
    expect(saved.totalPulls).toBe(3);
  });

  it("re-enables the lever after local midnight", () => {
    vi.setSystemTime(new Date("2026-08-02T00:00:05"));
    vi.advanceTimersByTime(31_000); // background day-change poll
    expect(el<HTMLButtonElement>("lever").disabled).toBe(false);
    expect(el("gears-hot").hidden).toBe(true);
    pullOnce();
    expect(el("pull-indicator").textContent).toBe(`1 of ${PULLS_PER_DAY} pulls today`);
  });
});

describe("collection", () => {
  it("renders all 115 slots without leaking undiscovered text", () => {
    el("open-collection").click();
    const slots = document.querySelectorAll("#collection-grid .slot");
    expect(slots.length).toBe(TOTAL_COUNT);
    const discovered = document.querySelectorAll("#collection-grid .discovered-slot");
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(discovered.length).toBe(Object.keys(saved.discovered).length);
    const placeholders = document.querySelectorAll("#collection-grid .undiscovered");
    expect(placeholders.length).toBe(TOTAL_COUNT - discovered.length);
    expect(el("collection-counts").textContent).toContain(`${discovered.length} / ${TOTAL_COUNT}`);
    el("close-collection").click();
  });
});

describe("forget this machine", () => {
  it("erases local state and resets the experience after confirmation", () => {
    el("open-collection").click();
    el("forget").click();
    el("forget-do").click();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(saved.totalPulls).toBe(0);
    expect(Object.keys(saved.discovered)).toHaveLength(0);
    expect(el("ticket-area").hidden).toBe(true);
    expect(el<HTMLButtonElement>("lever").disabled).toBe(false);
  });
});

describe("small controls", () => {
  it("toggles sound with aria-pressed and stays off by default", () => {
    const toggle = el<HTMLButtonElement>("sound-toggle");
    expect(toggle.textContent).toBe("Sound: off");
    toggle.click();
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.textContent).toBe("Sound: on");
    toggle.click();
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });

  it("reveals the plaque secret and records it as unlocked", () => {
    el("plaque").click();
    expect(el("plaque-line").hidden).toBe(false);
    expect(el("plaque-line").textContent).toContain("STILL RUNNING");
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(saved.unlockedSecrets).toContain("easter-egg-01");
  });

  it("clipboard failure shows the manual-copy fallback, never an error", () => {
    pullOnce();
    el("keep").click();
    // The queued clipboard promise resolves/rejects on the microtask queue.
    return Promise.resolve().then(async () => {
      await Promise.resolve();
      const note = el("copy-note");
      expect(note.hidden).toBe(false);
      expect(["Copied. The ticket is yours.", "Select and copy the text above."]).toContain(
        note.textContent
      );
    });
  });
});
