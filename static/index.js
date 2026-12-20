"use strict";
// All explanatory state stays in this page; no demo writes to a service.
const $ = selector => document.querySelector(selector);
if ($("#cpu-run")) {
  let completed = 0,
    timer = null;
  const values = [165, 60, 225];
  const messages = [
    "Three instructions. Registers are unknown until written.",
    "LDI writes 165 to R1.",
    "LDI writes 60 to R2.",
    "ADD writes 225 to R3. The three-instruction example ends here.",
  ];
  function pause() {
    clearTimeout(timer);
    timer = null;
  }
  function render() {
    for (let i = 0; i < 3; i++) {
      $("#r" + (i + 1)).textContent = completed > i ? values[i] : "?";
      const bits = $("#bits" + (i + 1));
      const binary = completed > i ? values[i].toString(2).padStart(8, "0") : "········";
      if (bits.textContent !== binary || !bits.childElementCount) {
        bits.setAttribute("aria-label", completed > i ? binary.split("").join(" ") : "Unwritten");
        bits.replaceChildren(
          ...Array.from(binary, digit => {
            const bit = document.createElement("span");
            bit.textContent = digit;
            bit.dataset.bit = digit;
            return bit;
          }),
        );
      }
      $("#r" + (i + 1)).parentElement.toggleAttribute("data-written", completed === i + 1);
    }
    [...$("#cpu-program").rows].forEach((row, i) => {
      if (i === completed - 1) row.setAttribute("aria-current", "step");
      else row.removeAttribute("aria-current");
    });
    $("#cpu-answer").textContent = completed === 3 ? "165 + 60 = 225" : "165 + 60 = ?";
    $("#cpu-run").textContent = timer !== null ? "Pause" : completed === 3 ? "Replay" : "Run program";
    $("#cpu-run").setAttribute("aria-pressed", String(timer !== null));
    $("#cpu-back").disabled = completed === 0;
    $("#cpu-step").disabled = completed === 3;
    $("#cpu-reset").disabled = completed === 0 && timer === null;
    $("#cpu-status").textContent = messages[completed];
  }
  function advance() {
    completed = Math.min(3, completed + 1);
  }
  function schedule() {
    timer = setTimeout(() => {
      advance();
      if (completed < 3) schedule();
      else pause();
      render();
    }, 1000);
  }
  $("#cpu-run").disabled = false;
  $("#cpu-run").addEventListener("click", () => {
    if (timer !== null) pause();
    else {
      if (completed === 3) completed = 0;
      schedule();
    }
    render();
  });
  $("#cpu-back").addEventListener("click", () => {
    pause();
    completed = Math.max(0, completed - 1);
    render();
  });
  $("#cpu-step").addEventListener("click", () => {
    pause();
    advance();
    render();
  });
  $("#cpu-reset").addEventListener("click", () => {
    pause();
    completed = 0;
    render();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
      render();
    }
  });
  window.addEventListener("pagehide", pause);
  if ("IntersectionObserver" in window)
    new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) {
        pause();
        render();
      }
    }).observe($("#project-cpu"));
  render();
}
if ($("#copy-email")) {
  $("#copy-email").disabled = false;
  $("#copy-email").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("colin@ches.dev");
      $("#copy-status").textContent = "Email copied.";
    } catch {
      $("#copy-status").textContent = "Select the email address above to copy it, or open your email app.";
    }
  });
}

(() => {
  const toggle = document.querySelector("#toggle-archive");
  if (!toggle) return;
  const entries = [...document.querySelectorAll("#archive-list details")];
  const search = $("#archive-filter");
  const text = entry => entry.textContent.toLowerCase().replace(/\s+/g, " ");
  const visible = () => entries.filter(entry => !entry.hidden);
  const allOpen = () => visible().every(entry => entry.open);
  function sync() {
    toggle.disabled = !visible().length;
    toggle.textContent = !toggle.disabled && allOpen() ? "Collapse all" : "Expand all";
  }
  function filter() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    for (const item of entries) item.hidden = !words.every(word => text(item).includes(word));
    const count = visible().length;
    $("#archive-count").textContent = count + (count === 1 ? " project" : " projects");
    $("#archive-list").hidden = !count;
    $(".archive-empty").hidden = Boolean(count);
    sync();
  }
  entries.forEach(entry => entry.addEventListener("toggle", sync));
  search.addEventListener("input", filter);
  search.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    const first = visible()[0];
    if (!first) return;
    first.open = true;
    first.querySelector("summary").focus();
  });
  $("#clear-filter").addEventListener("click", () => {
    search.value = "";
    filter();
    search.focus();
  });
  toggle.addEventListener("click", () => {
    const open = !allOpen();
    visible().forEach(entry => (entry.open = open));
    sync();
  });
  $(".archive-tools").hidden = false;
  filter();
})();
