import { createEffect, createSignal } from "solid-js";
import "./reset.css";
import "./styles.css";

const WORK_SECONDS = 30;
const REST_SECONDS = 5;

type Phase = "work" | "rest";
type Status = "idle" | "running" | "paused";

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function App() {
  const [phase, setPhase] = createSignal<Phase>("work");
  const [status, setStatus] = createSignal<Status>("idle");
  const [remainingMs, setRemainingMs] = createSignal(WORK_SECONDS * 1000);

  let phaseEndAt = 0;

  const phaseLabel = () => {
    if (status() === "idle") return "Ready";
    if (status() === "paused") return "Paused";
    return phase() === "work" ? "Work" : "Rest";
  };

  const primaryLabel = () => {
    if (status() === "running") return "Pause";
    if (status() === "paused") return "Resume";
    return "Play";
  };

  function tick() {
    const now = performance.now();
    const left = phaseEndAt - now;

    if (left > 0) {
      setRemainingMs(left);
      return;
    }

    const nextPhase: Phase = phase() === "work" ? "rest" : "work";
    const nextDurationMs = (nextPhase === "work" ? WORK_SECONDS : REST_SECONDS) * 1000;
    phaseEndAt = left > -500 ? phaseEndAt + nextDurationMs : now + nextDurationMs;
    setPhase(nextPhase);
    setRemainingMs(Math.max(0, phaseEndAt - now));
  }

  createEffect(
    () => status() === "running",
    (running) => {
      if (!running) return;
      const id = window.setInterval(tick, 100);
      return () => window.clearInterval(id);
    },
  );

  function handlePrimary() {
    const current = status();
    if (current === "running") {
      setRemainingMs(Math.max(0, phaseEndAt - performance.now()));
      setStatus("paused");
      return;
    }

    const durationMs = current === "idle" ? WORK_SECONDS * 1000 : remainingMs();
    if (current === "idle") {
      setPhase("work");
      setRemainingMs(durationMs);
    }
    phaseEndAt = performance.now() + durationMs;
    setStatus("running");
  }

  function handleStop() {
    setStatus("idle");
    setPhase("work");
    setRemainingMs(WORK_SECONDS * 1000);
  }

  return (
    <main class="app" data-phase={phase()} data-status={status()}>
      <div class="timer-card">
        <p class="phase-label">{phaseLabel()}</p>
        <p class="time-display">{formatTime(remainingMs())}</p>
        <div class="controls">
          <button type="button" class="btn btn-primary" onClick={handlePrimary}>
            {primaryLabel()}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            disabled={status() === "idle"}
            onClick={handleStop}
          >
            Stop
          </button>
        </div>
      </div>
    </main>
  );
}
