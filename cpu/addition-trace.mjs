// Read the physical recording directly. Bus crossings mark changes between
// adjacent game ticks. The paths do not interpolate the values on the wires.
export function additionTrace(panel, render) {
  const seek = panel.querySelector("#add-seek");
  const play = panel.querySelector("#add-play");
  const plot = panel.querySelector("#add-waves");
  const observation = panel.querySelector("#add-observation");
  const stops = [...panel.querySelectorAll("[data-at]")];
  const first = Number(seek.min), last = Number(seek.max);
  let frames, frameId, tick = 423;

  function drawBus(read, row) {
    let start = first;
    const y = 22 * row + 11;
    for (let t = first + 1; t <= last + 1; t++) {
      if (t <= last && read(frames[t]) === read(frames[start])) continue;
      const a = start - first, b = Math.min(t, last) - first;
      const bevel = Math.min(1.3, (b - a) / 2);
      const path = document.createElementNS(plot.namespaceURI, "path");
      path.setAttribute("d", `M${a},${y} l${bevel},-8 H${b-bevel} L${b},${y} l-${bevel},8 H${a+bevel} Z`);
      plot.append(path);
      start = t;
    }
  }

  function show(t) {
    tick = t;
    render(frames[t]);
    const f = frames[t];
    const values = [f.word.toString(16).toUpperCase().padStart(4, "0"), f.alu, f.registers[2]];
    panel.querySelectorAll(".trace-names b").forEach((el, i) => {
      if (el.textContent !== String(values[i])) el.textContent = values[i];
    });
    seek.value = t;
    seek.setAttribute("aria-valuetext", `Tick ${t}, word ${f.word.toString(16)}, ALU ${f.alu}, R3 ${f.registers[2]}`);
    panel.querySelector("#add-time").textContent = t;
    plot.style.setProperty("--cursor", (t - first) / (last - first));
    for (const stop of stops) stop.setAttribute("aria-pressed", String(Number(stop.dataset.at) === t));
    const note = t < 423 ? "R2 holds 60. The previous load is still on the bus."
      : t < 441 ? "PC is 3. The instruction bus still reads 3C4B."
      : t < 443 ? "The bus briefly reads 3C49 as the instruction changes."
      : t < 463 ? "48C1 selects R2 and R1. The sum has yet to reach the output."
      : t < 483 ? `R3 briefly reads ${f.registers[2]}. The adder still reads zero.`
      : t < 497 ? "R3 has returned to zero. The sum is still propagating."
      : t < 509 ? "The adder reads 225. R3 still reads zero."
      : t < 569 ? "Both the adder and R3 now read 225."
      : t < 587 ? "PC has advanced to 4. The ADD word is still on the bus."
      : t < 631 ? "The bus has cleared. R3 holds 225 as the adder settles."
      : "The adder reads zero again. R3 has retained 225.";
    if (observation.textContent !== note) observation.textContent = note;
  }

  function pause() {
    cancelAnimationFrame(frameId);
    frameId = null;
    play.textContent = "Play ADD";
  }
  play.addEventListener("click", () => {
    if (frameId != null) return pause();
    if (tick === last) show(first);
    const from = tick, start = performance.now();
    play.textContent = "Pause";
    function advance(now) {
      const next = Math.min(last, from + Math.floor(Math.max(0, now - start) / 50));
      if (next !== tick) show(next);
      if (tick === last) pause();
      else frameId = requestAnimationFrame(advance);
    }
    frameId = requestAnimationFrame(advance);
  });
  seek.addEventListener("input", () => { pause(); show(Number(seek.value)); });
  for (const stop of stops) stop.addEventListener("click", () => {
    pause();
    show(Number(stop.dataset.at));
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  return {
    hide() { pause(); panel.hidden = true; },
    open(data) {
      if (!frames) {
        frames = data;
        drawBus(f => f.word, 0);
        drawBus(f => f.alu, 1);
        drawBus(f => f.registers[2], 2);
      }
      panel.hidden = false;
      show(tick);
    },
  };
}
