/* Utkarsh Barethiya - portfolio interactions */
(function () {
  "use strict";

  // Signal JS is active (enables scroll-reveal; without JS, content stays visible)
  document.documentElement.classList.add("js");

  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      links.classList.toggle("open");
    });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { links.classList.remove("open"); });
    });
  }

  // Mobile sidebar menu (homepage + writeups)
  var sMenu = document.querySelector(".s-menu");
  var sBar = sMenu ? sMenu.closest(".sidebar") : null;
  if (sMenu && sBar) {
    var setMenu = function (open) {
      sBar.classList.toggle("menu-open", open);
      sMenu.setAttribute("aria-expanded", open ? "true" : "false");
      sMenu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    sMenu.addEventListener("click", function () {
      setMenu(!sBar.classList.contains("menu-open"));
    });
    sBar.querySelectorAll(".s-nav a, .browse a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  // Navbar shadow on scroll
  var nav = document.querySelector(".nav");
  function onScroll() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Typing effect for the role line
  var typeEl = document.getElementById("role-type");
  if (typeEl) {
    var roles = [
      "Penetration Tester",
      "Red Team Operator",
      "Security Consultant",
      "Bug Bounty Hunter"
    ];
    var ri = 0, ci = 0, deleting = false;
    function tick() {
      var word = roles[ri];
      typeEl.textContent = word.substring(0, ci);
      if (!deleting && ci < word.length) {
        ci++; setTimeout(tick, 70);
      } else if (!deleting && ci === word.length) {
        deleting = true; setTimeout(tick, 1600);
      } else if (deleting && ci > 0) {
        ci--; setTimeout(tick, 35);
      } else {
        deleting = false; ri = (ri + 1) % roles.length; setTimeout(tick, 260);
      }
    }
    tick();
  }

  // Scroll reveal
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // Active nav link on scroll
  var sections = document.querySelectorAll("section[id]");
  var navAnchors = document.querySelectorAll(".nav-links a[href^='#'], .s-nav a[href^='#']");
  function spy() {
    var pos = window.scrollY + 120;
    var current = "";
    sections.forEach(function (s) {
      if (pos >= s.offsetTop) current = s.id;
    });
    navAnchors.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + current);
    });
  }
  window.addEventListener("scroll", spy, { passive: true });
  spy();

  // Year
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  // Writeups "Jump to a section" rail: accordion - only the current phase is open
  var tocRail = document.querySelector(".toc-rail");
  var tocRailUl = tocRail ? tocRail.querySelector("ul") : null;
  var tocLinks = tocRail ? tocRail.querySelectorAll("a[href^='#']") : [];
  if (tocLinks.length && tocRailUl) {
    var topLis = Array.prototype.filter.call(tocRailUl.children, function (n) { return n.tagName === "LI"; });
    topLis.forEach(function (li) {
      if (li.querySelector(":scope > ul")) {
        li.classList.add("has-children", "collapsed");
        var link = li.querySelector(":scope > a");
        if (link) link.addEventListener("click", function () { openOnly(li); });
      }
    });
    // open exactly one top-level section (accordion); null collapses them all
    function openOnly(targetLi) {
      topLis.forEach(function (li) {
        if (li.classList.contains("has-children"))
          li.classList.toggle("collapsed", li !== targetLi);
      });
    }
    var heads = [];
    tocLinks.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      var el = document.getElementById(id);
      if (el) heads.push({ a: a, el: el });
    });
    function tocSpy() {
      var cur = null;
      heads.forEach(function (h) { if (h.el.getBoundingClientRect().top <= 140) cur = h.a; });
      tocLinks.forEach(function (a) { a.classList.remove("toc-active"); });
      if (cur) {
        cur.classList.add("toc-active");
        // find the top-level phase the active heading belongs to, open only it
        var li = cur.closest("li");
        var topLi = (li && li.parentElement === tocRailUl) ? li
                    : (li ? li.parentElement.closest("li") : null);
        openOnly(topLi && topLi.classList.contains("has-children") ? topLi : null);
      }
    }
    window.addEventListener("scroll", tocSpy, { passive: true });
    tocSpy();
  }

  // Homepage "Latest writeups": arrows + drag-to-slide + edge fade
  var ctrack = document.getElementById("cert-track");
  if (ctrack) {
    var cwrap = ctrack.closest(".cert-carousel") || ctrack;
    var ccPrev = document.getElementById("cc-prev");
    var ccNext = document.getElementById("cc-next");
    function ccAmount() { return Math.max(320, Math.round(ctrack.clientWidth * 0.85)); }
    function ccFade() {
      var max = ctrack.scrollWidth - ctrack.clientWidth - 1;
      var scrollable = max > 2;
      cwrap.classList.toggle("can-left", ctrack.scrollLeft > 6);
      cwrap.classList.toggle("can-right", scrollable && ctrack.scrollLeft < max - 4);
      if (ccPrev) { ccPrev.disabled = !scrollable || ctrack.scrollLeft <= 4; }
      if (ccNext) { ccNext.disabled = !scrollable || ctrack.scrollLeft >= max - 4; }
    }
    if (ccPrev) ccPrev.addEventListener("click", function () { ctrack.scrollBy({ left: -ccAmount(), behavior: "smooth" }); });
    if (ccNext) ccNext.addEventListener("click", function () { ctrack.scrollBy({ left: ccAmount(), behavior: "smooth" }); });
    ctrack.addEventListener("scroll", ccFade, { passive: true });
    window.addEventListener("resize", ccFade);
    ccFade();
    requestAnimationFrame(ccFade);
    window.addEventListener("load", ccFade);
    // click-and-drag to slide (mouse); touch/trackpad already scroll natively
    var down = false, moved = false, startX = 0, startLeft = 0;
    ctrack.addEventListener("mousedown", function (e) {
      down = true; moved = false; startX = e.pageX; startLeft = ctrack.scrollLeft;
      ctrack.classList.add("dragging");
    });
    window.addEventListener("mousemove", function (e) {
      if (!down) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 4) moved = true;
      ctrack.scrollLeft = startLeft - dx;
    });
    window.addEventListener("mouseup", function () {
      down = false;
      ctrack.classList.remove("dragging");
    });
    // if the pointer actually dragged, swallow the click so it doesn't navigate
    ctrack.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    ctrack.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  // ---- Likes (shared count via your own Cloudflare Worker + KV) -----------
  // Count is REAL and SHARED across visitors: read-only on load (/get), and
  // incremented once per visitor on click (/hit). One-way - no dislike - and
  // a visitor's like is remembered in their browser so they can't re-increment
  // from the UI. Worker source lives in like-counter/worker.js.
  // To move backends, change LIKES_BASE and the CSP connect-src host.
  var LIKES_BASE = "https://crackthehack-likes.utkarshbarethiya01.workers.dev";

  document.querySelectorAll(".like-btn[data-like]").forEach(function (btn) {
    var slug = btn.getAttribute("data-like");
    var countEl = btn.querySelector(".like-count");
    var liked = false;
    try { liked = localStorage.getItem("liked:" + slug) === "1"; } catch (e) {}
    if (liked) btn.classList.add("liked");

    function render(n) { if (countEl && typeof n === "number") countEl.textContent = n; }

    // Load the current shared total (does NOT increment)
    fetch(LIKES_BASE + "/get/" + encodeURIComponent(slug))
      .then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .then(function (d) { render(d.value || 0); })
      .catch(function () {});

    btn.addEventListener("click", function () {
      if (btn.classList.contains("liked")) return; // one-way per visitor
      btn.classList.add("liked");
      try { localStorage.setItem("liked:" + slug, "1"); } catch (e) {}
      fetch(LIKES_BASE + "/hit/" + encodeURIComponent(slug))
        .then(function (r) { return r.json(); })
        .then(function (d) { render(d.value); })
        .catch(function () {}); // offline: keep liked state, count refreshes next load
    });
  });

  // Contact form (Web3Forms) - AJAX submit for inline feedback
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = document.getElementById("form-status");
      var btn = form.querySelector("button[type=submit]");
      var original = btn.textContent;
      btn.disabled = true; btn.textContent = "Sending…";
      if (status) { status.textContent = ""; status.style.color = ""; }
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.success) {
            if (status) { status.textContent = "Thanks - your message has been sent."; status.style.color = "#34d399"; }
            form.reset();
          } else {
            if (status) { status.textContent = "Something went wrong. Please email me directly."; status.style.color = "#f87171"; }
          }
        })
        .catch(function () {
          if (status) { status.textContent = "Network error. Please email me directly."; status.style.color = "#f87171"; }
        })
        .finally(function () { btn.disabled = false; btn.textContent = original; });
    });
  }

  // About-section terminal bot: auto-types random commands on a loop
  var termBody = document.getElementById("about-term");
  if (termBody) {
    var pool = [
      ["whoami", "utkarsh - security consultant & pentester"],
      ["cat ./location", "Dublin, IE - open to roles"],
      ["ls hall-of-fame/", "dell  swiggy  bigbasket  viator  tripadvisor"],
      ["cat certs.txt", "CRTP - CEHv11 - eJPT"],
      ["bloodhound --shortest-path", "target: DA  ->  path found (as usual)"],
      ["nmap -sV 10.10.10.0/24", "3 hosts up - 7 services - 0 excuses"],
      ["hashcat -m 1000 ntlm.txt", "recovered: ********  (not telling)"],
      ["curl -s /status", '{ "available": true, "coffee": "required" }'],
      ["./enumerate.sh", "enumerating... found 1 misconfig (there is always one)"]
    ];
    var MAX = 8, order = [], oi = 0;
    function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
    function shuffle() { order = pool.map(function (_, i) { return i; }); for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; } oi = 0; }
    function trim() { while (termBody.children.length > MAX) termBody.removeChild(termBody.firstChild); }
    function line(htmlStr) { var d = document.createElement("div"); d.className = "tb-line"; d.innerHTML = htmlStr; termBody.appendChild(d); trim(); return d; }
    function typeCmd(el, text, cb) {
      var i = 0;
      (function step() {
        if (i <= text.length) {
          el.innerHTML = '<span class="tb-pr">$</span> <span class="tb-cmd">' + esc(text.slice(0, i)) + '</span><span class="tb-cur"></span>';
          i++; setTimeout(step, 38 + Math.random() * 45);
        } else {
          el.innerHTML = '<span class="tb-pr">$</span> <span class="tb-cmd">' + esc(text) + '</span>';
          if (cb) cb();
        }
      })();
    }
    function run() {
      if (oi >= order.length) shuffle();
      var pair = pool[order[oi++]];
      var l = line("");
      typeCmd(l, pair[0], function () {
        setTimeout(function () {
          line('<span class="tb-out">' + esc(pair[1]) + '</span>');
          setTimeout(run, 900 + Math.random() * 900);
        }, 260);
      });
    }
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      termBody.innerHTML = "";
      line('<span class="tb-pr">$</span> <span class="tb-cmd">whoami</span>');
      line('<span class="tb-out">utkarsh - security consultant & pentester</span>');
      line('<span class="tb-pr">$</span> <span class="tb-cmd">cat certs.txt</span>');
      line('<span class="tb-out">CRTP - CEHv11 - eJPT - available for roles</span>');
    } else {
      shuffle();
      termBody.innerHTML = "";
      line('<span class="tb-out">crackthehack portfolio shell - type nothing, watch everything</span>');
      setTimeout(run, 600);
    }
  }
})();

/* ---- Writeups index: in-page category filter (no page reload) ---- */
(function () {
  var results = document.getElementById("wu-results");
  if (!results) return; // only on the writeups index
  var list = document.getElementById("wu-list");
  var cards = [].slice.call(list.querySelectorAll(".wu-card"));
  var title = document.getElementById("wu-results-title");
  var countEl = document.getElementById("wu-results-count");
  var soon = document.getElementById("wu-soon");
  var links = [].slice.call(document.querySelectorAll(".browse [data-filter]"));
  var dropdowns = [].slice.call(document.querySelectorAll(".browse details.cat"));
  var labels = {};
  links.forEach(function (a) {
    var nm = a.querySelector(".cat-name");
    labels[a.getAttribute("data-filter")] = nm ? nm.textContent.trim() : a.textContent.trim();
  });

  function setActive(cat) {
    links.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-filter") === cat);
    });
  }
  function showFilter(cat) {
    results.classList.remove("wu-hide");
    title.textContent = cat === "all" ? "All writeups" : (labels[cat] || cat);
    var shown = 0;
    cards.forEach(function (c) {
      var match = cat === "all" || c.getAttribute("data-category") === cat;
      c.classList.toggle("wu-hide", !match);
      if (match) shown++;
    });
    if (shown === 0) {
      list.classList.add("wu-hide");
      soon.classList.remove("wu-hide");
      countEl.textContent = "";
    } else {
      list.classList.remove("wu-hide");
      soon.classList.add("wu-hide");
      countEl.textContent = shown + (shown === 1 ? " writeup" : " writeups");
    }
    dropdowns.forEach(function (d) { d.open = d.getAttribute("data-cat") === cat; });
    setActive(cat);
  }
  function fromHash() {
    var m = (location.hash || "").match(/cat=([^&]+)/);
    if (m) showFilter(decodeURIComponent(m[1]));
    else showFilter("all");
  }

  // Plain links (All writeups, "soon" categories): filter in place.
  links.filter(function (a) { return a.tagName === "A"; }).forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var cat = a.getAttribute("data-filter");
      if (location.hash !== "#cat=" + cat) history.pushState(null, "", "#cat=" + cat);
      showFilter(cat);
    });
  });
  // Dropdown categories: summary opens the tree + filters the panel; clicking the
  // already-open one again collapses it back to all writeups (we drive open/close).
  dropdowns.forEach(function (d) {
    var sum = d.querySelector("summary");
    if (!sum) return;
    sum.addEventListener("click", function (e) {
      e.preventDefault();
      var cat = d.getAttribute("data-cat");
      if (d.open && location.hash === "#cat=" + cat) {
        history.pushState(null, "", "#cat=all");
        showFilter("all");
      } else {
        if (location.hash !== "#cat=" + cat) history.pushState(null, "", "#cat=" + cat);
        showFilter(cat);
      }
    });
  });
  var back = document.getElementById("wu-back");
  if (back) back.addEventListener("click", function () {
    history.pushState(null, "", "#cat=all");
    showFilter("all");
  });
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("popstate", fromHash);
  fromHash();
})();

/* POC image lightbox */
document.addEventListener("DOMContentLoaded", () => {
    const images = document.querySelectorAll(".post-body figure img");

    if (!images.length) return;

    const lightbox = document.createElement("div");
    lightbox.className = "image-lightbox";
    lightbox.innerHTML = `
        <button class="close-lightbox" aria-label="Close">&times;</button>
        <img src="" alt="Zoomed POC screenshot">
    `;

    document.body.appendChild(lightbox);

    const zoomImage = lightbox.querySelector("img");
    const closeButton = lightbox.querySelector(".close-lightbox");

    images.forEach(image => {
        image.addEventListener("click", () => {
            zoomImage.src = image.src;
            zoomImage.alt = image.alt;
            lightbox.classList.add("active");
        });
    });

    const closeLightbox = () => {
        lightbox.classList.remove("active");
        zoomImage.src = "";
    };

    closeButton.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeLightbox();
    });
});

/* CRTO in-progress popover (no redirect) */
(function(){
  var card=document.querySelector('.cert-ip');
  if(!card) return;
  var t;
  function close(){ card.classList.remove('is-open'); clearTimeout(t); }
  card.addEventListener('click', function(){
    var open=card.classList.toggle('is-open');
    clearTimeout(t);
    if(open){ t=setTimeout(close,5000); }
  });
  document.addEventListener('click', function(e){
    if(card.classList.contains('is-open') && !card.contains(e.target)) close();
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') close(); });
})();
