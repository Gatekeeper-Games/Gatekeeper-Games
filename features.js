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
