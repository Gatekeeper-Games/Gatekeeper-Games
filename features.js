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
      bar.insertBefore(nav, title.nextSibling);
      bar.appendChild(tools);
    } else {
      home.appendChild(brand);
      home.appendChild(nav);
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

/* Living background: soft lights that drift and lean toward the mouse */
(function () {
  "use strict";
  var c = document.createElement("canvas"), ctx = c.getContext("2d"), root = document.documentElement;
  if (!ctx) return;
  c.className = "sky";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  var mx = 0, my = 0;
  var still = matchMedia("(prefers-reduced-motion: reduce)"), last = 0, colour = "", checked = -1000;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 33 || document.body.classList.contains("playing")) return;
    last = now;
    if (now - checked > 500) { checked = now; colour = getComputedStyle(root).getPropertyValue("--neon-rgb").trim(); }
    if (c.offsetParent === null && getComputedStyle(c).display === "none") return;
    var w = innerWidth, h = innerHeight, t = still.matches || root.classList.contains("no-anim") ? 0 : now / 1000;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    ctx.clearRect(0, 0, w, h);
    /* twinkling stars */
    for (var s = 0; s < 90; s++) {
      var sx = (s * 137.5 % 101) / 101 * w + mx * (s % 3) * 14, sy = (s * 61.8 % 97) / 97 * h + my * (s % 3) * 14;
      ctx.fillStyle = "rgba(" + colour + "," + (.18 + .35 * Math.abs(Math.sin(t * .8 + s))) + ")";
      ctx.fillRect(sx, sy, s % 9 ? 1.5 : 3, s % 9 ? 1.5 : 3);
    }
    /* glass bubbles and game shapes rising across the whole page */
    var icons = ["\u25B3", "\u25CB", "\u2715", "\u25A1"];
    for (var k = 0; k < 40; k++) {
      var size = 14 + (k * 29 % 46), speed = .008 + (k % 5) * .004;
      var bx = (k * 0.618034 % 1) * w + Math.sin(t * .4 + k) * 26;
      var by = (((k * .754877 - t * speed) % 1) + 1) % 1 * (h + 140) - 70;
      if (k % 3 === 0) {
        ctx.save(); ctx.translate(bx, by); ctx.rotate(t * .15 + k);
        ctx.font = (size + 8) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(" + colour + ",.3)"; ctx.fillText(icons[k % 4], 0, 0); ctx.restore();
        continue;
      }
      var b = ctx.createRadialGradient(bx - size * .35, by - size * .35, 1, bx, by, size);
      b.addColorStop(0, "rgba(255,255,255,.22)"); b.addColorStop(.4, "rgba(" + colour + ",.06)"); b.addColorStop(1, "rgba(" + colour + ",.24)");
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(bx, by, size, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.stroke();
    }
    /* layered glass waves along the bottom */
    for (var n = 0; n < 4; n++) {
      var base = h * (.56 + n * .11) + my * 30 * (n + 1);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + 20; x += 20) {
        ctx.lineTo(x, base + Math.sin(x / (260 - n * 30) + t * (.25 + n * .1) + n * 2 + mx) * (48 - n * 6) + Math.sin(x / 90 - t * .2) * 10);
      }
      ctx.lineTo(w, h);
      var g = ctx.createLinearGradient(0, base - 60, 0, h);
      g.addColorStop(0, "rgba(" + colour + ",.17)");
      g.addColorStop(1, "rgba(" + colour + ",.02)");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "rgba(" + colour + ",.35)";
      ctx.stroke();
    }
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
