/* Everything added on top of the original site, in one file */
/* Recently played: the last 5 games, saved in this browser */
(function () {
  "use strict";
  var KEY = "gk-recent", games = [], row = null;
  function read() {
    try { var a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function render() {
    var grid = document.getElementById("g-grid");
    if (!row) {
      row = document.createElement("div");
      row.className = "recent";
      grid.parentNode.insertBefore(row, grid.parentNode.firstChild);
    }
    row.textContent = "";
    var list = read().map(function (id) {
      return games.filter(function (g) { return g.id === id; })[0];
    }).filter(Boolean);
    row.hidden = !list.length;
    if (!list.length) return;
    var h = document.createElement("h2");
    h.textContent = "Recently played";
    row.appendChild(h);
    list.forEach(function (g) {
      var a = document.createElement("a");
      a.className = "pill";
      a.href = "#/play/" + encodeURIComponent(g.id);
      a.textContent = g.title;
      row.appendChild(a);
    });
  }
  document.addEventListener("gk:ready", function (e) { games = e.detail.games; render(); });
  document.addEventListener("gk:open", function (e) {
    if (e.detail.p !== "g") return;
    var id = e.detail.item.id;
    var a = read().filter(function (x) { return x !== id; });
    a.unshift(id);
    try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 5))); } catch (x) {}
    render();
  });
})();

/* Glass shine that follows the mouse across a card */
document.addEventListener("pointermove", function (e) {
  var c = e.target.closest && e.target.closest(".card");
  if (!c) return;
  var r = c.getBoundingClientRect();
  c.style.setProperty("--mx", e.clientX - r.left + "px");
  c.style.setProperty("--my", e.clientY - r.top + "px");
});

/* Liquid glass slider, saved in this browser */
(function () {
  "use strict";
  var box = document.createElement("label"), input = document.createElement("input");
  box.className = "glass-box";
  box.appendChild(document.createTextNode("Glass"));
  input.type = "range"; input.min = 0; input.max = 100;
  var saved = null;
  try { saved = localStorage.getItem("gk-glass"); } catch (e) {}
  input.value = saved === null ? 60 : saved;
  function apply() {
    var v = +input.value, s = document.documentElement.style;
    s.setProperty("--glass-blur", Math.round(v * .3) + "px");
    s.setProperty("--glass-fill", Math.round(100 - v * .9) + "%");
  }
  input.addEventListener("input", function () {
    apply();
    try { localStorage.setItem("gk-glass", input.value); } catch (e) {}
  });
  box.appendChild(input);
  apply();

  /* Put the glass slider and cursor panel inside Settings > Appearance.
     Settings rebuilds itself, so add them again whenever that happens. */
  var body = document.getElementById("settings-body");
  function place() {
    var row = document.getElementById("set-themes");
    if (!row) return;
    var group = row.parentNode, menu = window.GK_CURSOR_MENU;
    var old = document.getElementById("set-cursor");
    if (old) old.parentNode.remove();
    if (!group.contains(box)) group.appendChild(box);
    if (menu && !group.contains(menu)) { menu.classList.add("inline"); group.appendChild(menu); }
  }
  if (body) {
    new MutationObserver(place).observe(body, { childList: true, subtree: true });
    window.addEventListener("load", place);
  }

  var top = document.createElement("button");
  top.type = "button"; top.className = "pill to-top"; top.textContent = "\u2191 Top"; top.hidden = true;
  top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(top);
  window.addEventListener("scroll", function () { top.hidden = window.scrollY < 400; }, { passive: true });
})();

/* Ripple where a button is pressed */
document.addEventListener("pointerdown", function (e) {
  var b = e.target.closest && e.target.closest(".pill, .tab, .theme-btn, .card");
  if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var r = b.getBoundingClientRect(), d = document.createElement("i"), size = Math.max(r.width, r.height) * 2;
  d.className = "ripple";
  d.style.cssText = "width:" + size + "px;height:" + size + "px";
  var box = document.createElement("span");
  box.className = "ripple-box";
  box.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;border-radius:" + getComputedStyle(b).borderRadius;
  d.style.left = e.clientX - r.left - size / 2 + "px";
  d.style.top = e.clientY - r.top - size / 2 + "px";
  box.appendChild(d);
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 600);
});

/* Opening a game: it opens in a circle from where you clicked */
document.addEventListener("click", function (e) {
  var s = document.documentElement.style;
  if (!e.detail) { s.removeProperty("--cx"); s.removeProperty("--cy"); return; }
  s.setProperty("--cx", e.clientX + "px");
  s.setProperty("--cy", e.clientY + "px");
}, true);

/* Settings > Appearance: switch animations off */
(function () {
  "use strict";
  var root = document.documentElement, off = false;
  try { off = localStorage.getItem("gk-noanim") === "1"; } catch (e) {}
  root.classList.toggle("no-anim", off);
  var label = document.createElement("label"), check = document.createElement("input");
  label.style.cssText = "display:flex;gap:8px;margin-top:12px";
  check.type = "checkbox";
  check.checked = !off;
  check.addEventListener("change", function () {
    root.classList.toggle("no-anim", !check.checked);
    try { localStorage.setItem("gk-noanim", check.checked ? "0" : "1"); } catch (e) {}
  });
  label.appendChild(check);
  label.appendChild(document.createTextNode("Animations"));
  var body = document.getElementById("settings-body");
  if (!body) return;
  new MutationObserver(function () {
    var row = document.getElementById("set-themes");
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
  }).observe(body, { childList: true, subtree: true });
})();

/* Liquid glass: bend whatever is behind the edges of the header (Chrome and Edge) */
(function () {
  "use strict";
  var top = document.querySelector(".top");
  if (!top || !navigator.userAgentData || !window.ResizeObserver) return;
  var holder = document.createElement("div");
  holder.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' +
    '<filter id="lg-bend" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    '<feImage result="map" preserveAspectRatio="none" x="0" y="0"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="map" scale="60" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
  document.body.appendChild(holder);
  var img = holder.querySelector("feImage");
  function draw() {
    var w = top.offsetWidth, h = top.offsetHeight;
    if (!w || !h) return;
    var c = document.createElement("canvas"), rad = Math.min(40, h / 2), bezel = 22;
    c.width = w; c.height = h;
    var ctx = c.getContext("2d"), data = ctx.createImageData(w, h), p = data.data;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        /* distance and direction to the nearest rounded edge */
        var dx = x - Math.max(rad, Math.min(w - rad, x)), dy = y - Math.max(rad, Math.min(h - rad, y));
        var len = Math.sqrt(dx * dx + dy * dy), depth = rad - len;
        var push = Math.pow(Math.max(0, 1 - depth / bezel), 2), i = (y * w + x) * 4;
        p[i] = 128 - (len ? dx / len : 0) * push * 127;
        p[i + 1] = 128 - (len ? dy / len : 0) * push * 127;
        p[i + 2] = 128; p[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    img.setAttribute("width", w);
    img.setAttribute("height", h);
    img.setAttribute("href", c.toDataURL());
    top.classList.add("bend");
  }
  new ResizeObserver(draw).observe(top);
})();

/* Glass bubble that slides to the current menu item */
(function () {
  "use strict";
  var nav = document.querySelector(".nav");
  if (!nav) return;
  var bubble = document.createElement("span");
  bubble.className = "glider";
  nav.appendChild(bubble);
  function move(a) {
    a = a || nav.querySelector('a[aria-current="page"]');
    bubble.style.opacity = a ? 1 : 0;
    if (!a) return;
    bubble.style.width = a.offsetWidth + "px";
    bubble.style.height = a.offsetHeight + "px";
    bubble.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
  }
  nav.addEventListener("pointerover", function (e) { if (e.target.tagName === "A") move(e.target); });
  nav.addEventListener("pointerleave", function () { move(); });
  new MutationObserver(function () { move(); }).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  window.addEventListener("load", function () { move(); });
  window.addEventListener("resize", function () { move(); });
})();


/* Glass clock: analog face, digital time, date and a day-progress bar */
document.addEventListener("gk:ready", function () {
  "use strict";
  var grid = document.getElementById("g-grid");
  if (document.querySelector(".gclock")) return;
  var box = document.createElement("div");
  box.className = "gclock";
  var ticks = "";
  for (var i = 0; i < 12; i++) ticks += '<line x1="50" y1="7" x2="50" y2="' + (i % 3 ? 11 : 15) + '" transform="rotate(' + i * 30 + ' 50 50)"/>';
  box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/>' + ticks +
    '<line class="hh" x1="50" y1="50" x2="50" y2="27"/><line class="mh" x1="50" y1="50" x2="50" y2="17"/>' +
    '<line class="sh" x1="50" y1="58" x2="50" y2="13"/><circle class="pin" cx="50" cy="50" r="3"/></svg>' +
    '<div class="gc-main"><div class="gc-hello"></div><div class="gc-time"><b></b><span></span></div></div>' +
    '<div class="gc-side"><div class="gc-day"></div><div class="gc-date"></div><div class="gc-bar"><i></i></div><small></small></div>';
  grid.parentNode.insertBefore(box, grid.parentNode.firstChild);
  function q(s) { return box.querySelector(s); }
  function turn(s, deg) { q(s).setAttribute("transform", "rotate(" + deg + " 50 50)"); }
  function tick() {
    var d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
    turn(".hh", (h % 12) * 30 + m / 2);
    turn(".mh", m * 6 + s / 10);
    turn(".sh", s * 6);
    q(".gc-hello").textContent = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    var parts = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).split(/\s/);
    q(".gc-time b").textContent = parts[0];
    q(".gc-time span").textContent = (s < 10 ? "0" : "") + s + " " + (parts[1] || "");
    q(".gc-day").textContent = d.toLocaleDateString("en-US", { weekday: "long" });
    q(".gc-date").textContent = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    var done = (h * 3600 + m * 60 + s) / 864;
    q(".gc-bar i").style.width = done + "%";
    q(".gc-side small").textContent = Math.floor(done) + "% of today gone";
  }
  tick();
  setInterval(tick, 1000);
});

/* Stars burst out when you favourite a game */
document.addEventListener("click", function (e) {
  var f = e.target.closest && e.target.closest(".fav");
  if (!f || document.documentElement.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (f.getAttribute("aria-pressed") === "true") return;
  var r = f.getBoundingClientRect();
  for (var i = 0; i < 8; i++) {
    var s = document.createElement("span"), a = i * Math.PI / 4;
    s.className = "burst";
    s.textContent = "\u2605";
    s.style.left = r.left + r.width / 2 - 8 + "px";
    s.style.top = r.top + r.height / 2 - 10 + "px";
    document.body.appendChild(s);
    if (s.animate) s.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + Math.cos(a) * 46 + "px," + Math.sin(a) * 46 + "px) scale(.3)", opacity: 0 }], { duration: 600, easing: "ease-out", fill: "forwards" });
    setTimeout(s.remove.bind(s), 620);
  }
}, true);

/* Press R on the Games page to open a random game */
document.addEventListener("keydown", function (e) {
  var t = e.target, button = document.getElementById("g-random"), view = document.getElementById("games-view");
  if (e.key.toLowerCase() !== "r" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || !button || !view || view.hidden || document.body.classList.contains("playing")) return;
  button.click();
});

/* In a game, the site header and the game bar become one glass bar.
   Every button remembers where it was and slides to where it is going. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), bar = document.querySelector(".pbar");
  if (!top || !bar) return;
  var brand = top.querySelector(".brand"), nav = top.querySelector(".nav"), tools = top.querySelector(".tools");
  if (!brand || !nav || !tools) return;
  var home = brand.parentNode, joined = false, before = null, timer = 0;
  var TIME = 650, EASE = "cubic-bezier(.45,0,.15,1)";
  function items() {
    var shared = [brand].concat([].slice.call(nav.querySelectorAll("a")), [tools]);
    var own = ["#back", "#ptitle", "#info-btn", "#share-btn", "#reload", "#newtab", "#fs"].map(function (s) { return bar.querySelector(s); });
    return { shared: shared, own: own.filter(Boolean) };
  }
  function box(el) { return el.getBoundingClientRect(); }
  /* note where everything is just before the page changes */
  function remember() {
    var shell = joined ? bar : top, all = items();
    if (!box(shell).width) return;
    before = { shell: box(shell), at: all.shared.map(box) };
    clearTimeout(timer);
    timer = setTimeout(function () { before = null; }, 1500);
  }
  window.addEventListener("hashchange", remember);
  function still() {
    return document.documentElement.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion: reduce)").matches || !bar.animate;
  }
  /* a glass capsule that stretches from the old bar shape to the new one */
  function morph(from, to) {
    var g = document.createElement("div");
    g.className = "morph";
    document.body.appendChild(g);
    function frame(r) { return { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }; }
    g.animate([frame(from), frame(to)], { duration: TIME, easing: EASE, fill: "forwards" });
    return g;
  }
  function slide(playing) {
    /* newer browsers animate this with a view transition instead */
    if (document.documentElement.classList.contains("vt") || !before || still()) return;
    var shell = playing ? bar : top, all = items(), to = box(shell), g = morph(before.shell, to);
    shell.classList.add("morphing");
    all.shared.forEach(function (el, i) {
      var now = box(el), old = before.at[i];
      if (!old || !old.width || !now.width) return;
      el.animate([{ transform: "translate(" + (old.left - now.left) + "px," + (old.top + old.height / 2 - now.top - now.height / 2) + "px)" }, { transform: "none" }],
        { duration: TIME, delay: i * 18, easing: EASE, fill: "backwards" });
    });
    if (playing) all.own.forEach(function (el, i) {
      var r = box(el), dir = r.left + r.width / 2 < innerWidth / 2 ? -1 : 1;
      el.animate([{ transform: "translateX(" + dir * 90 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 500, delay: 180 + i * 45, easing: EASE, fill: "backwards" });
    });
    setTimeout(function () { g.remove(); shell.classList.remove("morphing"); }, TIME + 140);
  }
  function sync() {
    var playing = document.body.classList.contains("playing");
    if (playing === joined) return;
    joined = playing;
    if (playing) {
      var title = document.getElementById("ptitle");
      bar.insertBefore(brand, bar.firstChild);
      bar.appendChild(tools);
    } else {
      home.insertBefore(brand, nav);
      home.appendChild(tools);
      window.scrollTo(0, 0);
    }
    window.dispatchEvent(new Event("resize"));
    slide(playing);
    before = null;
  }
  /* matching names let the browser glide each piece from old spot to new */
  function name(el, n) { if (el) el.style.viewTransitionName = n; }
  name(top, "gk-bar"); name(bar, "gk-bar"); name(brand.querySelector(".mark"), "gk-logo"); name(tools, "gk-theme");
  name(brand.querySelector("span:not(.mark)"), "gk-title");
  [].forEach.call(nav.querySelectorAll("a"), function (a, i) { name(a, "gk-nav" + i); });
  ["#back", "#ptitle", "#info-btn", "#share-btn", "#reload", "#fs"].forEach(function (s, i) { name(bar.querySelector(s), "gk-own" + i); });
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  sync();
})();


/* Cards tilt toward the mouse */
document.addEventListener("pointermove", function (e) {
  var c = e.target.closest && e.target.closest(".card");
  if (!c || e.pointerType !== "mouse" || document.documentElement.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  c.style.transform = "perspective(700px) translateY(-5px) rotateX(" + (-y * 9) + "deg) rotateY(" + (x * 9) + "deg)";
  if (!c.dataset.tilt) {
    c.dataset.tilt = "1";
    c.addEventListener("pointerleave", function () { c.style.transform = ""; });
  }
});

/* Soft glass clicks, off unless switched on in Settings */
(function () {
  "use strict";
  var on = false, audio = null, body = document.getElementById("settings-body");
  try { on = localStorage.getItem("gk-sound") === "1"; } catch (e) {}
  document.addEventListener("pointerdown", function (e) {
    if (!on || !e.target.closest || !e.target.closest("button, a")) return;
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    audio = audio || new A();
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.setValueAtTime(1500, t);
    o.frequency.exponentialRampToValueAtTime(700, t + .08);
    g.gain.setValueAtTime(.06, t);
    g.gain.exponentialRampToValueAtTime(.001, t + .12);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + .13);
  });
  if (!body) return;
  var label = document.createElement("label"), check = document.createElement("input");
  label.style.cssText = "display:flex;gap:8px;margin-top:12px";
  check.type = "checkbox"; check.checked = on;
  check.addEventListener("change", function () {
    on = check.checked;
    try { localStorage.setItem("gk-sound", on ? "1" : "0"); } catch (e) {}
  });
  label.appendChild(check);
  label.appendChild(document.createTextNode("Click sounds"));
  new MutationObserver(function () {
    var row = document.getElementById("set-themes");
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
  }).observe(body, { childList: true, subtree: true });
})();

/* Settings layout: a side menu that shows one panel at a time.
   It only hides and shows things, so the existing controls keep working. */
(function () {
  "use strict";
  var body = document.getElementById("settings-body");
  if (!body) return;
  var views = [["themes", "Themes"], ["effects", "Effects"], ["cursor", "Cursor"], ["panic", "Panic key"],
    ["disguise", "Tab disguise"], ["saves", "Saves"], ["time", "Play time"]];
  var current = "themes";
  var menu = document.createElement("nav");
  menu.className = "set-menu";
  menu.setAttribute("aria-label", "Settings sections");
  function show(key) {
    current = key;
    body.setAttribute("data-view", key);
    [].forEach.call(menu.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.key === key)); });
  }
  views.forEach(function (v) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pill"; b.dataset.key = v[0]; b.textContent = v[1];
    b.addEventListener("click", function () { show(v[0]); });
    menu.appendChild(b);
  });
  function build() {
    var groups = body.querySelectorAll(".set-group");
    if (!groups.length) return;
    if (!body.contains(menu)) body.insertBefore(menu, groups[0]);
    ["look", "panic", "disguise", "saves", "time"].forEach(function (name, i) { if (groups[i]) groups[i].dataset.group = name; });
    [].forEach.call(document.querySelectorAll("#set-themes button"), function (b) {
      var option = [].filter.call(document.querySelectorAll(".theme-opt"), function (o) { return o.querySelector("b").textContent === b.textContent; })[0];
      if (option) b.style.setProperty("--sw", option.style.getPropertyValue("--c"));
    });
    show(current);
  }
  new MutationObserver(build).observe(body, { childList: true, subtree: true });
  window.addEventListener("load", build);
})();

/* Quick search: Ctrl+K (or Cmd+K) jumps to any game or page */
(function () {
  "use strict";
  var games = [];
  var wrap = document.createElement("div"), panel = document.createElement("div"), input = document.createElement("input"), list = document.createElement("div");
  wrap.className = "palette"; wrap.hidden = true;
  panel.className = "palette-box";
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Quick search");
  input.type = "search"; input.placeholder = "Jump to a game or page..."; input.setAttribute("aria-label", "Jump to a game or page");
  panel.appendChild(input); panel.appendChild(list); wrap.appendChild(panel); document.body.appendChild(wrap);
  var pages = [["Games", "#/"], ["Eagler Hub", "#/eagler"], ["Settings", "#/settings"], ["HTML Viewer", "viewer.html"]];
  function fill() {
    var q = input.value.trim().toLowerCase();
    var all = games.map(function (g) { return [g.title, "#/play/" + encodeURIComponent(g.id)]; }).concat(pages);
    list.textContent = "";
    all.filter(function (x) { return x[0].toLowerCase().indexOf(q) > -1; }).slice(0, 7).forEach(function (x) {
      var a = document.createElement("a");
      a.className = "pill"; a.href = x[1]; a.textContent = x[0];
      a.addEventListener("click", close);
      list.appendChild(a);
    });
    if (!list.children.length) list.textContent = "Nothing found.";
  }
  input.addEventListener("input", fill);
  function open() { wrap.hidden = false; input.value = ""; fill(); input.focus(); }
  function close() { wrap.hidden = true; }
  document.addEventListener("gk:ready", function (e) { games = e.detail.games; });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (wrap.hidden) open(); else close(); return; }
    if (wrap.hidden) return;
    /* keep typing in the box from reaching the site's other shortcuts */
    e.stopPropagation();
    if (e.key === "Escape") close();
    if (e.key === "Enter" && e.target === input && list.firstElementChild && list.firstElementChild.click) list.firstElementChild.click();
  }, true);
  wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
  var dock = document.querySelector(".dock");
  if (dock) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pill"; b.textContent = "Search"; b.title = "Ctrl+K";
    b.addEventListener("click", open);
    dock.insertBefore(b, dock.firstChild);
  }
})();

/* Small glass pop-up when a favourite changes */
document.addEventListener("click", function (e) {
  var f = e.target.closest && e.target.closest(".fav");
  if (!f) return;
  var adding = f.getAttribute("aria-pressed") !== "true";
  var old = document.querySelector(".toast");
  if (old) old.remove();
  var t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status");
  t.textContent = adding ? "\u2605 Added to favorites" : "Removed from favorites";
  document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, 2200);
}, true);

/* Game details when you point at or tab to a card */
(function () {
  "use strict";
  var games = {}, tip = document.createElement("div"), timer = 0;
  tip.className = "tip"; tip.hidden = true; tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);
  document.addEventListener("gk:ready", function (e) {
    e.detail.games.concat(e.detail.eagler || []).forEach(function (g) { games[g.title] = g; });
  });
  function hide() { clearTimeout(timer); tip.hidden = true; }
  function add(tag, text) { var n = document.createElement(tag); n.textContent = text; tip.appendChild(n); }
  function show(card) {
    var name = card.querySelector(".name"), g = name && games[name.textContent];
    if (!g) return;
    tip.textContent = "";
    add("b", g.title);
    add("p", g.description || g.desc || "A " + (g.category || "browser").toLowerCase() + " game.");
    add("small", g.controls ? "Controls: " + g.controls : "Controls aren\u2019t listed for this game.");
    tip.hidden = false;
    var r = card.getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)) + "px";
    tip.style.top = (r.top > t.height + 100 ? r.top - t.height - 10 : r.bottom + 10) + "px";
  }
  function enter(e) {
    var card = e.target.closest && e.target.closest("button.card");
    if (!card || card.contains(e.relatedTarget)) return;
    hide();
    timer = setTimeout(function () { show(card); }, 350);
  }
  document.addEventListener("pointerover", enter);
  document.addEventListener("focusin", enter);
  document.addEventListener("pointerout", function (e) {
    var card = e.target.closest && e.target.closest("button.card");
    if (card && !card.contains(e.relatedTarget)) hide();
  });
  ["focusout", "click", "scroll", "keydown"].forEach(function (n) { document.addEventListener(n, hide, true); });
  window.addEventListener("hashchange", hide);
})();

/* Friendlier screen when a game is missing */
(function () {
  "use strict";
  var box = document.getElementById("perr");
  if (!box) return;
  box.querySelector("b").textContent = "This game didn\u2019t load";
  var row = document.createElement("div");
  row.className = "drop-row";
  function add(text, run) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pill"; b.textContent = text;
    b.addEventListener("click", run);
    row.appendChild(b);
  }
  add("Retry", function () { location.reload(); });
  add("Back to games", function () { document.getElementById("back").click(); });
  box.appendChild(row);
})();

/* Continue playing: a large card for the last game you opened */
(function () {
  "use strict";
  var games = [], card = null;
  function render() {
    var grid = document.getElementById("g-grid"), id = null;
    try { id = JSON.parse(localStorage.getItem("gk-recent"))[0]; } catch (e) {}
    var g = games.filter(function (x) { return x.id === id; })[0];
    if (card) card.remove();
    card = null;
    if (!g) return;
    card = document.createElement("a");
    card.className = "resume";
    card.href = "#/play/" + encodeURIComponent(g.id);
    var art = document.createElement("span"), text = document.createElement("span"), go = document.createElement("span");
    art.className = "resume-art"; art.textContent = g.icon || "\uD83C\uDFAE";
    if (g.thumb) {
      var img = document.createElement("img");
      img.alt = ""; img.src = g.thumb;
      img.onload = function () { art.textContent = ""; art.appendChild(img); };
    }
    var small = document.createElement("small"), name = document.createElement("b");
    small.textContent = "Continue playing"; name.textContent = g.title;
    text.className = "resume-text"; text.appendChild(small); text.appendChild(name);
    go.className = "pill"; go.textContent = "\u25B6 Play";
    card.appendChild(art); card.appendChild(text); card.appendChild(go);
    var row = grid.parentNode.querySelector(".recent");
    if (row) {
      row.insertBefore(card, row.firstChild);
      [].forEach.call(row.querySelectorAll("a.pill"), function (a) { if (a.textContent === g.title) a.hidden = true; });
    } else grid.parentNode.insertBefore(card, grid);
  }
  document.addEventListener("gk:ready", function (e) { games = e.detail.games; setTimeout(render, 0); });
  window.addEventListener("hashchange", function () { setTimeout(render, 0); });
})();

/* Guided tour: shown on the first visit, and again from Settings > Effects */
(function () {
  "use strict";
  var steps = [
    ["#games-view input[type=search]", "Search", "Type to find a game, or press Ctrl+K for quick search."],
    ["#games-view .tabs", "Favorites", "Star a game to keep it here. Right-click a card for more options."],
    [".info", "Game info", "The i button flips a card to show details and a Play button. In a game you can pause or go fullscreen."],
    ["#g-random + .pill", "Surprise me", "Spin for a random game, or switch between grid and list beside it."],
    [".avatar", "Your profile", "Pick a nickname and avatar, and see your play time."],
    [".avatar + button", "What\u2019s new", "Each version\u2019s changes are listed here."],
    ["#theme-btn", "Themes", "Change the colours of the whole site."],
    ["#nav-settings", "Settings", "Seasons, glass, potato graphics, cursor, sounds, saves and reset."]
  ];
  var i = 0, shade = null, box = null, spot = null;
  function end() {
    if (!shade) return;
    shade.remove(); shade = null;
    try { localStorage.setItem("gk-tour-3", "1"); } catch (e) {}
  }
  function show() {
    var el = document.querySelector(steps[i][0]);
    if (el && el.tagName === "INPUT") el = el.parentNode;
    if (!el) return end();
    /* bring the item to the middle of the screen, straight away */
    var first = el.getBoundingClientRect();
    if (!el.closest(".top")) window.scrollTo({ top: window.scrollY + first.top - (innerHeight - first.height) / 2, behavior: "instant" });
    var r = el.getBoundingClientRect();
    spot.style.cssText = "left:" + (r.left - 6) + "px;top:" + (r.top - 6) + "px;width:" + (r.width + 12) + "px;height:" + (r.height + 12) + "px";
    box.querySelector("b").textContent = steps[i][1] + " (" + (i + 1) + " of " + steps.length + ")";
    box.querySelector("p").textContent = steps[i][2];
    box.querySelector(".next").textContent = i === steps.length - 1 ? "Done" : "Next";
    box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop");
    /* below the item if it fits, otherwise above, and always on screen */
    var w = box.offsetWidth, h = box.offsetHeight;
    var top = r.bottom + 16;
    if (top + h > innerHeight - 12) top = r.top - h - 16;
    box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + "px";
    box.style.top = Math.max(12, Math.min(innerHeight - h - 12, top)) + "px";
    box.querySelector(".next").focus();
  }
  function start() {
    end();
    window.scrollTo(0, 0);
    i = 0;
    shade = document.createElement("div");
    shade.className = "tour";
    shade.innerHTML = '<div class="tour-spot"></div><div class="tour-box" role="dialog" aria-label="Site tour"><b></b><p></p>' +
      '<div class="drop-row"><button type="button" class="pill next"></button><button type="button" class="pill skip">Skip</button></div></div>';
    document.body.appendChild(shade);
    spot = shade.firstChild; box = shade.lastChild;
    spot.style.cssText = "left:50%;top:50%;width:0;height:0";
    box.querySelector(".skip").addEventListener("click", end);
    box.querySelector(".next").addEventListener("click", function () { if (++i < steps.length) show(); else end(); });
    show();
  }
  document.addEventListener("keydown", function (e) { if (shade && e.key === "Escape") end(); });
  window.addEventListener("hashchange", end);
  window.addEventListener("resize", function () { if (shade) show(); });
  document.addEventListener("gk:ready", function () {
    var seen = false;
    try { seen = localStorage.getItem("gk-tour-3") === "1"; } catch (e) {}
    if (!seen && (location.hash === "" || location.hash === "#/")) setTimeout(start, 700);
  });
  var body = document.getElementById("settings-body");
  if (!body) return;
  var label = document.createElement("label"), again = document.createElement("button");
  again.type = "button"; again.className = "pill"; again.textContent = "Replay the tour";
  again.addEventListener("click", function () { location.hash = "#/"; setTimeout(start, 700); });
  label.appendChild(again);
  new MutationObserver(function () {
    var row = document.getElementById("set-themes");
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
  }).observe(body, { childList: true, subtree: true });
})();

/* Profile, Surprise me, view options, arrow keys, What's new */
(function () {
  "use strict";
  var games = [];
  function $(s) { return document.querySelector(s); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function btn(text, run, cls) { var b = el("button", cls || "pill", text); b.type = "button"; b.addEventListener("click", run); return b; }
  var still = function () { return document.documentElement.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion: reduce)").matches; };

  /* one pop-up used by the profile, spinner and updates */
  var shade = el("div", "modal"), box = el("div", "modal-box"), spinTimer = 0, opener = null;
  shade.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
  shade.appendChild(box); document.body.appendChild(shade);
  function close() { clearTimeout(spinTimer); shade.hidden = true; if (opener) opener.focus(); }
  function open(title) { clearTimeout(spinTimer); if (shade.hidden) opener = document.activeElement; box.textContent = ""; box.setAttribute("aria-label", title); box.appendChild(el("h2", "", title)); shade.hidden = false; }
  shade.addEventListener("click", function (e) { if (e.target === shade) close(); });
  shade.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Escape") close(); });
  window.addEventListener("hashchange", function () { if (!shade.hidden) close(); });
  function row() { var r = el("div", "drop-row"); [].forEach.call(arguments, function (b) { r.appendChild(b); }); box.appendChild(r); return r; }

  /* profile */
  var faces = ["\uD83C\uDFAE", "\uD83D\uDE80", "\uD83D\uDC31", "\uD83E\uDD8A", "\uD83D\uDC19", "\uD83D\uDC7E", "\u26A1", "\uD83C\uDF19"];
  function profile() { try { return JSON.parse(get("gk-profile", "{}")) || {}; } catch (e) { return {}; } }
  var avatar = btn("", showProfile, "pill avatar");
  avatar.setAttribute("aria-label", "Your profile");
  function show(node, p) {
    node.textContent = "";
    if (p.photo && p.photo.indexOf("data:image/") === 0) { var im = el("img", "photo"); im.alt = ""; im.src = p.photo; node.appendChild(im); }
    else if (p.face && p.face !== faces[0]) node.textContent = p.face;
    else node.innerHTML = '<svg class="pad" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 5 5v2a3.5 3.5 0 0 1-6.200 2.200L14.500 15h-5l-1.300 1.200A3.500 3.500 0 0 1 2 14v-2a5 5 0 0 1 5-5zM7 9.500v1.500H5.500v1.500H7V14h1.500v-1.500H10V11H8.500V9.500zm9 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2 2.500a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>';
  }
  function paint() {
    var p = profile(), hello = $(".gc-hello");
    show(avatar, p);
    if (hello) hello.setAttribute("data-name", p.name ? ", " + p.name : "");
  }
  function mins(s) { return s < 3600 ? Math.round(s / 60) + " min" : (s / 3600).toFixed(1) + " hr"; }
  function showProfile() {
    var p = profile(), time = {}, total = 0, best = null;
    try { time = JSON.parse(get("gk-time", "{}")) || {}; } catch (e) {}
    games.forEach(function (g) { var s = time["g:" + g.id] || 0; total += s; if (s && (!best || s > best.s)) best = { t: g.title, s: s }; });
    open(p.name || "Your profile");
    var big = el("div", "big-face"); show(big, p); box.appendChild(big);
    box.appendChild(el("p", "", "Favorite game: " + (p.game || "not chosen")));
    var count = el("p"); box.appendChild(count);
    var t0 = performance.now();
    (function up(now) {
      var k = still() ? 1 : Math.min(1, Math.max(0, now - t0) / 800);
      count.textContent = "Play time: " + mins(total * k) + " \u00B7 Most played: " + (best ? best.t : "nothing yet");
      if (k < 1) requestAnimationFrame(up);
    })(t0);
    row(btn("Edit", editProfile), btn("Close", close)).firstChild.focus();
  }
  function editProfile() {
    var p = profile(), face = p.face || faces[0];
    open("Edit profile");
    var name = el("input"); name.maxLength = 20; name.value = p.name || ""; name.placeholder = "Nickname";
    name.setAttribute("aria-label", "Nickname"); box.appendChild(name);
    var picks = row.apply(null, faces.map(function (f) {
      var b = btn(f, function () { face = f; [].forEach.call(picks.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); }); });
      b.setAttribute("aria-pressed", String(f === face)); return b;
    }));
    var photo = p.photo || "", up = el("label", "pill", "Upload a photo"), file = el("input", "file-in"), preview = el("div", "big-face");
    file.type = "file"; file.accept = "image/*"; up.appendChild(file);
    function look() { show(preview, { photo: photo, face: face }); }
    file.addEventListener("change", function () {
      if (!file.files[0]) return;
      var url = URL.createObjectURL(file.files[0]), im = new Image();
      im.onload = function () {
        var c = el("canvas"), side = Math.min(im.width, im.height); c.width = c.height = 160;
        c.getContext("2d").drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, 160, 160);
        photo = c.toDataURL("image/jpeg", .85); URL.revokeObjectURL(url); look();
      };
      im.src = url;
    });
    box.insertBefore(preview, name); look();
    row(up, btn("Remove photo", function () { photo = ""; look(); }));
    picks.addEventListener("click", function () { photo = ""; look(); });
    var pick = el("select", "sel"); pick.setAttribute("aria-label", "Favorite game");
    [""].concat(games.map(function (g) { return g.title; })).forEach(function (t) { var o = el("option", "", t || "Favorite game\u2026"); o.value = t; pick.appendChild(o); });
    pick.value = p.game || ""; box.appendChild(pick);
    row(btn("Save", function () { set("gk-profile", JSON.stringify({ name: name.value.trim(), face: face, photo: photo, game: pick.value })); paint(); showProfile(); }), btn("Cancel", showProfile));
    name.focus();
  }

  /* Surprise me: flick through games, slow down, land on one */
  function spin() {
    if (!games.length) return;
    open("Surprise me");
    var face = el("div", "big-face"), name = el("h3"); box.appendChild(face); box.appendChild(name);
    var last = Math.floor(Math.random() * games.length), left = still() ? 1 : 18, wait = 50;
    (function step() {
      var g = games[(last + left) % games.length];
      face.textContent = g.icon || faces[0]; name.textContent = g.title;
      if (--left > 0) { wait *= 1.13; spinTimer = setTimeout(step, wait); return; }
      row(btn("\u25B6 Play", function () { close(); location.hash = "#/play/" + encodeURIComponent(g.id); }), btn("Spin again", spin), btn("Close", close)).firstChild.focus();
    })();
  }

  /* What's new */
  var news = [["v2.1.2", "Fixed the tour highlight and default profile picture, and tidied the game bar."], ["v2.1.1", "Daylight theme fixed, seasons keep your colours, more fireworks, one Continue playing row, profile photos, potato graphics and a smoother tour."], ["v2.0.0", "Clean glass redesign, combined game bar, profile, quick search, grid and list views, card info, right-click menu, New badges, seasons, shortcuts, pause and auto-pause, daily streak, offline and 404 pages, and more."]];
  function showNews() {
    open("What\u2019s new");
    news.forEach(function (n) { box.appendChild(el("h3", "", n[0])); box.appendChild(el("p", "", n[1])); });
    row(btn("Close", close)).firstChild.focus();
  }

  var tools = $(".top .tools");
  if (tools) { tools.insertBefore(btn("What\u2019s new", showNews), tools.firstChild); tools.insertBefore(avatar, tools.firstChild); }

  /* grid or list, and card size */
  var grid = $("#g-grid"), random = $("#g-random");
  if (grid && random) {
    var view = btn("", function () { set("gk-view", get("gk-view", "grid") === "grid" ? "list" : "grid"); layout(); });
        var layout = function () {
      var list = get("gk-view", "grid") === "list";
      grid.classList.toggle("list", list); view.textContent = list ? "Grid view" : "List view";
          };
        random.parentNode.appendChild(btn("Surprise me", spin)); random.parentNode.appendChild(view); 
    layout();
  }

  /* arrow keys move between game cards */
  document.addEventListener("keydown", function (e) {
    var card = e.target.closest && e.target.closest("button.card");
    if (!card || e.key.indexOf("Arrow") !== 0) return;
    var all = [].filter.call(card.closest("ul, .grid").querySelectorAll("button.card"), function (c) { return c.offsetParent; });
    var i = all.indexOf(card), cols = all.filter(function (c) { return c.offsetTop === all[0].offsetTop && c.parentNode.offsetTop === all[0].parentNode.offsetTop; }).length || 1;
    var next = all[i + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key]];
    e.preventDefault();
    if (next) next.focus();
  });

  document.addEventListener("gk:ready", function (e) { games = e.detail.games; setTimeout(paint, 0); });
  paint();
})();

/* Card info, right-click menu, New badges, seasons, shortcuts, history, reset */
(function () {
  "use strict";
  var games = [];
  function $(s) { return document.querySelector(s); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; }
  function btn(x, run, c) { var b = el("button", c || "pill", x); b.type = "button"; b.addEventListener("click", run); return b; }
  function play(g) { location.hash = "#/play/" + encodeURIComponent(g.id); }
  function find(card) { var n = card.querySelector(".name"); return n && games.filter(function (g) { return g.title === n.textContent; })[0]; }

  /* i button flips a card over; New badge for games added in the last 30 days */
  function flip(li, g) {
    var back = el("div", "back");
    back.appendChild(el("b", "", g.title));
    back.appendChild(el("p", "", g.desc || "A " + (g.category || "browser").toLowerCase() + " game."));
    if (g.controls) back.appendChild(el("small", "", g.controls));
    back.appendChild(btn("\u25B6 Play", function () { play(g); }));
    back.appendChild(btn("Back", function () { back.remove(); }));
    li.appendChild(back);
    back.querySelector("button").focus();
  }
  function decorate() {
    [].forEach.call(document.querySelectorAll("button.card"), function (card) {
      var li = card.parentNode, g = find(card);
      if (!g || li.querySelector(".info")) return;
      li.classList.add("holder");
      var i = btn("i", function () { flip(li, g); }, "info");
      i.setAttribute("aria-label", "About " + g.title);
      li.appendChild(i);
      var age = (Date.now() - Date.parse(g.added)) / 864e5;
      if (age < 30) li.appendChild(el("span", "new", "New"));
    });
  }

  /* right-click menu */
  var menu = el("div", "ctx"); menu.hidden = true; document.body.appendChild(menu);
  function hide() { menu.hidden = true; }
  document.addEventListener("contextmenu", function (e) {
    var card = e.target.closest && e.target.closest("button.card"), g = card && find(card);
    if (!g) return hide();
    e.preventDefault();
    var fav = card.parentNode.querySelector(".fav");
    menu.textContent = "";
    menu.appendChild(btn("Play", function () { hide(); play(g); }));
    if (fav) menu.appendChild(btn(fav.getAttribute("aria-pressed") === "true" ? "Remove favorite" : "Add favorite", function () { hide(); fav.click(); }));
    var copy = btn("Copy link", function () {
      var link = location.href.split("#")[0] + "#/play/" + encodeURIComponent(g.id);
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { copy.textContent = "Copied"; setTimeout(hide, 700); },
        function () { copy.textContent = "Couldn\u2019t copy"; });
    });
    menu.appendChild(copy);
    menu.hidden = false;
    menu.style.left = Math.min(e.clientX, innerWidth - 190) + "px";
    menu.style.top = Math.min(e.clientY, innerHeight - 160) + "px";
    menu.firstChild.focus();
  });
  document.addEventListener("pointerdown", function (e) { if (!menu.contains(e.target)) hide(); });
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("hashchange", hide);

  /* seasons: particles and an accent colour */
  var seasons = { off: ["Off"], newyear: ["New Year", "\u2726"], winter: ["Winter", "\u2744"], valentine: ["Valentine\u2019s", "\u2665"],
    spring: ["Spring", "\u2740"], summer: ["Summer", "\u25CF"], autumn: ["Autumn", "\uD83C\uDF42"], halloween: ["Halloween", "\uD83E\uDD87"] };
  var season = get("gk-season", "newyear"), root = document.documentElement;
  if (!seasons[season]) season = "newyear";
  var sky = el("canvas", "season"), ctx = sky.getContext("2d"), bits = [];
  sky.setAttribute("aria-hidden", "true"); document.body.appendChild(sky);
  function apply() { if (season === "off") root.removeAttribute("data-season"); else root.setAttribute("data-season", season); bits = []; ctx.clearRect(0, 0, sky.width, sky.height); }
  apply();
  var last = 0, still = matchMedia("(prefers-reduced-motion: reduce)");
  requestAnimationFrame(function draw(now) {
    requestAnimationFrame(draw);
    if (season === "off" || now - last < 33 || still.matches || root.classList.contains("no-anim") || document.body.classList.contains("playing") || root.classList.contains("lite")) {
      if (season === "off" || root.classList.contains("no-anim") || document.body.classList.contains("playing")) ctx.clearRect(0, 0, sky.width, sky.height);
      return;
    }
    last = now;
    if (sky.width !== innerWidth || sky.height !== innerHeight) { sky.width = innerWidth; sky.height = innerHeight; }
    ctx.clearRect(0, 0, sky.width, sky.height);
    var fire = season === "newyear", up = season === "summer" || season === "valentine";
    if (fire && bits.length < 420 && Math.random() < .09) {
      var x = Math.random() * sky.width, y = 60 + Math.random() * sky.height * .7, hue = Math.random() * 360;
      var light = root.getAttribute("data-theme") === "light" ? 42 : 66;
      for (var k = 0; k < 46; k++) { var a = k / 46 * 6.283, s = 1.5 + Math.random() * 3.5; bits.push({ x: x, y: y, dx: Math.cos(a) * s, dy: Math.sin(a) * s, life: 1, c: "hsl(" + hue + ",90%," + light + "%)" }); }
    }
    if (!fire && bits.length < 34) bits.push({ x: Math.random() * sky.width, y: up ? sky.height + 20 : -20, dx: Math.random() - .5, dy: (up ? -1 : 1) * (.6 + Math.random()), life: 1, size: 10 + Math.random() * 14 });
    ctx.font = "16px sans-serif";
    bits = bits.filter(function (b) {
      b.x += b.dx; b.y += b.dy;
      if (fire) { b.dy += .045; b.dx *= .985; b.life -= .014; ctx.globalAlpha = Math.max(0, b.life); ctx.strokeStyle = b.c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.dx * 4, b.y - b.dy * 4); ctx.stroke(); return b.life > 0; }
      ctx.globalAlpha = .6; ctx.font = b.size + "px sans-serif"; ctx.fillStyle = getComputedStyle(root).getPropertyValue("--neon"); ctx.fillText(seasons[season][1], b.x, b.y);
      return b.y > -30 && b.y < sky.height + 30;
    });
    ctx.globalAlpha = 1;
  });

  /* pop-up for shortcuts and history */
  var shade = el("div", "modal"), box = el("div", "modal-box"); shade.hidden = true; box.setAttribute("role", "dialog"); shade.appendChild(box); document.body.appendChild(shade);
  function open(title, rows) {
    box.textContent = ""; box.appendChild(el("h2", "", title));
    rows.forEach(function (r) { box.appendChild(el("h3", "", r[0])); box.appendChild(el("p", "", r[1])); });
    box.appendChild(btn("Close", function () { shade.hidden = true; }));
    shade.hidden = false; box.lastChild.focus();
  }
  shade.addEventListener("click", function (e) { if (e.target === shade) shade.hidden = true; });
  var keys = [["/", "Search games"], ["Ctrl or Cmd + K", "Quick search"], ["R", "Random game"], ["Arrow keys", "Move between focused cards"], ["?", "This list"], ["Esc", "Close pop-ups"]];
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { shade.hidden = true; hide(); }
    else if (e.key === "?" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !document.body.classList.contains("playing")) open("Keyboard shortcuts", keys);
  });
  /* settings: season picker and reset */
  var pick = el("select", "sel"), label = el("label", "", "Season"), sure = false;
  Object.keys(seasons).forEach(function (k) { var o = el("option", "", seasons[k][0]); o.value = k; pick.appendChild(o); });
  pick.value = season;
  pick.addEventListener("change", function () { season = pick.value; set("gk-season", season); apply(); });
  label.appendChild(pick);
  var wipe = el("div", "wipe");
  var reset = btn("Reset everything", function () {
    if (!sure) { sure = true; reset.textContent = "Click again to erase"; setTimeout(function () { sure = false; reset.textContent = "Reset everything"; }, 4000); return; }
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("gk-") === 0) localStorage.removeItem(k); }); } catch (e) {}
    location.reload();
  });
  wipe.appendChild(el("p", "", "Erases this site\u2019s saved settings, favorites, profile and play time in this browser.")); wipe.appendChild(reset);
  var body = $("#settings-body");
  if (body) new MutationObserver(function () {
    var row = $("#set-themes"), saves = body.querySelector('[data-group="saves"]');
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
    if (saves && !saves.contains(wipe)) saves.appendChild(wipe);
  }).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-group"] });

  var grid = $("#g-grid");
  if (grid) new MutationObserver(decorate).observe(grid, { childList: true });
  document.addEventListener("gk:ready", function (e) { games = e.detail.games; setTimeout(decorate, 0); });
})();

/* Pause the game: freezes its timers, animation and sound where the browser allows it */
(function () {
  "use strict";
  var player = document.querySelector(".player"), frame = document.getElementById("frame"), fs = document.getElementById("fs");
  if (!player || !frame || !fs) return;
  var paused = false, held = [], sounds = [], wins = [];
  function hook(w) {
    try {
      if (!w || w.gkHooked) return;
      w.gkHooked = true; wins.push(w);
      var raf = w.requestAnimationFrame, later = w.setTimeout, every = w.setInterval;
      function gate(fn) { return function () { var a = arguments, run = function () { fn.apply(w, a); }; if (paused) held.push(run); else run(); }; }
      w.requestAnimationFrame = function (fn) { return raf.call(w, gate(fn)); };
      w.setTimeout = function (fn) { if (typeof fn === "function") arguments[0] = gate(fn); return later.apply(w, arguments); };
      w.setInterval = function (fn) { if (typeof fn === "function") arguments[0] = function () { if (!paused) fn.apply(w, arguments); }; return every.apply(w, arguments); };
      var A = w.AudioContext || w.webkitAudioContext;
      if (A) w.AudioContext = w.webkitAudioContext = class extends A { constructor(o) { super(o); sounds.push(this); } };
      [].forEach.call(w.document.querySelectorAll("iframe"), function (f) { hook(f.contentWindow); f.addEventListener("load", function () { hook(f.contentWindow); }); });
    } catch (e) { /* games from other websites can't be reached */ }
  }
  frame.addEventListener("load", function () { hook(frame.contentWindow); });
  var cover = document.createElement("div");
  cover.className = "paused"; cover.hidden = true;
  cover.innerHTML = '<b>Paused</b><button type="button" class="pill">\u25B6 Resume</button><small></small>';
  player.appendChild(cover);
  var muted = [];
  function set(on) {
    if (on === paused) return;
    paused = on; cover.hidden = !on; button.textContent = on ? "Resume" : "Pause";
    sounds.forEach(function (s) { try { if (on && s.state === "running") { s.suspend(); muted.push(s); } } catch (e) {} });
    if (on) {
      var reach = false;
      try { reach = !!frame.contentWindow.gkHooked; frame.contentDocument.querySelectorAll("audio,video").forEach(function (m) { if (!m.paused) { m.pause(); muted.push(m); } }); } catch (e) {}
      cover.querySelector("small").textContent = reach ? "Some games may keep running underneath." : "This game is screened off, but it may keep running underneath.";
      frame.blur(); cover.querySelector("button").focus();
    } else {
      muted.forEach(function (m) { try { if (m.resume) m.resume(); else m.play(); } catch (e) {} });
      muted = [];
      held.splice(0).forEach(function (run) { run(); });
      frame.focus();
    }
  }
  var button = document.createElement("button");
  button.type = "button"; button.className = "pill"; button.textContent = "Pause";
  button.addEventListener("click", function () { set(!paused); });
  cover.querySelector("button").addEventListener("click", function () { set(false); });
  /* pause when you switch to another browser tab */
  document.addEventListener("visibilitychange", function () { if (document.hidden && document.body.classList.contains("playing")) set(true); });
  fs.parentNode.insertBefore(button, fs);
  window.addEventListener("hashchange", function () { held = []; muted = []; sounds = []; paused = false; cover.hidden = true; button.textContent = "Pause"; });
})();

/* Lighter effects on slow computers */
(function () {
  "use strict";
  var n = 0, start = 0;
  setTimeout(function () {
    requestAnimationFrame(function step(t) {
      if (document.hidden) return;
      if (!start) start = t;
      if (++n < 60) return requestAnimationFrame(step);
      if ((t - start) / n > 40) document.documentElement.classList.add("lite");
    });
  }, 3000);
})();

/* Daily streak: days in a row you have visited */
(function () {
  "use strict";
  function day(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  var today = day(new Date()), s = {};
  try { s = JSON.parse(localStorage.getItem("gk-streak")) || {}; } catch (e) {}
  if (s.day !== today) s = { day: today, n: s.day === today - 1 ? s.n + 1 : 1 };
  try { localStorage.setItem("gk-streak", JSON.stringify(s)); } catch (e) {}
  var chip = document.createElement("div");
  chip.className = "streak";
  chip.textContent = "\uD83D\uDD25 " + s.n + "-day streak";
  document.addEventListener("gk:ready", function () {
    setTimeout(function () { var box = document.querySelector(".gc-main"); if (box) box.appendChild(chip); }, 0);
  });
})();

/* Offline notice, and the saved offline page for reloads */
(function () {
  "use strict";
  var note = document.createElement("div");
  note.className = "offline"; note.setAttribute("role", "status");
  note.textContent = "You\u2019re offline. Some games may not load.";
  note.hidden = navigator.onLine;
  document.body.appendChild(note);
  window.addEventListener("offline", function () { note.hidden = false; });
  window.addEventListener("online", function () { note.hidden = true; });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
})();

/* Put the tabs and search under the clock and Continue playing */
document.addEventListener("gk:ready", function () {
  var grid = document.getElementById("g-grid"), view = document.getElementById("games-view");
  if (!grid || !view || view.querySelector(".findbar")) return;
  var wrap = document.createElement("div");
  wrap.className = "findbar";
  [".tabs", ".toolbar"].forEach(function (s) { var n = view.querySelector(s); if (n) wrap.appendChild(n); });
  grid.parentNode.insertBefore(wrap, grid);
});

/* Potato graphics: switch off the heavy effects */
(function () {
  "use strict";
  var root = document.documentElement, body = document.getElementById("settings-body");
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function apply(on) {
    root.classList.toggle("potato", on);
    root.classList.toggle("lite", on);
    root.classList.toggle("no-anim", on || get("gk-noanim") === "1");
  }
  var on = get("gk-potato") === "1";
  if (on) apply(true);
  if (!body) return;
  var label = document.createElement("label"), check = document.createElement("input");
  check.type = "checkbox"; check.checked = on;
  check.addEventListener("change", function () {
    apply(check.checked);
    try { localStorage.setItem("gk-potato", check.checked ? "1" : "0"); } catch (e) {}
  });
  label.appendChild(check);
  label.appendChild(document.createTextNode("Potato graphics (less lag)"));
  new MutationObserver(function () {
    var row = document.getElementById("set-themes");
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
  }).observe(body, { childList: true, subtree: true });
})();

/* Hyperglass: thicker glass that bends what is behind its edges */
(function () {
  "use strict";
  var root = document.documentElement, on = true, count = 0;
  try { on = localStorage.getItem("gk-hyper") !== "0"; } catch (e) {}
  root.classList.toggle("hyper", on);
  var NS = "http://www.w3.org/2000/svg";
  /* bending needs Chrome or Edge; other browsers keep the frosted look */
  function bend(el) {
    if (!navigator.userAgentData || !window.ResizeObserver || el.gkGlass) return;
    el.gkGlass = true;
    var id = "hg-" + (++count), svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute";
    svg.innerHTML = '<filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feImage result="m" x="0" y="0" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="m" scale="90" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    var img = svg.querySelector("feImage");
    new ResizeObserver(function () {
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      var c = document.createElement("canvas"), rad = Math.min(34, h / 2, w / 2), edge = 30;
      c.width = w; c.height = h;
      var ctx = c.getContext("2d"), data = ctx.createImageData(w, h), p = data.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var dx = x - Math.max(rad, Math.min(w - rad, x)), dy = y - Math.max(rad, Math.min(h - rad, y));
        var len = Math.sqrt(dx * dx + dy * dy), k = Math.pow(Math.max(0, 1 - (rad - len) / edge), 2), i = (y * w + x) * 4;
        p[i] = 128 - (len ? dx / len : 0) * k * 127; p[i + 1] = 128 - (len ? dy / len : 0) * k * 127; p[i + 2] = 128; p[i + 3] = 255;
      }
      ctx.putImageData(data, 0, 0);
      img.setAttribute("width", w); img.setAttribute("height", h); img.setAttribute("href", c.toDataURL());
      el.style.setProperty("--bend", "url(#" + id + ")");
      el.classList.add("hbend");
    }).observe(el);
  }
  function apply() { [].forEach.call(document.querySelectorAll(".gclock, .findbar, .modal-box"), bend); }
  document.addEventListener("gk:ready", function () { setTimeout(apply, 0); });
  apply();
  var body = document.getElementById("settings-body");
  if (!body) return;
  var label = document.createElement("label"), check = document.createElement("input");
  check.type = "checkbox"; check.checked = on;
  check.addEventListener("change", function () {
    root.classList.toggle("hyper", check.checked);
    try { localStorage.setItem("gk-hyper", check.checked ? "1" : "0"); } catch (e) {}
  });
  label.appendChild(check);
  label.appendChild(document.createTextNode("Hyperglass"));
  new MutationObserver(function () {
    var row = document.getElementById("set-themes");
    if (row && !row.parentNode.contains(label)) row.parentNode.appendChild(label);
  }).observe(body, { childList: true, subtree: true });
})();
