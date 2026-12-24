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

/* Opening a game: its picture grows to fill the screen, then fades away */
document.addEventListener("click", function (e) {
  var card = e.target.closest && e.target.closest("button.card");
  var root = document.documentElement;
  if (!card || root.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var art = card.querySelector(".art"), r = art.getBoundingClientRect(), fly = document.createElement("div");
  if (!fly.animate) return;
  fly.className = "launch";
  fly.innerHTML = art.innerHTML;
  document.body.appendChild(fly);
  var from = { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: "14px", opacity: 1 };
  var full = { left: "0px", top: "0px", width: "100vw", height: "100vh", borderRadius: "0px", opacity: 1 };
  var gone = Object.assign({}, full, { opacity: 0 });
  fly.animate([from, Object.assign({ offset: .55 }, full), Object.assign({ offset: .75 }, full), gone],
    { duration: 850, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
  setTimeout(function () { fly.remove(); }, 870);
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
