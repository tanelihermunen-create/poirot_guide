// A tiny slide player. No libraries needed.
// Keys: Right / Down / Space / PageDown = next, Left / Up / PageUp = previous, Home / End = first / last.
// The URL ends in #3 when you are on slide 3, so you can link straight to a slide.

(function () {
  var stage = document.getElementById("stage");
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var progress = document.getElementById("progress");
  var current = 0;

  // Working aid: open index.html?numbers to show the slide number in the top-right corner. Normal visitors never see it.
  var label = null;
  if (/[?&]numbers\b/.test(location.search)) {
    label = document.createElement("div");
    label.id = "work-number";
    stage.appendChild(label);
  }

  function show(index) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach(function (slide, i) {
      slide.classList.toggle("active", i === current);
    });
    if (label) label.textContent = (current + 1) + " / " + slides.length;
    progress.style.width = ((current + 1) / slides.length) * 100 + "%";
    history.replaceState(null, "", "#" + (current + 1));
    closeHotspots(null);
  }

  // Hotspots: click a numbered dot to open its explanation; click it again (or another one) to close.
  function tipFor(spot) {
    return spot ? document.getElementById(spot.getAttribute("data-tip")) : null;
  }

  function closeHotspots(except) {
    Array.prototype.forEach.call(document.querySelectorAll(".hotspot.open, .tip.open"), function (item) {
      if (item !== except && item !== tipFor(except)) item.classList.remove("open");
    });
  }

  // Wrap each explanation's text in one element, so a box that is always two lines tall can center it.
  Array.prototype.forEach.call(document.querySelectorAll(".tip"), function (tip) {
    var text = document.createElement("span");
    text.innerHTML = tip.innerHTML;
    tip.innerHTML = "";
    tip.appendChild(text);
  });

  // The address can end in a slide number (#8) or in the name of a slide (#part-2), which keeps working if slides move.
  function slideFromHash() {
    var hash = location.hash.slice(1);
    var number = parseInt(hash, 10);
    if (!isNaN(number)) return number - 1;
    var index = slides.indexOf(document.getElementById(hash));
    return index === -1 ? NaN : index;
  }

  // Shrink or grow the 1280 x 720 stage so it always fits the window.
  function fit() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  }

  document.addEventListener("keydown", function (event) {
    var next = ["ArrowRight", "ArrowDown", " ", "PageDown"];
    var previous = ["ArrowLeft", "ArrowUp", "PageUp"];
    if (next.indexOf(event.key) !== -1) { event.preventDefault(); show(current + 1); }
    else if (previous.indexOf(event.key) !== -1) { event.preventDefault(); show(current - 1); }
    else if (event.key === "Home") { show(0); }
    else if (event.key === "End") { show(slides.length - 1); }
  });

  // Click the right 2/3 of the screen for next, the left 1/3 for previous.
  document.addEventListener("click", function (event) {
    if (event.target.closest("a, .tip")) return;   // clicking a link or an open explanation should not also change the slide
    var swap = event.target.closest(".view-switch");
    if (swap) {   // a view-switch dot shows the other view of the same screenshot, and does not change the slide
      swap.closest(".view").classList.remove("active");
      document.getElementById(swap.getAttribute("data-show")).classList.add("active");
      closeHotspots(null);   // an open explanation belongs to the view we just left
      swap.blur();
      return;
    }
    if (event.target.closest(".arrow, .flow-down")) return;   // the arrows are part of the flow chart: a click on one does not change the slide
    var node = event.target.closest(".node, .decision");
    if (node && node.classList.contains("restart")) {   // "Back to Pick test case" wipes the chart clean, ready for the next test case
      var chartToReset = node.closest(".flow");
      chartToReset.className = "flow";
      Array.prototype.forEach.call(chartToReset.querySelectorAll(".outcome.chosen"), function (button) { button.classList.remove("chosen"); });
      Array.prototype.forEach.call(chartToReset.querySelectorAll(".done"), function (box) { box.classList.remove("done"); });
      node.blur();
      return;
    }
    if (node) {   // a flow chart box or decision turns green (done) or back again, and does not change the slide
      node.classList.toggle("done");
      node.blur();
      return;
    }
    var outcome = event.target.closest(".outcome");
    if (outcome) {   // an outcome (PASS, PWB, FAIL or BLOCKED) shows its path; clicking it again hides it
      var chart = outcome.closest(".flow");
      var name = "out-" + outcome.getAttribute("data-outcome");
      var shown = chart.classList.contains(name);
      chart.classList.remove("out-pass", "out-pwb", "out-fail", "out-blocked", "has-outcome", "d2-yes", "d2-no");
      Array.prototype.forEach.call(chart.querySelectorAll(".outcome"), function (button) { button.classList.remove("chosen"); });
      if (!shown) {
        chart.classList.add(name, "has-outcome");
        outcome.classList.add("chosen");
      }
      outcome.blur();
      return;
    }
    var branch = event.target.closest(".branch");
    if (branch) {   // Yes or No on a flow chart question shows that branch; clicking it again hides it
      var flow = branch.closest(".flow");
      var question = branch.getAttribute("data-decision");
      var choice = "d" + question + "-" + branch.getAttribute("data-path");
      var already = flow.classList.contains(choice);
      flow.classList.remove("d" + question + "-yes", "d" + question + "-no", "d" + question + "-done");
      if (question === "1") {   // a new answer to the first question starts the rest of the chart over
        flow.classList.remove("out-pass", "out-pwb", "out-fail", "out-blocked", "has-outcome", "d2-yes", "d2-no");
        Array.prototype.forEach.call(flow.querySelectorAll(".outcome"), function (button) { button.classList.remove("chosen"); });
      }
      if (!already) flow.classList.add(choice);
      branch.blur();
      return;
    }
    var item = event.target.closest(".check-item");
    if (item) {   // a checklist item turns complete (green check) or back again, and does not change the slide
      item.classList.toggle("done");
      item.blur();   // so the spacebar still moves to the next slide
      return;
    }
    var spot = event.target.closest(".hotspot");
    if (spot) {   // clicking a hotspot opens or closes it, and does not change the slide
      closeHotspots(spot);
      spot.classList.add("seen");
      var open = spot.classList.toggle("open");
      tipFor(spot).classList.toggle("open", open);
      spot.blur();   // so the spacebar still moves to the next slide
      return;
    }
    show(event.clientX < window.innerWidth / 3 ? current - 1 : current + 1);
  });

  // Swipe on touch screens.
  var touchStartX = null;
  document.addEventListener("touchstart", function (event) { touchStartX = event.touches[0].clientX; });
  document.addEventListener("touchend", function (event) {
    if (touchStartX === null) return;
    var distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 50) show(distance < 0 ? current + 1 : current - 1);
    touchStartX = null;
  });

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", function () {
    var n = slideFromHash();
    if (!isNaN(n)) show(n);
  });

  fit();
  var start = slideFromHash();
  show(isNaN(start) ? 0 : start);
})();
