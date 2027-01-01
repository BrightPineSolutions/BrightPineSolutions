/* ============================================================
   BrightPine Solutions — reusable image slideshow
   Markup: .slider > .slider-viewport > .slider-track > .slide*
   (controls and dots are generated). Slides always move
   RIGHT -> LEFT when advancing (a clone of the first slide lets the
   loop continue in the same direction). Supports prev/next buttons,
   dots, touch swipe, arrow keys, hover/focus pause and
   prefers-reduced-motion. Usage: window.BPSlider.init(element)
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ICON_PREV = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 6l-6 6 6 6"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 6l6 6-6 6"/></svg>';

  function init(root) {
    if (!root || root.__bpSlider) return;
    var track = root.querySelector(".slider-track");
    var slides = Array.prototype.slice.call(track.children);
    var n = slides.length;
    root.__bpSlider = true;
    if (n < 2) { root.classList.add("single"); return; } // nothing to slide

    var interval = parseInt(root.getAttribute("data-autoplay"), 10) || 5000;
    var idx = 0, busy = false, timer = null, hovering = false, visible = true, holdUntil = 0, fallback = null;

    // Clone of the first slide, appended at the end, so after the last slide
    // the track keeps moving right-to-left onto slide 1, then snaps back to 0.
    var clone = slides[0].cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);

    // Controls
    var prev = document.createElement("button");
    prev.type = "button"; prev.className = "slider-btn prev"; prev.setAttribute("aria-label", "Previous image"); prev.innerHTML = ICON_PREV;
    var next = document.createElement("button");
    next.type = "button"; next.className = "slider-btn next"; next.setAttribute("aria-label", "Next image"); next.innerHTML = ICON_NEXT;
    var dotsEl = document.createElement("div");
    dotsEl.className = "slider-dots";
    var dots = slides.map(function (_, i) {
      var d = document.createElement("button");
      d.type = "button"; d.setAttribute("aria-label", "Go to image " + (i + 1));
      d.addEventListener("click", function () { userAction(); goTo(i); });
      dotsEl.appendChild(d);
      return d;
    });
    root.appendChild(prev); root.appendChild(next); root.appendChild(dotsEl);
    if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "0");

    function paintDots() {
      dots.forEach(function (d, i) {
        var on = i === idx % n;
        d.classList.toggle("active", on);
        if (on) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
    }
    function place(i, animate) {
      track.style.transition = animate && !reduceMotion ? "" : "none";
      track.style.transform = "translate3d(" + (-i * 100) + "%,0,0)";
      idx = i;
      paintDots();
    }
    function settle() {
      clearTimeout(fallback);
      if (idx === n) place(0, false); // snapped off the clone onto the real first slide
      busy = false;
    }
    track.addEventListener("transitionend", function (e) { if (e.target === track) settle(); });
    function move(i) {
      busy = true;
      place(i, true);
      // transitionend does not fire when transitions are disabled / tab hidden.
      fallback = setTimeout(settle, reduceMotion ? 0 : 900);
    }

    function goNext() { if (!busy) move(idx + 1); }          // moves the track LEFT
    function goPrev() {
      if (busy) return;
      if (idx === 0) { place(n, false); void track.offsetWidth; } // hop to the clone, then step back
      move(idx - 1);
    }
    function goTo(i) { if (!busy && i !== idx % n) move(i); }

    // ---- Autoplay ----
    function tick() {
      if (hovering || !visible || document.hidden || Date.now() < holdUntil) return;
      goNext();
    }
    function start() {
      stop();
      if (reduceMotion) return;
      timer = setInterval(tick, interval);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    // Manual interaction: pause a little longer, then restart the timer fresh.
    function userAction() { holdUntil = Date.now() + interval * 2; start(); }

    prev.addEventListener("click", function () { userAction(); goPrev(); });
    next.addEventListener("click", function () { userAction(); goNext(); });
    root.addEventListener("mouseenter", function () { hovering = true; });
    root.addEventListener("mouseleave", function () { hovering = false; });
    root.addEventListener("focusin", function () { hovering = true; });
    root.addEventListener("focusout", function () { hovering = false; });
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { userAction(); goPrev(); }
      else if (e.key === "ArrowRight") { userAction(); goNext(); }
    });

    // ---- Touch swipe (swipe left = next, swipe right = previous) ----
    var sx = 0, sy = 0, tracking = false;
    root.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      holdUntil = Date.now() + interval * 2;
    }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        userAction();
        if (dx < 0) goNext(); else goPrev();
      }
    }, { passive: true });

    // Only run while on screen.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { threshold: 0.2 }).observe(root);
    }

    place(0, false);
    start();
  }

  function initAll() {
    Array.prototype.forEach.call(document.querySelectorAll(".slider"), init);
  }
  window.BPSlider = { init: init, initAll: initAll };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();
