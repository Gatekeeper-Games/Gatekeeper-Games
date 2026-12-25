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

/* Game of the day: same pick for the whole day */
document.addEventListener("gk:ready", function (e) {
  "use strict";
  var games = e.detail.games;
  if (!games.length) return;
  var now = new Date();
  var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  var g = games[day % games.length];
  var grid = document.getElementById("g-grid");
  var a = document.createElement("a"), label = document.createElement("span"), name = document.createElement("b");
  a.className = "daily";
  a.href = "#/play/" + encodeURIComponent(g.id);
  label.textContent = "Game of the day";
  name.textContent = g.title;
  a.appendChild(label);
  a.appendChild(name);
  grid.parentNode.insertBefore(a, grid.parentNode.firstChild);
});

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
  d.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + (e.clientX - size / 2) + "px;top:" + (e.clientY - size / 2) + "px";
  document.body.appendChild(d);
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

/* Glass dock, with a droplet you can drag around */
(function () {
  "use strict";
  if (!document.getElementById("g-grid")) return;
  var dock = document.createElement("div");
  dock.className = "dock";
  function add(text, run) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pill"; b.textContent = text;
    b.addEventListener("click", run);
    dock.appendChild(b);
    return b;
  }
  add("Home", function () { location.hash = "#/"; window.scrollTo({ top: 0, behavior: "smooth" }); });
  add("Random", function () { location.hash = "#/"; document.getElementById("g-random").click(); });
  add("Settings", function () { location.hash = "#/settings"; });
  document.body.appendChild(dock);

  var drop = document.createElement("div");
  drop.className = "droplet";
  drop.hidden = true;
  document.body.appendChild(drop);
  var toggle = add("Droplet", function () {
    drop.hidden = !drop.hidden;
    toggle.setAttribute("aria-pressed", String(!drop.hidden));
  });

  if (navigator.userAgentData) {
    var size = 150, c = document.createElement("canvas");
    c.width = c.height = size;
    var ctx = c.getContext("2d"), data = ctx.createImageData(size, size), p = data.data;
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        /* pull pixels toward the centre, which magnifies what is behind */
        var nx = (x - size / 2) / (size / 2), ny = (y - size / 2) / (size / 2), i = (y * size + x) * 4;
        var k = nx * nx + ny * ny < 1 ? 1 : 0;
        p[i] = 128 - nx * k * 127; p[i + 1] = 128 - ny * k * 127; p[i + 2] = 128; p[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    var holder = document.createElement("div");
    holder.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' +
      '<filter id="lg-drop" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feImage result="map" x="0" y="0" width="150" height="150" href="' + c.toDataURL() + '"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="map" scale="55" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    document.body.appendChild(holder);
    drop.style.backdropFilter = "url(#lg-drop) saturate(160%)";
  }

  var grab = null;
  drop.addEventListener("pointerdown", function (e) {
    var r = drop.getBoundingClientRect();
    grab = { x: e.clientX - r.left, y: e.clientY - r.top };
    drop.setPointerCapture(e.pointerId);
  });
  drop.addEventListener("pointermove", function (e) {
    if (!grab) return;
    drop.style.left = e.clientX - grab.x + "px";
    drop.style.top = e.clientY - grab.y + "px";
  });
  function release() { grab = null; }
  drop.addEventListener("pointerup", release);
  drop.addEventListener("pointercancel", release);
})();

/* Glass clock and greeting above the grid */
document.addEventListener("gk:ready", function () {
  "use strict";
  var grid = document.getElementById("g-grid");
  var box = document.createElement("div"), hello = document.createElement("span"), time = document.createElement("b");
  box.className = "daily clock";
  box.appendChild(hello);
  box.appendChild(time);
  grid.parentNode.insertBefore(box, grid.parentNode.firstChild);
  function tick() {
    var d = new Date(), h = d.getHours();
    hello.textContent = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    time.textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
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

/* In a game, the site header and the game bar become one glass bar */
(function () {
  "use strict";
  var top = document.querySelector(".top"), bar = document.querySelector(".pbar");
  if (!top || !bar) return;
  var parts = [".brand", ".nav", ".tools"].map(function (s) { return top.querySelector(s); });
  if (parts.some(function (p) { return !p; })) return;
  var brand = parts[0], nav = parts[1], tools = parts[2], home = brand.parentNode;
  var joined = false;
  function sync() {
    var playing = document.body.classList.contains("playing");
    if (playing === joined) return;
    joined = playing;
    if (playing) {
      var title = document.getElementById("ptitle");
      bar.insertBefore(brand, bar.firstChild);
      bar.insertBefore(nav, title.nextSibling);
      bar.appendChild(tools);
      top.classList.remove("shrink");
    } else {
      home.appendChild(brand);
      home.appendChild(nav);
      home.appendChild(tools);
      top.classList.add("shrink");
    }
    window.dispatchEvent(new Event("resize"));
  }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  sync();
})();

/* Living background: soft lights that drift and lean toward the mouse */
(function () {
  "use strict";
  var c = document.createElement("canvas"), ctx = c.getContext("2d"), root = document.documentElement;
  if (!ctx) return;
  c.className = "sky";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  var mx = 0, my = 0, dots = [], i;
  for (i = 0; i < 26; i++) dots.push({ x: Math.random(), y: Math.random(), r: i < 5 ? 160 + Math.random() * 120 : 3 + Math.random() * 14,
    v: 0.004 + Math.random() * 0.012, p: Math.random() * 6.28 });
  window.addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  var still = matchMedia("(prefers-reduced-motion: reduce)"), last = 0, colour = "", checked = -1000;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 33 || document.body.classList.contains("playing")) return;
    last = now;
    if (now - checked > 500) { checked = now; colour = getComputedStyle(root).getPropertyValue("--neon-rgb").trim(); }
    var w = innerWidth, h = innerHeight, t = still.matches || root.classList.contains("no-anim") ? 0 : now / 1000;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    ctx.clearRect(0, 0, w, h);
    dots.forEach(function (d, n) {
      var big = d.r > 100;
      var x = d.x * w + Math.sin(t * d.v * 12 + d.p) * (big ? 220 : 50) + mx * (big ? 80 : 30);
      var y = big ? d.y * h + Math.cos(t * d.v * 10 + d.p) * 160 + my * 80 : (((d.y - t * d.v) % 1 + 1) % 1) * (h + 60) - 30 + my * 30;
      var g = ctx.createRadialGradient(x, y, 0, x, y, d.r);
      g.addColorStop(0, "rgba(" + colour + "," + (big ? .2 : .45) + ")");
      g.addColorStop(1, "rgba(" + colour + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, 6.29); ctx.fill();
    });
  }
  requestAnimationFrame(frame);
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
