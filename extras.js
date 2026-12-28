(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function read(k, d) { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k) || "{}")); } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* name, address, favicon domain, tab title */
  var DEST = {
    classroom: ["Google Classroom", "https://classroom.google.com", "classroom.google.com", "Classes"],
    gmail: ["Gmail", "https://mail.google.com", "mail.google.com", "Inbox - Gmail"],
    google: ["Google Search", "https://www.google.com", "www.google.com", "Google"],
    deltamath: ["DeltaMath", "https://www.deltamath.com", "deltamath.com", "DeltaMath"]
  };
  var ORDER = ["classroom", "gmail", "google", "deltamath"];
  function icon(d) { return "https://www.google.com/s2/favicons?domain=" + DEST[d][2] + "&sz=64"; }

  var S = read("gk-set", { panic: true, key: "p", dest: "classroom", cloak: "none" });
  function saveS() { write("gk-set", S); }
  var cur = null;       // {p, item} while a game is open
  var T = read("gk-time", {});

  /* ---------- Tab disguise ---------- */
  var titleDesc = Object.getOwnPropertyDescriptor(Document.prototype, "title");
  function applyCloak() {
    var link = document.querySelector("link[rel=icon]");
    if (link && !link.dataset.orig) { link.dataset.orig = link.href; link.dataset.otype = link.getAttribute("type") || ""; }
    if (S.cloak === "none" || !DEST[S.cloak]) {
      delete document.title;
      window.GK_CLOAK = false;
      titleDesc.set.call(document, "Gatekeeper Games");
      if (link) { link.href = link.dataset.orig; if (link.dataset.otype) link.setAttribute("type", link.dataset.otype); }
      return;
    }
    var c = DEST[S.cloak];
    window.GK_CLOAK = true;
    Object.defineProperty(document, "title", { configurable: true, get: function () { return c[3]; }, set: function () {} });
    titleDesc.set.call(document, c[3]);
    if (link) { link.removeAttribute("type"); link.href = icon(S.cloak); }
  }

  /* ---------- Panic key ---------- */
  function typing(t) {
    var n = t && t.tagName;
    return n === "INPUT" || n === "TEXTAREA" || n === "SELECT" || !!(t && t.isContentEditable);
  }
  function onKey(e) {
    if (!S.panic || !S.key || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    if (e.key && e.key.toLowerCase() === S.key) location.replace(DEST[S.dest][1]);
  }
  document.addEventListener("keydown", onKey);
  /* Same-origin games run in an iframe and swallow key events, so listen inside it too. */
  $("frame").addEventListener("load", function () {
    try {
      var d = $("frame").contentWindow.document;
      if (d && !d.__gkPanic) { d.__gkPanic = 1; d.addEventListener("keydown", onKey); }
    } catch (e) {}
  });

  /* ---------- about:blank cloak ---------- */
  function aboutBlank() {
    var w = window.open("about:blank", "_blank");
    if (!w) { msg("Pop-up blocked. Allow pop-ups for this site, then try again."); return; }
    var k = DEST[S.cloak] ? S.cloak : "classroom";
    var d = w.document;
    d.title = DEST[k][3];
    var l = d.createElement("link"); l.rel = "icon"; l.href = icon(k); d.head.appendChild(l);
    d.body.style.cssText = "margin:0;background:#000";
    var f = d.createElement("iframe");
    f.src = location.href.split("#")[0];
    f.allow = "fullscreen; autoplay; gamepad; clipboard-write";
    f.setAttribute("allowfullscreen", "");
    f.style.cssText = "border:0;width:100vw;height:100vh;display:block";
    d.body.appendChild(f);
    location.replace(DEST[S.dest][1]);
  }

  /* ---------- Save backup ---------- */
  function exportSaves() {
    var o = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); o[k] = localStorage.getItem(k); } } catch (e) {}
    var blob = new Blob([JSON.stringify({ gatekeeper: 1, saved: new Date().toISOString(), data: o })], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "gatekeeper-saves.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    msg("Saved " + Object.keys(o).length + " items to gatekeeper-saves.json.");
  }
  function importSaves(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var j = JSON.parse(r.result);
        if (!j || !j.data) throw new Error("not a Gatekeeper backup");
        var n = 0;
        Object.keys(j.data).forEach(function (k) { localStorage.setItem(k, j.data[k]); n++; });
        msg("Restored " + n + " items. Reload the page to apply them.");
      } catch (e) { msg("That file couldn't be read: " + e.message + "."); }
    };
    r.readAsText(file);
  }

  /* ---------- Play time + info panel ---------- */
  function fmt(s) { return s < 60 ? "under a minute" : s < 3600 ? Math.round(s / 60) + " min" : (s / 3600).toFixed(1) + " h"; }
  setInterval(function () {
    if (!cur || document.hidden) return;
    var k = cur.p + ":" + cur.item.id;
    T[k] = (T[k] || 0) + 5; write("gk-time", T);
  }, 5000);

  var pinfo = $("pinfo");
  function fillInfo() {
    if (!cur) return;
    var g = cur.item;
    pinfo.textContent = "";
    function add(tag, text, cls) { var n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; pinfo.appendChild(n); }
    add("h3", g.title);
    add("p", g.desc || "No description yet.");
    if (g.controls) add("p", "Controls: " + g.controls);
    add("p", "You've played " + fmt(T[cur.p + ":" + g.id] || 0) + ".", "hint");
    add("p", "Press " + (S.panic ? S.key.toUpperCase() : "your panic key") + " to leave instantly.", "hint");
  }
  $("info-btn").addEventListener("click", function () { fillInfo(); pinfo.hidden = !pinfo.hidden; });
  document.addEventListener("gk:open", function (e) {
    cur = e.detail; pinfo.hidden = true;
    $("pl-ctl").textContent = cur.item.controls ? "Controls: " + cur.item.controls : "";
  });
  document.addEventListener("gk:close", function () { cur = null; pinfo.hidden = true; });

  /* ---------- Share ---------- */
  var shareBtn = $("share-btn");
  shareBtn.addEventListener("click", function () {
    var u = location.href, t = cur ? cur.item.title : "Gatekeeper Games";
    function done(x) { shareBtn.textContent = x; setTimeout(function () { shareBtn.textContent = "Share"; }, 1600); }
    if (navigator.share) { navigator.share({ title: t, url: u }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { done("Copied!"); }, function () { window.prompt("Copy this link", u); });
    else window.prompt("Copy this link", u);
  });

  /* ---------- Announcement: shown once per device ---------- */
  document.addEventListener("gk:ready", function (e) {
    var a = e.detail.announcement, b = $("banner");
    if (!a || !a.id) return;
    var seen = null;
    try { seen = localStorage.getItem("gk-seen"); } catch (x) {}
    if (seen === a.id) return;
    try { localStorage.setItem("gk-seen", a.id); } catch (x) {}
    $("banner-text").textContent = a.text;
    b.hidden = false;
  });
  $("banner-x").addEventListener("click", function () { $("banner").hidden = true; });

  /* ---------- Keyboard navigation in the grids ---------- */
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k.indexOf("Arrow") !== 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && t.type === "search" && k === "ArrowDown") {
      var first = t.closest(".window").querySelector(".card");
      if (first) { e.preventDefault(); first.focus(); }
      return;
    }
    var c = t && t.closest && t.closest(".card");
    if (!c) return;
    var cards = [].slice.call(c.closest(".grid").querySelectorAll(".card")), i = cards.indexOf(c), n = null;
    if (k === "ArrowRight") n = cards[i + 1];
    else if (k === "ArrowLeft") n = cards[i - 1];
    else {
      var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = 1e9;
      cards.forEach(function (o) {
        var q = o.getBoundingClientRect(), dy = q.top + q.height / 2 - cy;
        if (k === "ArrowDown" ? dy < 5 : dy > -5) return;
        var s = Math.abs(dy) + Math.abs(q.left + q.width / 2 - cx) * 2;
        if (s < best) { best = s; n = o; }
      });
    }
    if (n) { e.preventDefault(); n.focus(); }
  });

  /* ---------- Settings page ---------- */
  function msg(t) { var m = $("set-msg"); if (m) m.textContent = t; }
  function opts(sel, none) {
    return (none ? '<option value="none">' + none + "</option>" : "") +
      ORDER.map(function (k) { return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + DEST[k][0] + "</option>"; }).join("");
  }
  function render() {
    var box = $("settings-body");
    box.innerHTML =
      '<h2 class="set-h">Settings</h2><p class="hint" id="set-msg" aria-live="polite"></p>' +
      '<section class="set-group"><h3>Appearance</h3><div class="set-row" id="set-themes"></div>' +
      '<div class="set-row"><button type="button" class="pill" id="set-cursor">Cursor options</button></div></section>' +
      '<section class="set-group"><h3>Panic key</h3>' +
      '<div class="set-row"><label><input type="checkbox" id="set-panic"' + (S.panic ? " checked" : "") + '> Turn on</label>' +
      '<label>Key <input class="sel key" id="set-key" maxlength="1" value="' + S.key.toUpperCase() + '" autocomplete="off"></label>' +
      '<label>Go to <select class="sel" id="set-dest">' + opts(S.dest) + "</select></label></div>" +
      '<p class="hint">Press the key anywhere on the site (not while typing in a box). It works inside most games too, but if a game uses that key, pick a different one.</p></section>' +
      '<section class="set-group"><h3>Tab disguise</h3>' +
      '<div class="set-row"><label>Look like <select class="sel" id="set-cloak">' + opts(S.cloak, "Nothing (normal)") + "</select></label>" +
      '<button type="button" class="pill" id="set-blank">Open in about:blank</button></div>' +
      '<p class="hint">Changes the tab title and icon. "Open in about:blank" runs the site inside a blank tab and sends this tab to your panic destination. Pop-ups must be allowed.</p></section>' +
      '<section class="set-group"><h3>Saves</h3><div class="set-row">' +
      '<button type="button" class="pill" id="set-export">Export saves and profile</button>' +
      '<button type="button" class="pill" id="set-import">Import saves and profile</button><input type="file" id="set-file" accept="application/json,.json" hidden></div>' +
      '<p class="hint">Backs up your profile, favorites, settings, and game progress stored in this browser (most games save this way). Some games keep saves elsewhere and won\'t be included.</p></section>' +
      '<section class="set-group"><h3>Play time</h3><p id="set-total"></p><ul class="set-list" id="set-list"></ul>' +
      '<div class="set-row"><button type="button" class="pill" id="set-reset">Reset play time</button></div></section>';

    var themeRow = $("set-themes"), curTheme = document.documentElement.getAttribute("data-theme") || "terminal";
    [].forEach.call(document.querySelectorAll(".theme-opt"), function (o) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pill"; b.textContent = o.querySelector("b").textContent;
      b.setAttribute("aria-pressed", String(o.dataset.theme === curTheme));
      b.addEventListener("click", function () { o.click(); render(); });
      themeRow.appendChild(b);
    });
    $("set-cursor").addEventListener("click", function () { var c = $("cur-btn"); if (c) c.click(); });
    $("set-panic").addEventListener("change", function (e) { S.panic = e.target.checked; saveS(); });
    $("set-key").addEventListener("keydown", function (e) {
      if (e.key.length === 1 && /\S/.test(e.key)) { e.preventDefault(); S.key = e.key.toLowerCase(); e.target.value = e.key.toUpperCase(); saveS(); msg("Panic key set to " + e.key.toUpperCase() + "."); }
    });
    $("set-dest").addEventListener("change", function (e) { S.dest = e.target.value; saveS(); });
    $("set-cloak").addEventListener("change", function (e) { S.cloak = e.target.value; saveS(); applyCloak(); });
    $("set-blank").addEventListener("click", aboutBlank);
    $("set-export").addEventListener("click", exportSaves);
    $("set-import").addEventListener("click", function () { $("set-file").click(); });
    $("set-file").addEventListener("change", function (e) { if (e.target.files[0]) importSaves(e.target.files[0]); });

    var keys = Object.keys(T).sort(function (a, b) { return T[b] - T[a]; }), total = 0;
    keys.forEach(function (k) { total += T[k]; });
    $("set-total").textContent = keys.length ? "Total: " + fmt(total) + " across " + keys.length + " games." : "Nothing played yet.";
    var data = (window.GK && window.GK.data) || { games: [], eagler: [] }, list = $("set-list");
    keys.slice(0, 5).forEach(function (k) {
      var id = k.slice(2), g = (k.charAt(0) === "e" ? data.eagler : data.games).filter(function (x) { return x.id === id; })[0];
      var li = document.createElement("li"); li.textContent = (g ? g.title : id) + ": " + fmt(T[k]); list.appendChild(li);
    });
    $("set-reset").addEventListener("click", function () { T = {}; write("gk-time", T); render(); msg("Play time reset."); });
  }

  window.GK = window.GK || {};
  window.GK.renderSettings = render;
  document.addEventListener("gk:ready", function (e) { window.GK.data = e.detail; });
  applyCloak();
})();
