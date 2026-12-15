import "./style.css";
import { createScene, type Snapshot } from "./scene";

declare global {
  class Go {
    importObject: WebAssembly.Imports;
    run(instance: WebAssembly.Instance): Promise<void>;
  }
  function kartStep(slot: number, mask: number): Snapshot;
}

const el = (id: string) => document.getElementById(id)!;
const controls = el("controls") as HTMLDetailsElement;
if (matchMedia("(max-width: 900px), (max-height: 600px)").matches) {
  controls.open = false;
}
controls.addEventListener("keydown", (event) => {
  if (event.code === "Enter" || event.code === "Space") event.stopPropagation();
});
controls.querySelector("summary")!.addEventListener("click", (event) => {
  if (event.detail > 0) (event.currentTarget as HTMLElement).blur();
});
const start = el("start") as HTMLButtonElement;
const form = document.querySelector("form")!;
const time = (ticks: number) => (ticks / 60).toFixed(3) + " s";
const key = "orbit-v1.best";
const api = (import.meta.env.VITE_API_ORIGIN || "") + "/api/v1/orbit-v1/runs";
const keys: Record<string, number> = {
  ArrowUp: 1,
  KeyW: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 4,
  KeyA: 4,
  ArrowRight: 8,
  KeyD: 8,
  Space: 16,
};

async function boot() {
  const go = new Go();
  const { instance } = await WebAssembly.instantiateStreaming(
    fetch("/generated/game.wasm"),
    go.importObject,
  );
  void go.run(instance);
  const draw = createScene(document.querySelector("canvas")!);
  let state = kartStep(0, -1);
  let ghost: Snapshot | undefined;
  let best: number[] = [],
    inputs: number[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (
      Array.isArray(saved) &&
      saved.length <= 18000 &&
      saved.every((m) => Number.isInteger(m) && m >= 0 && m < 32)
    )
      best = saved;
  } catch {
    /* Storage is optional. */
  }
  const record = () => {
    el("best").textContent = best.length
      ? "Personal best  " + time(best.length)
      : "No ghost yet";
  };
  record();
  const held = new Set<string>();
  const touchPointers = new Map<number, string>();
  document.querySelectorAll<HTMLButtonElement>("#touch-controls [data-control]").forEach((button) => {
    const code = button.dataset.control!;
    const release = (pointerId: number) => {
      if (touchPointers.get(pointerId) !== code) return;
      touchPointers.delete(pointerId);
      held.delete(code);
      button.classList.remove("pressed");
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (event.pointerType === "mouse" && event.button !== 0) return;
      touchPointers.set(event.pointerId, code);
      held.add(code);
      button.classList.add("pressed");
      button.setPointerCapture(event.pointerId);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      button.addEventListener(type, (event) => release(event.pointerId));
    }
  });
  let phase: "ready" | "countdown" | "race" | "result" = "ready";
  let paused = false,
    countdown = 0,
    debt = 0,
    last = performance.now();
  function panel(title: string, action: string) {
    el("overlay").hidden = false;
    el("message").textContent = title;
    start.hidden = !action;
    start.textContent = action;
  }
  panel("Orbit", "Start race ↗");
  function begin() {
    state = kartStep(0, -1);
    ghost = best.length ? kartStep(1, -1) : undefined;
    inputs = [];
    held.clear();
    form.hidden = true;
    el("feedback").textContent = "";
    paused = false;
    countdown = 180;
    debt = 0;
    phase = "countdown";
    panel("3", "");
    start.blur();
  }
  function toggle() {
    if (phase !== "countdown" && phase !== "race") return;
    held.clear();
    paused = !paused;
    if (paused) panel("Paused", "Resume");
    else if (phase === "race") el("overlay").hidden = true;
    else panel(String(Math.ceil(countdown / 60)), "");
  }
  start.onclick = () => (paused ? toggle() : begin());
  window.addEventListener("keydown", (e) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLButtonElement ||
      e.target instanceof HTMLAnchorElement
    )
      return;
    if (keys[e.code]) {
      e.preventDefault();
      held.add(e.code);
    }
    if (e.repeat) return;
    if (e.code === "KeyP") toggle();
    if (
      e.code === "KeyR" ||
      (e.code === "Enter" && (phase === "ready" || phase === "result"))
    )
      begin();
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  window.addEventListener("blur", () => {
    held.clear();
    touchPointers.clear();
    document.querySelectorAll(".touch-button.pressed").forEach((button) => button.classList.remove("pressed"));
    if (!paused) toggle();
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const run = inputs;
    const alias = form.querySelector("input")!.value;
    el("feedback").textContent = "Checking lap…";
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alias, inputs: run }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw Error();
      const score = await res.json();
      if (run === inputs)
        el("feedback").textContent = "Verified time  " + time(score.ticks);
    } catch {
      if (run === inputs)
        el("feedback").textContent = "Could not verify. Retry or race again.";
    }
  };
  function tick() {
    if (paused) return;
    if (phase === "countdown") {
      if (--countdown === 0) {
        phase = "race";
        el("overlay").hidden = true;
      } else el("message").textContent = String(Math.ceil(countdown / 60));
      return;
    }
    if (phase !== "race") return;
    let mask = 0;
    for (const code of held) mask |= keys[code];
    const index = inputs.length;
    inputs.push(mask);
    state = kartStep(0, mask);
    ghost = index < best.length ? kartStep(1, best[index]) : undefined;
    if (state.status === "running") return;
    phase = "result";
    const finished = state.status === "finished";
    form.hidden = !finished;
    panel(finished ? time(state.ticks) : "Time up", "Race again ↗");
    if (finished && (!best.length || inputs.length < best.length)) {
      best = inputs;
      record();
      try {
        localStorage.setItem(key, JSON.stringify(best));
      } catch {
        el("feedback").textContent = "Best lap saved for this session only.";
      }
    }
  }
  function frame(now: number) {
    debt += Math.min(100, now - last);
    last = now;
    while (debt >= 1000 / 60) {
      tick();
      debt -= 1000 / 60;
    }
    el("clock").textContent = time(state.ticks);
    el("speed").textContent = Math.round(state.speed * 3.6) + " km/h";
    el("gates").textContent = "GATES " + state.gates + "/3";
    el("boost").textContent = state.boost
      ? "BOOST"
      : state.charge >= 30
        ? "RELEASE DRIFT"
        : state.charge
          ? "DRIFT"
          : "";
    draw(state, ghost);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
boot().catch(() => {
  el("message").textContent = "Unable to start";
  el("feedback").textContent =
    "Check WebGL 2 and the WebAssembly download, then reload.";
});
