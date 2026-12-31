// Draws the ruler on top of the page. It stays pinned until the user drags it, clicks a tab to
// pick it up (it then moves with the mouse until the next click), or uses the keyboard shortcuts.
(() => {
  if (globalThis.__rowRuler) return globalThis.__rowRuler.start();

  let on = false;
  const ui = createRuler();
  const start = () => { if (!on) { on = true; ui.show(); } };
  globalThis.__rowRuler = { start };

  chrome.runtime.onMessage.addListener((message) => {
    if (message === "off") { on = false; ui.hide(); }
    else if (on) ui.command(message);
  });
  start();

  function createRuler() {
    const settings = { style: "band", color: "#f59e0b", height: 18, column: true };
    let x = Math.max(innerWidth / 2, innerWidth - 120), y = innerHeight / 2; // y is the middle of the ruler
    let loose = null; // what is unpinned and moving with the mouse: "row", "col" or null
    const MIN_HEIGHT = 4;

    const host = document.createElement("div");
    host.popover = "manual"; // the browser's top layer: above everything on the page
    host.style.cssText = "all:initial;position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:2147483647";
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        * { box-sizing: border-box; }
        #ruler { position: fixed; left: 0; right: 0; }
        #ruler.band { background: color-mix(in srgb, var(--c) 25%, transparent); outline: 1.5px solid var(--c); }
        #ruler.line { border-bottom: 2px solid var(--c); }
        #ruler.mask { outline: 2px solid var(--c); box-shadow: 0 0 0 200vmax #0f172a99; }
        #v { position: fixed; top: 0; bottom: 0; width: 1.5px; background: var(--c); }
        #grip, #vgrip { position: fixed; background: var(--c);
          pointer-events: auto; touch-action: none; display: grid; place-items: center; font: 14px/1 system-ui; color: #1e293b; user-select: none; }
        #grip { left: 0; width: 22px; height: 26px; margin-top: -13px; border-radius: 0 6px 6px 0; cursor: ns-resize; }
        #vgrip { top: 0; width: 26px; height: 22px; margin-left: -13px; border-radius: 0 0 6px 6px; cursor: ew-resize; }
        .loose { background: #1e293b !important; color: #fff !important; }
        .edge { position: fixed; right: 20px; width: 34px; height: 14px; display: grid; place-items: center; background: var(--c); color: #1e293b;
          font: 9px/1 system-ui; pointer-events: auto; cursor: ns-resize; touch-action: none; user-select: none; }
        #topEdge { margin-top: -14px; border-radius: 6px 6px 0 0; }
        #bottomEdge { border-radius: 0 0 6px 6px; }
        #bar { position: fixed; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 12px; padding: 7px 10px; pointer-events: auto;
          font: 13px/1.3 system-ui, sans-serif; color: #1e293b; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; box-shadow: 0 3px 14px #0003; user-select: none; }
        #move { cursor: move; touch-action: none; color: #64748b; padding: 2px; }
        label { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
        select, button { font: inherit; color: inherit; padding: 3px 8px; border: 1px solid #cbd5e1; border-radius: 5px; background: #fff; }
        button { cursor: pointer; } button:hover { background: #f1f5f9; }
        input[type=color] { width: 26px; height: 24px; padding: 1px; border: 1px solid #cbd5e1; border-radius: 5px; background: #fff; }
        input[type=range] { width: 90px; }
        :focus-visible { outline: 2px solid #1d4ed8; outline-offset: 1px; }
        #shield { position: fixed; inset: 0; pointer-events: auto; }
        #help { position: fixed; inset: 0; margin: auto; width: min(560px, calc(100vw - 32px)); height: fit-content; max-height: calc(100vh - 32px);
          overflow: auto; overscroll-behavior: contain; padding: 18px 22px 20px; pointer-events: auto; font: 14px/1.45 system-ui, sans-serif; color: #1e293b;
          background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; box-shadow: 0 10px 40px #0005; }
        #help header { display: flex; justify-content: space-between; align-items: center; }
        #help h2 { margin: 0; font-size: 18px; }
        #help h3 { margin: 16px 0 4px; font-size: 14px; }
        #help table { width: 100%; border-collapse: collapse; }
        #help td { padding: 5px 0; border-top: 1px solid #e2e8f0; vertical-align: top; }
        #help td:first-child { width: 42%; padding-right: 14px; font-weight: 600; }
        #help p { margin: 14px 0 0; color: #475569; }
        [hidden] { display: none !important; }
      </style>
      <div id="shield" hidden></div>
      <div id="ruler"></div><div id="v"></div>
      <div id="grip" title="Click to unpin or pin the ruler, or drag it">↕</div>
      <div id="vgrip" title="Click to unpin or pin the column line, or drag it">↔</div>
      <div id="topEdge" class="edge" title="Drag to move the top edge">▲</div>
      <div id="bottomEdge" class="edge" title="Drag to move the bottom edge">▼</div>
      <div id="bar">
        <span id="move" title="Drag to move this bar">⠿</span>
        <select id="style" aria-label="Ruler style"><option value="band">Highlight</option><option value="line">Underline</option><option value="mask">Dim the rest</option></select>
        <input type="color" id="color" aria-label="Ruler color">
        <label>Height <input type="range" id="height" min="4" max="80"></label>
        <label><input type="checkbox" id="vline"> Column line</label>
        <button id="helpOpen" title="Show all controls" aria-label="Show all controls" aria-expanded="false">?</button>
        <button id="close" title="Turn the ruler off (Alt+R)" aria-label="Turn the ruler off">✕</button>
      </div>
      <div id="help" role="dialog" aria-labelledby="helpTitle" hidden>
        <header><h2 id="helpTitle">Row Ruler controls</h2><button id="helpClose" aria-label="Close help">✕</button></header>
        <h3>Keyboard shortcuts</h3>
        <table>
          <tr><td data-key="_execute_action">Alt+R</td><td>Turn the ruler on or off</td></tr>
          <tr><td data-key="up">Alt+Up</td><td>Move the ruler up by its own height</td></tr>
          <tr><td data-key="down">Alt+Down</td><td>Move the ruler down by its own height</td></tr>
          <tr><td>Esc</td><td>Close this pop-up</td></tr>
        </table>
        <h3>Mouse: ruler</h3>
        <table>
          <tr><td>Drag ↕ (left edge)</td><td>Move the ruler</td></tr>
          <tr><td>Click ↕</td><td>Unpin the ruler so it follows the mouse</td></tr>
          <tr><td>Drag ▲ (right side)</td><td>Move only the top edge</td></tr>
          <tr><td>Drag ▼ (right side)</td><td>Move only the bottom edge</td></tr>
        </table>
        <h3>Mouse: column line</h3>
        <table>
          <tr><td>Drag ↔ (top)</td><td>Move the column line</td></tr>
          <tr><td>Click ↔</td><td>Unpin the column line so it follows the mouse</td></tr>
        </table>
        <h3>Mouse: control bar</h3>
        <table>
          <tr><td>Drag ⠿</td><td>Move the control bar</td></tr>
          <tr><td>Style menu</td><td>Highlight the row, underline it, or dim the rest</td></tr>
          <tr><td>Color box</td><td>Change the ruler color</td></tr>
          <tr><td>Height slider</td><td>Make the ruler thinner or taller</td></tr>
          <tr><td>Column line checkbox</td><td>Show or hide the column line</td></tr>
          <tr><td>?</td><td>Open or close this pop-up</td></tr>
          <tr><td>✕</td><td>Turn the ruler off</td></tr>
          <tr><td>Row Ruler toolbar icon</td><td>Turn the ruler on or off</td></tr>
        </table>
        <p>While the ruler or column line is unpinned, click anywhere on the page to pin it. That click won't reach the page.</p>
        <p>To change the shortcuts, open chrome://extensions/shortcuts.</p>
      </div>`;
    const $ = (id) => root.getElementById(id);
    const bar = $("bar");

    function draw() {
      const h = settings.height;
      host.style.setProperty("--c", settings.color);
      $("ruler").className = settings.style;
      $("ruler").style.top = y - h / 2 + "px";
      $("ruler").style.height = h + "px";
      $("grip").style.top = y + "px";
      $("topEdge").style.top = y - h / 2 + "px";
      $("bottomEdge").style.top = y + h / 2 + "px";
      $("grip").classList.toggle("loose", loose === "row");
      $("vgrip").classList.toggle("loose", loose === "col");
      $("v").hidden = $("vgrip").hidden = !settings.column;
      $("v").style.left = $("vgrip").style.left = x + "px";
      $("style").value = settings.style;
      $("color").value = settings.color;
      $("height").value = h;
      $("vline").checked = settings.column;
    }
    const moveTo = (ny) => { y = Math.max(0, Math.min(innerHeight, ny)); draw(); };
    const change = (patch) => {
      Object.assign(settings, patch);
      draw();
      try { chrome.storage.local.set({ settings }); } catch { /* extension was reloaded */ }
    };
    chrome.storage.local.get("settings").then((s) => { Object.assign(settings, s.settings); draw(); });

    $("style").onchange = (e) => change({ style: e.target.value });
    $("color").oninput = (e) => change({ color: e.target.value });
    $("height").oninput = (e) => change({ height: +e.target.value });
    $("vline").onchange = (e) => { if (loose === "col") setLoose(null); change({ column: e.target.checked }); };
    $("close").onclick = () => { 
      on = false;
      api.hide();
      try { chrome.runtime.sendMessage("close").catch(() => {}); } catch { /* extension was reloaded */ }
    };

    async function openHelp() {
      setLoose(null); // so the ruler doesn't move behind the pop-up
      $("help").hidden = false;
      $("help").scrollTop = 0;
      $("helpOpen").setAttribute("aria-expanded", "true");
      $("helpClose").focus();
      try {
        const keys = await chrome.runtime.sendMessage("shortcuts");
        for (const cell of root.querySelectorAll("[data-key]")) cell.textContent = keys[cell.dataset.key] || "No shortcut set";
      } catch { /* extension was reloaded: keep the default shortcuts */ }
    }
    function closeHelp() {
      if ($("help").hidden) return;
      $("help").hidden = true;
      $("helpOpen").setAttribute("aria-expanded", "false");
      $("helpOpen").focus();
    }
    $("helpOpen").onclick = () => ($("help").hidden ? openHelp() : closeHelp());
    $("helpClose").onclick = closeHelp;
    window.addEventListener("keydown", (e) => {
      if (!on || e.key !== "Escape" || $("help").hidden) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // the page shouldn't react to this Esc too
      closeHelp();
    }, true);

    // While something moves with the mouse, a see-through shield covers the page so embedded viewers
    // can't swallow the mouse.
    let dragging = false;
    const updateShield = () => {
      $("shield").hidden = !dragging && !loose;
      $("shield").style.cursor = loose === "col" ? "ew-resize" : "ns-resize";
    };
    function setLoose(what) { loose = what; updateShield(); draw(); }

    const moveCol = (nx) => { x = Math.max(0, Math.min(innerWidth, nx)); draw(); };
    $("shield").onpointermove = (e) => {
      if (loose === "row") moveTo(e.clientY);
      if (loose === "col") moveCol(e.clientX);
    };
    $("shield").onpointerdown = (e) => { e.preventDefault(); setLoose(null); };

    function draggable(el, start, move, click) {
      let from = null, downAt = null, moved = false;
      const end = () => { from = null; dragging = false; updateShield(); };
      el.onpointerdown = (e) => {
        if (e.button) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        from = start(e);
        downAt = [e.clientX, e.clientY];
        moved = false;
        dragging = true;
        updateShield();
      };
      el.onpointermove = (e) => {
        if (!from) return;
        // A few pixels of wobble still count as a click.
        if (click && !moved && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 4) return;
        moved = true;
        move(e, from);
      };
      el.onpointerup = () => {
        const clicked = from && !moved;
        end();
        if (click && clicked) click();
        else if (click) setLoose(null); // dropping it after a drag leaves it pinned
      };
      el.onpointercancel = el.onlostpointercapture = end;
    }
    draggable($("grip"), (e) => ({ dy: y - e.clientY }), (e, f) => moveTo(e.clientY + f.dy), () => setLoose(loose === "row" ? null : "row"));
    draggable($("vgrip"), (e) => ({ dx: x - e.clientX }), (e, f) => moveCol(e.clientX + f.dx), () => setLoose(loose === "col" ? null : "col"));

    // Each edge moves on its own while the opposite edge stays where it is.
    const setEdges = (top, bottom) => { y = (top + bottom) / 2; change({ height: bottom - top }); };
    const edges = () => ({ top: y - settings.height / 2, bottom: y + settings.height / 2 });
    draggable($("topEdge"), (e) => ({ ...edges(), at: e.clientY }), (e, f) =>
      setEdges(Math.max(0, Math.min(f.bottom - MIN_HEIGHT, f.top + e.clientY - f.at)), f.bottom));
    draggable($("bottomEdge"), (e) => ({ ...edges(), at: e.clientY }), (e, f) =>
      setEdges(f.top, Math.min(innerHeight, Math.max(f.top + MIN_HEIGHT, f.bottom + e.clientY - f.at))));
    draggable($("move"), (e) => { const r = bar.getBoundingClientRect(); return { dx: r.left - e.clientX, dy: r.top - e.clientY }; }, (e, f) => {
      bar.style.right = bar.style.bottom = "auto";
      bar.style.left = Math.max(0, Math.min(innerWidth - bar.offsetWidth, e.clientX + f.dx)) + "px";
      bar.style.top = Math.max(0, Math.min(innerHeight - bar.offsetHeight, e.clientY + f.dy)) + "px";
    });

    // Going full screen puts the viewer above us, so step back on top.
    document.addEventListener("fullscreenchange", () => { if (on) { api.hide(); api.show(); } });

    // Keep the ruler on screen when the window shrinks.
    window.addEventListener("resize", () => { if (on) { x = Math.min(x, innerWidth); moveTo(y); } });

    const api = {
      show() { document.documentElement.append(host); host.showPopover(); draw(); },
      hide() { closeHelp(); loose = null; dragging = false; updateShield(); host.remove(); },
      command(name) {
        if (name === "up" || name === "down") moveTo(y + (name === "up" ? -1 : 1) * settings.height);
      },
    };
    return api;
  }
})();
