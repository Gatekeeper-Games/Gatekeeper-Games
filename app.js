(function(){
  var btn=document.getElementById('theme-btn'),menu=document.getElementById('theme-menu');
  var opts=menu.querySelectorAll('.theme-opt'),meta={terminal:'#2CFF6B',amber:'#FFB02E',arctic:'#38D6FF',violet:'#B66BFF',crimson:'#FF4D63',light:'#157a37',sunset:'#FF8A5C',ocean:'#4DF0C8',rose:'#FF77C8'};
  function apply(t){
    if(!meta[t]) t='terminal';
    document.documentElement.setAttribute('data-theme',t);
    opts.forEach(function(o){o.setAttribute('aria-checked',o.dataset.theme===t?'true':'false')});
    var c=meta[t];
    var ic=document.querySelector('link[rel=icon]');
    if(ic&&!window.GK_CLOAK) ic.href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='"+encodeURIComponent(c)+"'/%3E%3C/svg%3E";
  }
  function open(v){menu.hidden=!v;btn.setAttribute('aria-expanded',v)}
  var cur='terminal';try{cur=localStorage.getItem('gk-theme')||'terminal'}catch(e){}
  apply(cur);
  btn.addEventListener('click',function(e){e.stopPropagation();open(menu.hidden)});
  opts.forEach(function(o){o.addEventListener('click',function(){
    apply(o.dataset.theme);try{localStorage.setItem('gk-theme',o.dataset.theme)}catch(e){}open(false);
  })});
  document.addEventListener('click',function(e){if(!menu.contains(e.target))open(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){open(false);btn.focus()}});
})();
(function () {
  "use strict";

  /* Site data lives in games.json (see the comments in that file's README section of the repo).
     Item fields: id, title, category, url, icon, thumb, tags[], newtab, added ("YYYY-MM-DD"), isolate. */
  var SITE = { name: "Gatekeeper Games" };
  var NEW_DAYS = 30;
  var RESERVED = ["eagler", "play", "settings"];
  var $ = function (id) { return document.getElementById(id); };

  var player = $("player"), frame = $("frame"), ptitle = $("ptitle");
  var newtab = $("newtab"), backBtn = $("back"), ploading = $("ploading");
  var active = null;
  var games, eagler;
  var settings = { view: $("settings-view") };

  /* ---------- Small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function load(key, def) {
    try { return Object.assign({}, def, JSON.parse(localStorage.getItem(key) || "{}")); } catch (e) { return def; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function initials(s) { return String(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return w[0]; }).join(""); }
  function isNew(g) {
    var t = g.added && Date.parse(g.added);
    return !!t && (Date.now() - t) / 864e5 <= NEW_DAYS;
  }
  function absUrl(url) {
    try { return new URL(url, document.baseURI).href; } catch (e) { return url; }
  }

  var favs = load("gk-fav", { g: [], e: [] });

  /* ---------- Player: frame, loading state, missing-file check ---------- */
  var loadTimer = null;
  function setLoading(on) {
    clearTimeout(loadTimer);
    ploading.hidden = !on;
    if (on) loadTimer = setTimeout(function () { ploading.hidden = true; }, 20000);
  }
  function setFrame(url) {
    if (url !== "about:blank") url = absUrl(url);
    try { frame.contentWindow.location.replace(url); } catch (e) { frame.src = url; }
  }

  var perr = $("perr"), perrMsg = $("perr-msg"), checkToken = 0;
  function hideErr() { perr.hidden = true; }
  function checkExists(url) {
    var token = ++checkToken;
    hideErr();
    var u = absUrl(url);
    if (u.indexOf(location.origin) !== 0 || location.protocol === "file:") return;
    fetch(u, { method: "HEAD", cache: "no-store" }).then(function (r) {
      if (token !== checkToken || r.ok) return;
      setLoading(false);
      perrMsg.textContent = "Could not load " + url + " (HTTP " + r.status + "). The file is missing or its name doesn't match. File names are case-sensitive.";
      perr.hidden = false;
    }).catch(function () {});
  }

  frame.addEventListener("load", function () {
    if (player.hidden) return;
    setLoading(false);
    try { frame.contentWindow.focus(); } catch (e) { frame.focus(); }
  });

  /* ---------- Section: tabs + search + sort + grid ---------- */
  function Section(cfg) {
    var s = this;
    s.cfg = cfg;
    s.items = cfg.items || [];
    s.state = { cat: "All", query: "", sort: "default" };
    s.lastCard = null;
    s.view = $(cfg.view);
    s.tabs = $(cfg.p + "-tabs");
    s.grid = $(cfg.p + "-grid");
    s.label = $(cfg.p + "-label");
    s.empty = $(cfg.p + "-empty");
    s.q = $(cfg.p + "-q");
    s.sortEl = $(cfg.p + "-sort");
    s.favs = favs[cfg.p] = favs[cfg.p] || [];

    var t = null;
    s.q.addEventListener("input", function () {
      clearTimeout(t);
      t = setTimeout(function () { s.state.query = s.q.value.trim(); s.renderGrid(); }, 120);
    });
    s.sortEl.addEventListener("change", function () { s.state.sort = s.sortEl.value; s.renderGrid(); });
    $(cfg.p + "-random").addEventListener("click", function () {
      var list = s.visible();
      if (list.length) s.open(list[Math.floor(Math.random() * list.length)]);
    });
    s.buildTabs();
    s.renderGrid();
  }

  Section.prototype.find = function (id) {
    return this.items.filter(function (g) { return g.id === id; })[0] || null;
  };

  Section.prototype.open = function (g) {
    if (g.newtab) { window.open(absUrl(g.url), "_blank", "noopener"); return; }
    this.lastCard = null;
    location.hash = this.cfg.itemHash + encodeURIComponent(g.id);
  };

  Section.prototype.buildTabs = function () {
    var s = this, cats = ["All", "__fav"];
    s.items.forEach(function (g) {
    });
    cats.forEach(function (c) {
      var b = el("button", "tab", c === "All" ? s.cfg.allLabel : c === "__fav" ? "\u2605 Favorites" : c);
      b.type = "button";
      b.dataset.cat = c;
      b.setAttribute("aria-pressed", String(c === s.state.cat));
      b.addEventListener("click", function () {
        s.state.cat = c;
        Array.prototype.forEach.call(s.tabs.children, function (t) {
          t.setAttribute("aria-pressed", String(t.dataset.cat === s.state.cat));
        });
        s.renderGrid();
      });
      s.tabs.appendChild(b);
    });
  };

  /* Search: every word must match. "fnf" matches the initials of "Friday Night Funkin'",
     and punctuation is ignored ("2048", "moto x3m", "spiderman" all behave). */
  Section.prototype.matches = function (g) {
    var st = this.state;
    if (st.cat === "__fav") { if (this.favs.indexOf(g.id) < 0) return false; }
    else if (st.cat !== "All" && g.category !== st.cat) return false;
    if (!st.query) return true;
    var hay = norm(g.title + " " + (g.category || "") + " " + (g.tags || []).join(" "));
    var ini = initials(g.title);
    return st.query.toLowerCase().split(/\s+/).every(function (w) {
      var n = norm(w);
      return !n || hay.indexOf(n) > -1 || (n.length > 1 && ini.indexOf(n) === 0);
    });
  };

  Section.prototype.visible = function () {
    var s = this, list = s.items.filter(function (g) { return s.matches(g); });
    if (s.state.sort === "az") list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    else if (s.state.sort === "new") list.sort(function (a, b) { return (Date.parse(b.added) || 0) - (Date.parse(a.added) || 0); });
    return list;
  };

  Section.prototype.card = function (g) {
    var s = this, li = el("li");
    var b = g.newtab ? el("a", "card") : el("button", "card");
    if (g.newtab) { b.href = g.url; b.target = "_blank"; b.rel = "noopener"; } else b.type = "button";

    var art = el("span", "art");
    art.setAttribute("aria-hidden", "true");
    if (g.thumb) {
      var img = document.createElement("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.width = 320; img.height = 200;
      img.onerror = function () { art.textContent = g.icon || g.title.charAt(0); };
      img.src = g.thumb;
      art.appendChild(img);
    } else art.textContent = g.icon || g.title.charAt(0);

    b.appendChild(art);
    b.appendChild(el("span", "name", g.title));
    if (g.category) b.appendChild(el("span", "cat", g.category));
    if (!g.newtab) b.addEventListener("click", function () { s.lastCard = b; s.open(g); });
    li.appendChild(b);
    if (isNew(g)) li.appendChild(el("span", "badge", "New"));

    var f = el("button", "fav");
    f.type = "button";
    var paint = function () {
      var on = s.favs.indexOf(g.id) > -1;
      f.textContent = on ? "\u2605" : "\u2606";
      f.setAttribute("aria-pressed", String(on));
      f.setAttribute("aria-label", (on ? "Remove " : "Add ") + g.title + (on ? " from favorites" : " to favorites"));
    };
    paint();
    f.addEventListener("click", function () {
      var i = s.favs.indexOf(g.id);
      if (i > -1) s.favs.splice(i, 1); else s.favs.push(g.id);
      save("gk-fav", favs);
      if (s.state.cat === "__fav") s.renderGrid(); else paint();
    });
    li.appendChild(f);
    return li;
  };

  Section.prototype.renderGrid = function () {
    var s = this, c = s.cfg, list = s.visible(), frag = document.createDocumentFragment();
    s.grid.textContent = "";
    list.forEach(function (g) { frag.appendChild(s.card(g)); });
    s.grid.appendChild(frag);

    var total = s.items.length;
    s.label.textContent = !total ? c.name + " // none yet"
      : list.length === total ? c.name + " // " + total + " loaded"
      : c.name + " // " + list.length + " of " + total + " match";

    s.empty.textContent = "";
    s.empty.hidden = list.length > 0;
    if (list.length) return;
    if (!total) { s.empty.textContent = c.emptyNone; return; }
    if (s.state.cat === "__fav" && !s.state.query) { s.empty.textContent = "No favorites yet. Tap the star on a card to save it here."; return; }

    s.empty.appendChild(document.createTextNode(c.emptyNoMatch + " "));
    var clear = el("button", "pill", "Clear search");
    clear.type = "button";
    clear.addEventListener("click", function () {
      s.q.value = ""; s.state.query = ""; s.state.cat = "All";
      Array.prototype.forEach.call(s.tabs.children, function (t) { t.setAttribute("aria-pressed", String(t.dataset.cat === "All")); });
      s.renderGrid(); s.q.focus();
    });
    s.empty.appendChild(clear);
    var picks = s.items.slice().sort(function () { return Math.random() - .5; }).slice(0, 3);
    if (picks.length) {
      s.empty.appendChild(el("span", "try", " Try: "));
      picks.forEach(function (g) {
        var t = el("button", "pill", g.title);
        t.type = "button";
        t.addEventListener("click", function () { s.q.value = g.title; s.state.query = g.title; s.state.cat = "All"; s.renderGrid(); });
        s.empty.appendChild(t);
      });
    }
  };

  /* ---------- Routing ----------
     #/ Games   #/play/<id> a game   #/eagler Eagler Hub   #/eagler/<id> a client
     Old links of the form #/<id> still open the game. */
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return null; } }

  function parse() {
    var h = location.hash, m, id;
    if ((m = h.match(/^#\/eagler\/(.+)$/))) { id = decode(m[1]); return { sec: eagler, item: id === null ? null : eagler.find(id) }; }
    if (/^#\/settings\/?$/.test(h)) return { sec: settings, item: null };
    if (/^#\/eagler\/?$/.test(h)) return { sec: eagler, item: null };
    if ((m = h.match(/^#\/play\/(.+)$/))) { id = decode(m[1]); return { sec: games, item: id === null ? null : games.find(id) }; }
    if ((m = h.match(/^#\/(.+)$/)) && RESERVED.indexOf(m[1]) < 0) { id = decode(m[1]); return { sec: games, item: id === null ? null : games.find(id) }; }
    return { sec: games, item: null };
  }

  function showView(sec) {
    games.view.hidden = sec !== games;
    eagler.view.hidden = sec !== eagler;
    settings.view.hidden = sec !== settings;
    $("nav-settings").setAttribute("aria-current", sec === settings ? "page" : "false");
    if (sec === settings && window.GK && GK.renderSettings) GK.renderSettings();
    $("nav-games").setAttribute("aria-current", sec === games ? "page" : "false");
    $("nav-eagler").setAttribute("aria-current", sec === eagler ? "page" : "false");
    if (player.hidden) {
      if (sec === eagler) document.title = "Eagler Hub | " + SITE.name;
      else if (sec === settings) document.title = "Settings | " + SITE.name;
      else document.title = SITE.name;
    }
  }

  function openItem(sec, g) {
    active = sec;
    if (frame.getAttribute("data-id") !== sec.cfg.p + ":" + g.id) {
      frame.setAttribute("data-id", sec.cfg.p + ":" + g.id);
      /* "isolate": true in games.json drops allow-same-origin so the game can't touch this page. */
      frame.setAttribute("sandbox", g.isolate ? sec.cfg.sandbox.replace("allow-same-origin ", "") : sec.cfg.sandbox);
      frame.setAttribute("allow", sec.cfg.allow);
      frame.title = g.title;
      setLoading(true);
      setFrame(g.url);
      checkExists(g.url);
    }
    ptitle.textContent = g.title;
    backBtn.textContent = sec.cfg.backText;
    newtab.hidden = !sec.cfg.showNewtab;
    newtab.href = g.url;
    player.hidden = false;
    document.body.classList.add("playing");
    document.dispatchEvent(new CustomEvent("gk:open", { detail: { p: sec.cfg.p, item: g } }));
    document.title = g.title + " | " + (sec === eagler ? "Eagler Hub | " : "") + SITE.name;
  }

  function closeItem() {
    if (player.hidden) return;
    var sec = active;
    player.hidden = true;
    frame.removeAttribute("data-id");
    checkToken++; hideErr(); setLoading(false);
    setFrame("about:blank");
    document.body.classList.remove("playing");
    active = null;
    /* put the tab name back to the page now showing */
    document.title = (!eagler.view.hidden ? "Eagler Hub | " : !settings.view.hidden ? "Settings | " : "") + SITE.name;
    document.dispatchEvent(new CustomEvent("gk:close"));
    if (sec && sec.lastCard && document.body.contains(sec.lastCard)) sec.lastCard.focus();
  }

  /* Going into or out of a game animates the whole screen as one change */
  function smoothRoute() {
    var toGame = !!parse().item, inGame = document.body.classList.contains("playing");
    var root = document.documentElement;
    if (toGame === inGame || !document.startViewTransition || root.classList.contains("no-anim") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) { route(); return; }
    root.classList.add("vt");
    var change = document.startViewTransition(function () {
      route();
      /* give the header buttons a moment to move into the game bar */
      return new Promise(function (done) { setTimeout(done, 0); });
    });
    change.finished.finally(function () { root.classList.remove("vt"); });
  }
  function route() {
    var r = parse();
    showView(r.sec);
    if (r.item) openItem(r.sec, r.item); else closeItem();
  }

  /* ---------- Player controls ---------- */
  backBtn.addEventListener("click", function () { location.replace(active ? active.cfg.home : "#/"); });

  $("reload").addEventListener("click", function () {
    var r = parse();
    if (!r.item) return;
    setFrame("about:blank");
    checkExists(r.item.url);
    setTimeout(function () { setLoading(true); setFrame(r.item.url); }, 30);
  });

  var fs = $("fs");
  if (frame.requestFullscreen) fs.addEventListener("click", function () { frame.requestFullscreen(); });
  else fs.hidden = true;

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !player.hidden && !document.fullscreenElement) { backBtn.click(); return; }
    /* "/" jumps to search, like most sites */
    if (e.key === "/" && games && player.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var t = e.target && e.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
      var sec = parse().sec;
      if (!sec.q) return;
      e.preventDefault();
      sec.q.focus();
    }
  });

  /* ---------- Start: load games.json, then build the page ---------- */
  var BASE_ALLOW = "fullscreen; autoplay; gamepad; clipboard-read; clipboard-write; keyboard-map; midi; screen-wake-lock";
  var SANDBOX = "allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads allow-presentation allow-orientation-lock";

  function start(data) {
    games = new Section({
      p: "g", view: "games-view", name: "Games", allLabel: "All games",
      items: data.games, itemHash: "#/play/", home: "#/", backText: "Back to games",
      emptyNone: "No games yet. Add one in games.json.",
      emptyNoMatch: "No games match.",
      sandbox: SANDBOX,
      allow: BASE_ALLOW + "; accelerometer; gyroscope; encrypted-media; picture-in-picture"
    });
    eagler = new Section({
      p: "e", view: "eagler-view", name: "Eagler Hub", allLabel: "All",
      items: data.eagler, itemHash: "#/eagler/", home: "#/eagler", backText: "Back to Eagler Hub",
      emptyNone: "Nothing here yet. Add one in games.json.",
      emptyNoMatch: "No matches.",
      sandbox: SANDBOX, allow: BASE_ALLOW, showNewtab: true
    });
    window.addEventListener("hashchange", smoothRoute);
    document.dispatchEvent(new CustomEvent("gk:ready", { detail: data }));
    route();
  }

  fetch("games.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(start)
    .catch(function (err) {
      var m = $("g-empty");
      m.hidden = false;
      m.textContent = "Could not load games.json (" + err.message + "). If you opened index.html straight from your computer, run a local server instead, for example: python3 -m http.server";
      $("g-label").textContent = "Games // error";
    });
})();
