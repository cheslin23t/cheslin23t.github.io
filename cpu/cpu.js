import { additionTrace } from "./addition-trace.mjs";
import {
  replayStage,
  roleRegisters,
  advancePosition,
} from "./replay-state.mjs?v=20261030-review1";
("use strict");
const $ = (selector) => document.querySelector(selector);
const hex = (n) => n.toString(16).toUpperCase().padStart(4, "0");
const scenes = [
  { view: "whole", tick: 0 },
  { view: "rom", tick: 151 },
  { view: "romword", tick: 151 },
  { view: "encoding", tick: 191 },
  { view: "registers", tick: 319 },
  { view: "inverter", gate: 0 },
  { view: "inverter", gate: 1 },
  { view: "memory", tick: 350 },
  { view: "cell", tick: 650, inspector: true },
  { view: "encoding", tick: 443 },
  { view: "alucontrols", tick: 443 },
  { view: "operation", tick: 463 },
  { view: "operation", tick: 497 },
  { view: "flags", tick: 497 },
  { view: "result", tick: 650 },
  { view: "clock", tick: 569 },
  { view: "clock", tick: 0, replay: true },
];
const steps = [...document.querySelectorAll(".step")];
const stepIds = steps.map((step) => step.id);
const workspace = $(".walkthrough");
const physicalStage = $(".physical-stage");
const chapterNav = $(".chapter-nav");
const sceneSelect = $("#scene-select");
const previousScene = $("#previous-scene");
const nextScene = $("#next-scene");
const transport = $(".replay-transport");
const seek = $("#trace-seek");
const tickBack = $("#tick-back");
const tickNext = $("#tick-next");
let recording = null,
  active = -1,
  playing = false,
  playFrame = 0;
let tick = 0,
  position = 0,
  lastTime = 0;
const readout = $(".state-strip");
readout.setAttribute("aria-busy", "true");
window.cpuRecording = Promise.all(
  [
    "recording.json",
    "physical-signals.json",
    "line-recording.json",
    "line-signals.json",
  ].map(async (name) => {
    const r = await fetch(`./data/${name}`, { signal: AbortSignal.timeout?.(24000) });
    if (!r.ok) throw Error("Recording unavailable");
    return r.json();
  }),
).then(([record, physical, line, linePhysical]) => ({
  ...record,
  physical,
  line,
  linePhysical,
}));
function probe(position, on) {
  return { position, on: Boolean(on) };
}
function state(frame) {
  $("#state-pc").textContent = String(frame.pc).padStart(2, "0");
  $("#state-word").textContent = hex(frame.word);
  $("#state-alu").textContent = frame.alu;
  frame.registers
    .slice(0, 3)
    .forEach((v, i) => ($(`#state-r${i + 1}`).textContent = v));
}
function probes(frame, view) {
  if (view === "memory")
    return [
      probe([62, 22, 39], frame.inverter[3] & 1),
      probe([62, 22, 40], frame.inverter[4] & 1),
    ];
  if (view === "result") return [probe([66, 22, 39], frame.r3bit0 & 1)];
  if (
    view === "alucontrols" ||
    view === "flags" ||
    view === "encoding" ||
    view === "rom" ||
    view === "romword"
  )
    return [];
  if (view === "registers")
    return Array.from({ length: 8 }, (_, i) =>
      probe([62, 22 + 2 * i, 39], !((frame.registers[0] >> i) & 1)),
    );
  return [
    ...Array.from({ length: 8 }, (_, i) =>
      probe([52, 22 + 2 * i, 18], (frame.alu >> i) & 1),
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      probe([41, 7 + 2 * i, 15], (frame.pc >> i) & 1),
    ),
  ];
}
function showCell() {
  const r = Number($("#cell-register").value),
    bit = Number($("#cell-bit").value),
    bank = Number($("#cell-bank").value);
  const x = 60 + 2 * r,
    y = 22 + 2 * bit + (r % 2 === 0 ? 1 : 0),
    z = bank === 0 ? 39 : 47;
  window.inspectCpuCell?.(r, bit, bank);
  if (!recording) return;
  const raw = recording.registerSnapshot.banks[bank][r - 1][bit];
  const logical = raw & 1 ? 0 : 1;
  $("#cell-reading").textContent = `R${r} · bit ${bit} = ${logical}`;
  $("#cell-coordinate").textContent =
    `Local (${x}, ${y}, ${z}) · bank ${bank + 1}`;
  $("#cell-electrical").textContent =
    `Repeater ${raw & 1 ? "on" : "off"} · ${raw & 2 ? "locked" : "unlocked"} · game tick 650`;
  window.setCpuProbes?.([probe([x, y, z], raw & 1)]);
  window.setCpuPinLabels?.([`R${r} bit ${bit} · ${logical}`]);
}
const addition = additionTrace($(".add-trace"), frame => {
  state(frame);
  window.setCpuPhysicalTick?.(frame.tick);
  $("#signal-caption").textContent = "Recorded addition · orange = powered · dark red = off";
});
function applyScene(index, force = false) {
  if (active === index && !force) return;
  // A late model-ready event refreshes the existing scene during playback.
  if (active !== index) {
    stop();
    addition.hide();
  }
  const previous = active;
  active = index;
  const scene = scenes[index],
    step = steps[index];
  steps.forEach((section, i) => (section.hidden = i !== index));
  if (previous >= 0 && previous !== index && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const offset = index < previous ? -6 : 6;
    step.animate?.(
      [{ opacity: 0.52, transform: `translateY(${offset}px)` }, { opacity: 1, transform: "none" }],
      { duration: 205, easing: "ease-out" },
    );
  }
  sceneSelect.value = step.id;
  previousScene.setAttribute("aria-disabled", String(index === 0));
  nextScene.setAttribute("aria-disabled", String(index === scenes.length - 1));
  $("#scene-location").textContent = step.querySelector(".location").textContent;
  $("#scene-count").textContent = `${index + 1} / ${scenes.length}`;
  const group = step.id === "alu-inputs" ? step.id : index === 0 ? "whole" : index <= 3 ? "rom" :
    index <= 8 ? "registers" : index <= 14 ? "alu" : index === 15 ? "" : "run";
  chapterNav.querySelectorAll("a").forEach((link) => {
    if (group && link.hash === `#${group}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  physicalStage.classList.toggle("is-replaying", Boolean(scene.replay));
  transport.hidden = !scene.replay;
  window.setCpuProgram?.(Boolean(scene.replay));
  $("#state-register-one").textContent = "R1";
  $("#state-register-two").textContent = "R2";
  $("#state-register-result").textContent = scene.replay ? "R4" : "R3";
  window.focusCpuBuild?.(scene.view);
  if (!recording) return;
  if (step.id === "whole" || step.id === "alu-inputs") {
    window.setCpuProbes?.([]);
    addition.open(recording.frames);
    return;
  }
  if (scene.gate !== undefined) {
    const capture = recording.inverterCaptures[scene.gate],
      p = capture.probes;
    state({
      pc: capture.cpu.pc,
      word: scene.gate ? 0x018b : 0x008b,
      alu: capture.cpu.alu,
      registers: [1, 2, 3].map((r) => capture.cpu.registers_a[r]),
    });
    window.setCpuProbes?.([
      probe([60, 22, 43], Number(p.input[1].power)),
      probe([62, 22, 43], p.torch[1].lit === "true"),
    ]);
    window.setCpuPinLabels?.([
      `Input · ${scene.gate}`,
      `Torch · ${1 - scene.gate}`,
    ]);
    $("#signal-caption").textContent =
      "Orange = on · gray = off · captured at this circuit";
  } else {
    const f = recording.frames[scene.tick];
    state(f);
    window.setCpuProbes?.([]);
    window.setCpuPhysicalTick?.(scene.tick);
    $("#signal-caption").textContent =
      scene.view === "flags"
        ? "Zero and overflow landmarks · physical wiring"
        : `Game tick ${scene.tick} · bright overlays show measured electrical levels`;
    if (scene.view === "memory")
      window.setCpuPinLabels?.(["Storage · off · locked", "Input · on"]);
    if (scene.view === "result")
      window.setCpuPinLabels?.(["R3 bit 0 · logical 1"]);
    if (scene.inspector) showCell();
    if (scene.replay) {
      window.enableCpuXray?.();
      replayFocus = "";
      showTick(tick);
    }
  }
}
function navigateScene(index) {
  if (index < 0 || index >= scenes.length) return;
  const hash = `#${steps[index].id}`;
  if (location.hash !== hash) history.pushState(null, "", hash);
  applyScene(index);
}

function syncLocation() {
  const index = stepIds.indexOf(location.hash.slice(1));
  if (index < 0 && location.hash) return;
  applyScene(Math.max(0, index));
  if (index >= 0 && workspace.getBoundingClientRect().bottom <= 0) {
    chapterNav.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

for (const step of steps) {
  const label = step.querySelector(".location").textContent.trim();
  sceneSelect.add(new Option(label, step.id));
}
$(".scene-controls").hidden = false;
workspace.classList.add("is-interactive");
sceneSelect.addEventListener("change", () => navigateScene(stepIds.indexOf(sceneSelect.value)));
previousScene.addEventListener("click", () => navigateScene(active - 1));
nextScene.addEventListener("click", () => navigateScene(active + 1));
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const index = stepIds.indexOf(link.hash.slice(1));
  if (index < 0) return;
  event.preventDefault();
  navigateScene(index);
  if (!chapterNav.contains(link)) {
    const heading = steps[index].querySelector("h2");
    heading.tabIndex = -1;
    heading.focus();
  }
});
addEventListener("hashchange", syncLocation);
addEventListener("popstate", syncLocation);

let replayFocus = "";
let plottedCount = -1;
function showTick(value) {
  if (!recording) return;
  const run = recording.line;
  tick = Math.max(0, Math.min(run.frames.length - 1, Math.round(value)));
  const f = run.frames[tick];
  state(f);
  const stage = replayStage(run, tick);
  const i = stage.instruction;
  const { x: xRegister, height: accRegister } = roleRegisters(run, tick);
  $("#state-register-one").textContent = `R${xRegister} · X`;
  $("#state-register-two").textContent = `R${accRegister} · Q4`;
  $("#state-register-result").textContent = "R4 · Y×16";
  $("#state-r1").textContent = f.registers[xRegister - 1];
  $("#state-r2").textContent = f.registers[accRegister - 1];
  $("#state-r3").textContent = f.registers[3];
  const key = `${stage.view}:${stage.register || 0}:${stage.view === "encoding" ? i.word & 15 : ""}`;
  if ($("#follow-replay").checked && replayFocus !== key) {
    if (stage.register) window.focusCpuRegister?.(stage.register);
    else if (stage.view === "encoding")
      window.focusCpuController?.(i.word & 15);
    else window.focusCpuBuild?.(stage.view, true);
    replayFocus = key;
  }
  window.setCpuPhysicalTick?.(tick, "line");
  $("#trace-phase").textContent = stage.label;
  $("#trace-explanation").textContent = stage.caption;
  const flow = stage.register === 4 ? "result" : stage.view;
  document
    .querySelectorAll("[data-flow]")
    .forEach((el) =>
      el.classList.toggle("is-active", el.dataset.flow === flow),
    );
  const points = run.points.filter((p) => p.tick <= tick);
  const latest = points.at(-1);
  if (points.length !== plottedCount) {
    plottedCount = points.length;
    $("#line-output-value").textContent = latest
      ? `(${latest.x}, ${latest.y}) · ${points.length}/9 pixels`
      : "Waiting for coordinates";
    $("#line-output-pixels").replaceChildren(
      ...points.map((p) => {
        const cell = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "rect",
        );
        cell.setAttribute("x", String(7 + p.x * 15));
        cell.setAttribute("y", String(7 + (3 - p.y) * 15));
        cell.setAttribute("width", "11");
        cell.setAttribute("height", "11");
        cell.setAttribute("class", p === latest ? "latest" : "");
        return cell;
      }),
    );
    $("#line-output-plot").setAttribute(
      "aria-label",
      points.length
        ? `Recorded CPU coordinates: ${points.map((p) => `(${p.x}, ${p.y})`).join(", ")}`
        : "No completed CPU coordinates yet",
    );
  }
  seek.value = tick;
  tickBack.disabled = tick === 0;
  tickNext.disabled = tick === run.frames.length - 1;
  $("#trace-tick").textContent = `${tick} / ${run.frames.length - 1}`;
  $("#signal-caption").textContent =
    `Game tick ${tick} · orange = on · dark red = off`;
}
$("#follow-replay").addEventListener("change", () => {
  if ($("#follow-replay").checked) replayFocus = "";
  showTick(tick);
});
function stop() {
  playing = false;
  workspace.classList.remove("is-playing");
  cancelAnimationFrame(playFrame);
  $("#run-play").textContent = "Play recording";
  $("#run-play").setAttribute("aria-pressed", "false");
}
function advance(now) {
  if (!playing) return;
  position = advancePosition(
    position,
    now - lastTime,
    Number($("#run-speed").value),
  );
  lastTime = now;
  if (Math.floor(position) !== tick) showTick(Math.floor(position));
  if (tick >= recording.line.frames.length - 1) {
    stop();
    return;
  }
  playFrame = requestAnimationFrame(advance);
}
$("#run-play").addEventListener("click", () => {
  if (playing) {
    stop();
    return;
  }
  if (tick === recording.line.frames.length - 1) showTick(0);
  playing = true;
  workspace.classList.add("is-playing");
  position = tick;
  lastTime = performance.now();
  $("#run-play").textContent = "Pause recording";
  $("#run-play").setAttribute("aria-pressed", "true");
  playFrame = requestAnimationFrame(advance);
});
function seekTo(value) {
  stop();
  showTick(value);
}
seek.addEventListener("input", () => seekTo(Number(seek.value)));
tickBack.addEventListener("click", () => seekTo(tick - 1));
tickNext.addEventListener("click", () => seekTo(tick + 1));
for (const id of ["cell-register", "cell-bit", "cell-bank"])
  $(`#${id}`).addEventListener("change", showCell);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("cpu-model-ready", () =>
  applyScene(Math.max(0, active), true),
);
window.cpuRecording
  .then((data) => {
    recording = data;
    seek.max = data.line.frames.length - 1;
    $("#run-play").disabled = false;
    seek.disabled = false;
    applyScene(Math.max(0, active), true);
  })
  .catch(() => {
    $("#trace-status").textContent =
      "The recording could not load. Reload to try again; the written walkthrough remains available.";
    $("#signal-caption").textContent =
      "Recording unavailable · no signal overlays";
    for (const field of readout.querySelectorAll("b")) field.textContent = "—";
  })
  .finally(() => readout.removeAttribute("aria-busy"));
applyScene(0);
syncLocation();
