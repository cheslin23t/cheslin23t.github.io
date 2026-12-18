"use strict";
// All explanatory state stays in this page; no demo writes to a service.
const $ = (selector) => document.querySelector(selector);
const screen = $("#app-screen");
if (screen) {
  const captures = {
    home: {
      name: "Home",
      description: "Home is where you start checking an avocado’s ripeness.",
    },
    about: {
      name: "About",
      description: "About explains how the app assesses ripeness using image recognition.",
    },
    settings: {
      name: "Settings",
      description: "Settings puts the app’s preferences in one place.",
    },
  };
  const controls = [...document.querySelectorAll("[data-screen]")];
  const status = $("#screen-status");
  // Warm the alternate screenshots only when the visitor reaches the switcher.
  function warmCaptures() {
    if (navigator.connection?.saveData) return;
    for (const key of ["about", "settings"]) {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = "/static/assets/badavo-" + key + ".png";
    }
  }
  const switcher = $(".badavo-controls");
  switcher.addEventListener("pointerenter", warmCaptures, { once: true });
  switcher.addEventListener("focusin", warmCaptures, { once: true });
  controls.forEach((button) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      const key = button.dataset.screen;
      const { name, description } = captures[key];
      screen.src = `/static/assets/badavo-${key}.png`;
      screen.alt = `BadAvo ${name} screen`;
      status.textContent = description;
      controls.forEach((control) =>
        control.setAttribute("aria-pressed", String(control === button)),
      );
    });
  });
}
if ($("#printed-website")) {
  const frame = $(".printed-site");
  const touchControls = $(".printed-touch-controls");
  const touchToggle = $("#printed-touch-toggle");
  const touch = matchMedia("(any-pointer: coarse)");
  let interacting = false;
  function setPrintedInteraction(active) {
    interacting = touch.matches && active;
    touchControls.hidden = !touch.matches;
    frame.inert = touch.matches && !interacting;
    frame.classList.toggle("scroll-through", touch.matches && !interacting);
    touchToggle.setAttribute("aria-pressed", String(interacting));
    touchToggle.textContent = interacting
      ? "Resume page scrolling"
      : "Use Printed";
    $("#printed-touch-hint").textContent = interacting
      ? "Printed is ready for taps and scrolling."
      : "Swipe to keep exploring the portfolio.";
  }
  touchToggle.disabled = false;
  touchToggle.addEventListener("click", () =>
    setPrintedInteraction(!interacting),
  );
  touch.addEventListener("change", () => setPrintedInteraction(false));
  // A new gesture outside the embedded document resumes normal browsing.
  document.addEventListener(
    "touchstart",
    (event) => {
      if (!touchControls.contains(event.target)) setPrintedInteraction(false);
    },
    { passive: true },
  );
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) setPrintedInteraction(false);
  }).observe(frame);
  setPrintedInteraction(false);
  const views = [...document.querySelectorAll("[data-printed-view]")];
  views.forEach((button) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      const workflow = button.dataset.printedView === "workflow";
      $("#printed-website").hidden = workflow;
      $("#printed-workflow").hidden = !workflow;
      if (workflow) setPrintedInteraction(false);
      views.forEach((control) =>
        control.setAttribute("aria-pressed", String(control === button)),
      );
    });
  });
}

if ($("#printed-request")) {
  const form = $("#printed-request");
  const fields = form.elements;
  const existing = $("#printed-existing");
  const custom = $("#printed-custom");
  const record = $("#printed-record");
  const status = $("#printed-result-status");
  const stages = [...document.querySelectorAll(".demo-flow li")];

  function setStage(index, message) {
    stages.forEach((stage, i) => {
      if (i === index) stage.setAttribute("aria-current", "step");
      else stage.removeAttribute("aria-current");
    });
    status.textContent = message;
  }

  function updateRequest() {
    const isCustom = fields.modelSource.value === "custom";
    existing.hidden = isCustom;
    fields.thingiverseUrl.disabled = isCustom;
    custom.hidden = custom.disabled = !isCustom;

    const link = fields.thingiverseUrl.value.trim();
    fields.thingiverseUrl.setCustomValidity(
      !isCustom && link && !/^https?:\/\//i.test(link) ? "Use an HTTP or HTTPS model link." : "",
    );
    for (const field of [fields.modelSize, fields.modelDetails]) {
      field.setCustomValidity(isCustom && !field.value.trim() ? "Enter a value for this field." : "");
    }

    const hadRecord = !record.hidden;
    record.hidden = true;
    setStage(0, hadRecord ? "Validate your changes to update the record preview." :
      "The sample runs in your browser. It sends no order or payment.");
  }

  form.addEventListener("input", updateRequest);
  form.addEventListener("invalid", () => {
    record.hidden = true;
    setStage(1, "Check the highlighted field and try again.");
  }, true);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const isCustom = data.get("modelSource") === "custom";
    const entries = [
      ["Custom model", isCustom ? "Yes" : "No"],
      ...(isCustom
        ? [["Dimensions", data.get("modelSize").trim()], ["Description", data.get("modelDetails").trim()]]
        : [["Model URL", data.get("thingiverseUrl").trim()]]),
      ["Budget", `$${Number(data.get("budget"))}`],
      ["Payment preference", data.get("payment")],
    ];
    record.replaceChildren(...entries.flatMap(([label, value]) => {
      const term = document.createElement("dt");
      term.textContent = label;
      const definition = document.createElement("dd");
      definition.textContent = value;
      return [term, definition];
    }));
    record.hidden = false;
    setStage(2, "Validated. These fields show what the Flask route would prepare for the order record.");
  });
  form.hidden = false;
  updateRequest();
}

if ($("#command-form")) {
  const form = $("#command-form");
  const input = $("#command");
  const resolution = $("#command-resolution");
  const output = $("#command-output");
  const aliases = ["v", "val", "item", "it", "itm"];
  const helpNames = ["help", "?", "h"];
  const valueHelp = "Help for command 'value':\nDescription: Shows the value of item(s)\nUsage: value <name...>\nAliases: " + aliases.join(", ");
  const resolvesToValue = (name) => name === "value" || aliases.includes(name);

  function executeCommand() {
    const [command, target, ...args] = input.value.trim().toLowerCase().split(/\s+/);
    let resolved = "No registered command found";
    let result = "Try help, help value, or help val.";
    if (helpNames.includes(command) && !target) {
      resolved = "help · command list";
      result = "help value        Show command help\nhelp val          Resolve an alias\nvalue carbonara   Inspect the item API boundary";
    } else if (helpNames.includes(command) && resolvesToValue(target) && !args.length) {
      resolved = target === "value" ? "value is the registered command" : `${target} → value`;
      result = valueHelp;
    } else if (resolvesToValue(command)) {
      resolved = command === "value" ? "value · item API boundary" : `${command} → value`;
      result = target
        ? `Item query: ${[target, ...args].join(" ")}\nThe Python CLI sends this query to a third-party item API. This local demo stops at the API boundary.`
        : "Usage: value <name...>\nEnter an item name to see how the request is prepared.";
    }
    resolution.textContent = resolved;
    output.textContent = result;
  }

  form.querySelector("button").disabled = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    executeCommand();
  });
  document.querySelectorAll("[data-command]").forEach((button) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      input.value = button.dataset.command;
      executeCommand();
    });
  });
}
if ($("#cpu-run")) {
  let completed = 0,
    timer = null;
  const values = [165, 60, 225];
  const messages = [
    "Three instructions. Registers are unknown until written.",
    "LDI writes 165 to R1.",
    "LDI writes 60 to R2.",
    "ADD writes 225 to R3. Explanation complete; the physical CPU has no verified HALT.",
  ];
  function pause() {
    clearTimeout(timer);
    timer = null;
  }
  function render() {
    for (let i = 0; i < 3; i++) {
      $("#r" + (i + 1)).textContent = completed > i ? values[i] : "?";
      $("#bits" + (i + 1)).textContent =
        completed > i ? values[i].toString(2).padStart(8, "0") : "????????";
      $("#r" + (i + 1)).parentElement.toggleAttribute("data-written", completed === i + 1);
    }
    [...$("#cpu-program").rows].forEach((row, i) => {
      if (i === completed - 1) row.setAttribute("aria-current", "step");
      else row.removeAttribute("aria-current");
    });
    $("#cpu-answer").textContent = completed === 3 ? "165 + 60 = 225" : "165 + 60 = ?";
    $("#cpu-run").textContent =
      timer !== null ? "Pause" : completed === 3 ? "Replay" : "Run program";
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
    new IntersectionObserver((entries) => {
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
      $("#copy-status").textContent =
        "Select the email address above to copy it, or open your email app.";
    }
  });
}

(() => {
  const toggle = document.querySelector("#toggle-archive");
  if (!toggle) return;
  const entries = [...document.querySelectorAll("#archive-list details")];
  const allOpen = () => entries.every(entry => entry.open);
  function sync() {
    toggle.textContent = allOpen() ? "Collapse all" : "Expand all";
  }
  entries.forEach(entry => entry.addEventListener("toggle", sync));
  toggle.addEventListener("click", () => {
    const open = !allOpen();
    entries.forEach(entry => entry.open = open);
    sync();
  });
  sync();
  toggle.hidden = false;
})();
