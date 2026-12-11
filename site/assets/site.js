// Theme toggle, copy buttons, contents highlighting and the check filter. No dependencies, no tracking.
(function () {
  var root = document.documentElement;
  var themeBtn = document.getElementById("theme");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("shipseo-theme", root.dataset.theme); } catch (e) {}
  });

  document.querySelectorAll(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = document.getElementById(b.dataset.copy).textContent.replace(/^\$ /gm, "").replace(/^> /gm, "");
      var done = function () {
        b.textContent = "Copied"; b.setAttribute("data-done", "");
        setTimeout(function () { b.textContent = "Copy"; b.removeAttribute("data-done"); }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
    });
  });

  // On small screens the contents box starts closed and closes again after a jump.
  var box = document.getElementById("sidebox");
  var wide = matchMedia("(min-width: 1000px)");
  if (box) {
    var sync = function () { box.open = wide.matches; };
    sync();
    if (wide.addEventListener) wide.addEventListener("change", sync);
    box.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { if (!wide.matches) box.open = false; });
    });
  }

  // Highlight the section in view.
  var links = {};
  document.querySelectorAll(".side a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  var sections = Array.prototype.filter.call(document.querySelectorAll("main section[id]"), function (s) { return links[s.id]; });
  if ("IntersectionObserver" in window && sections.length) {
    var current = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (current) current.classList.remove("on");
        current = links[e.target.id];
        current.classList.add("on");
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    sections.forEach(function (s) { io.observe(s); });
  }

  // Filter the check table.
  var q = document.getElementById("q");
  var table = document.getElementById("checktable");
  if (q && table) {
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    var out = document.getElementById("qn");
    q.addEventListener("input", function () {
      var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      var n = 0;
      rows.forEach(function (r) {
        var text = r.textContent.toLowerCase();
        var show = terms.every(function (t) { return text.indexOf(t) !== -1; });
        r.hidden = !show;
        if (show) n++;
      });
      out.textContent = n === 1 ? "1 check" : n + " checks";
    });
  }
})();
