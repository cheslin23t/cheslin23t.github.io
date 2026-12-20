"use strict";
// All explanatory state stays in this page; no demo writes to a service.
const $ = selector => document.querySelector(selector);
const screen = $("#app-screen");
if (screen) {
  const captures = {
    home: {
      name: "Home",
      description: "The camera guide helps frame a single avocado.",
    },
    about: {
      name: "About",
      description: "About explains how the app assesses ripeness using image recognition.",
    },
    settings: {
      name: "Settings",
      description: "Adjust app preferences in Settings.",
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
  controls.forEach(button => {
    button.disabled = false;
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      const key = button.dataset.screen;
      const { name, description } = captures[key];
      screen.src = `/static/assets/badavo-${key}.png`;
      screen.alt = `BadAvo ${name} screen`;
      status.textContent = description;
      controls.forEach(control => control.setAttribute("aria-pressed", String(control === button)));
    });
  });
}
if ($("#printed-website")) {
  const frame = $(".printed-site");
  const touchControls = $(".printed-touch-controls");
  const preview = $("#store-preview");
  const external = Boolean(frame.dataset.src);
  if (preview)
    $("#use-sample").onclick = () => {
      const tab = $('[data-printed-view="workflow"]');
      tab.click();
      tab.focus();
    };
  const touchToggle = $("#printed-touch-toggle");
  const touch = matchMedia("(any-pointer: coarse)");
  let interacting = false;
  function setPrintedInteraction(active) {
    interacting = touch.matches && active;
    touchControls.hidden = !external || !touch.matches;
    frame.inert = touch.matches && !interacting;
    frame.classList.toggle("scroll-through", touch.matches && !interacting);
    touchToggle.setAttribute("aria-pressed", String(interacting));
    touchToggle.textContent = interacting ? "Resume page scrolling" : "Use Printed";
    $("#printed-touch-hint").textContent = interacting
      ? "Printed is ready for taps and scrolling."
      : "Swipe to keep exploring the portfolio.";
  }
  touchToggle.disabled = false;
  touchToggle.addEventListener("click", () => setPrintedInteraction(!interacting));
  touch.addEventListener("change", () => setPrintedInteraction(false));
  // A new gesture outside the embedded document resumes normal browsing.
  document.addEventListener(
    "touchstart",
    event => {
      if (!touchControls.contains(event.target)) setPrintedInteraction(false);
    },
    { passive: true },
  );
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) setPrintedInteraction(false);
  }).observe(frame);
  setPrintedInteraction(false);
  const views = [...document.querySelectorAll("[data-printed-view]")];
  views.forEach(button => {
    button.disabled = false;
    button.addEventListener("click", () => {
      const workflow = button.dataset.printedView === "workflow";
      if (!workflow && external && !frame.hasAttribute("src")) frame.src = frame.dataset.src;
      $("#printed-website").hidden = workflow;
      $("#printed-workflow").hidden = !workflow;
      if (workflow) setPrintedInteraction(false);
      views.forEach(control => control.setAttribute("aria-pressed", String(control === button)));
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
    setStage(
      0,
      hadRecord
        ? "Validate your changes to update the record preview."
        : "The sample runs in your browser. It sends no order or payment.",
    );
  }

  form.addEventListener("input", updateRequest);
  form.addEventListener(
    "invalid",
    () => {
      record.hidden = true;
      setStage(1, "Check the highlighted field and try again.");
    },
    true,
  );
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const isCustom = data.get("modelSource") === "custom";
    const entries = [
      ["Custom model", isCustom ? "Yes" : "No"],
      ...(isCustom
        ? [
            ["Dimensions", data.get("modelSize").trim()],
            ["Description", data.get("modelDetails").trim()],
          ]
        : [["Model URL", data.get("thingiverseUrl").trim()]]),
      ["Budget", `$${Number(data.get("budget"))}`],
      ["Payment preference", data.get("payment")],
    ];
    record.replaceChildren(
      ...entries.flatMap(([label, value]) => {
        const term = document.createElement("dt");
        term.textContent = label;
        const definition = document.createElement("dd");
        definition.textContent = value;
        return [term, definition];
      }),
    );
    record.hidden = false;
    setStage(2, "Validated. These fields show what the Flask route would prepare for the order record.");
  });
  form.hidden = false;
  updateRequest();
}

if ($("#command-form")) {
  const form = $("#command-form"),
    input = $("#command");
  const resolution = $("#command-resolution"),
    output = $("#command-output");
  const terminal = $(".terminal-log"),
    lines = $("#history");
  const aliases = ["v", "val", "item", "it", "itm"];
  const helpNames = ["help", "?", "h"];
  const value = {
    name: "value",
    usage: "value <name...>",
    aliases,
    description: "Shows the value of item(s)",
  };
  const registry = new Map([value.name, ...aliases].map(key => [key, value]));
  const history = [];
  let cursor = 0,
    draft = "";
  function executeCommand() {
    const raw = input.value.trim();
    if (!raw) return;
    const [command, target, ...args] = raw.toLowerCase().split(/\s+/);
    const help = helpNames.includes(command);
    const key = help ? target : command;
    const record = registry.get(key);
    let resolved = "No registered command found";
    let result = "Try help, help value, or help val.";
    let explanation = "There’s no entry for this key. The demo covers help and value.";
    if (help && !target) {
      resolved = "help · command list";
      result =
        "help value        Show command help\nhelp val          Resolve an alias\nvalue carbonara   Prepare an item query";
      explanation = "With no argument, help lists the available commands.";
    } else if (record) {
      resolved = key === record.name ? "value · registered command" : key + " → " + record.name;
      if (help) {
        result = args.length
          ? "Usage: help <command>"
          : "Help for command 'value':\nDescription: " +
            record.description +
            "\nUsage: " +
            record.usage +
            "\nAliases: " +
            record.aliases.join(", ");
        explanation = args.length
          ? "Help takes one command name."
          : "Help reads the usage and aliases from the same metadata object for every spelling.";
      } else {
        result = target
          ? "Item query: " +
            [target, ...args].join(" ") +
            "\nThe Python CLI would query Jailbreak Changelogs here. No live data is requested in this demo."
          : "Usage: " + record.usage + "\nEnter an item name to prepare the query.";
        explanation = target
          ? "The registry resolves the callable. The remaining tokens become its arguments."
          : "The command was found, but the item name is missing.";
      }
    }
    if ($("#trace-input")) {
      $("#trace-input").textContent = raw;
      $("#trace-key").textContent = key || "All commands";
      $("#trace-name").textContent = record?.name || (help && !key ? "Command list" : "No match");
      $("#trace-explain").textContent = explanation;
    }
    const previous = document.createElement("pre");
    previous.textContent = output.textContent;
    const prompt = document.createElement("p");
    prompt.textContent = "$ " + raw;
    if (output.textContent) lines.append(previous);
    lines.append(prompt);
    while (lines.childElementCount > 40) lines.firstElementChild.remove();
    resolution.textContent = resolved;
    output.textContent = result;
    terminal.scrollTop = terminal.scrollHeight;
    if (history.at(-1) !== raw) history.push(raw);
    if (history.length > 100) history.shift();
    cursor = history.length;
    input.value = draft = "";
  }
  input.placeholder = "Type a command";
  input.addEventListener("keydown", event => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    if (cursor === history.length) draft = input.value;
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === "ArrowUp" ? -1 : 1)));
    input.value = history[cursor] ?? draft;
    input.setSelectionRange(input.value.length, input.value.length);
  });
  $("#clear-terminal").disabled = false;
  $("#clear-terminal").onclick = () => {
    lines.replaceChildren();
    resolution.textContent = "";
    output.textContent = "";
    for (const field of ["#trace-input", "#trace-key", "#trace-name"]) {
      const node = $(field);
      if (node) node.textContent = "—";
    }
    if ($("#trace-explain")) $("#trace-explain").textContent = "Enter a command to follow the lookup.";
    cursor = history.length;
    input.value = draft = "";
    input.focus();
  };
  form.querySelector("button").disabled = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    executeCommand();
  });
  document.querySelectorAll("[data-command]").forEach(button => {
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
