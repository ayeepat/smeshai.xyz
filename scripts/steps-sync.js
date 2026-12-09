// смэш — step rail that follows a demo video.
//   <ol data-steps-for="videoId"> with children [data-at="seconds"]: the step whose
//   time range holds video.currentTime gets .is-active and a thin progress line (--p).
//   Clicking a step (or its number button) jumps the video to that step.
//   Without JS, or until the video plays, every step stays fully visible.

(function () {
  function init(rail) {
    var video = document.getElementById(rail.getAttribute("data-steps-for"));
    if (!video) return;
    var steps = Array.prototype.slice.call(rail.querySelectorAll("[data-at]"));
    var marks = steps.map(function (s) { return parseFloat(s.getAttribute("data-at")) || 0; });
    if (!steps.length) return;

    var active = -1;
    var raf = 0;

    function indexAt(t) {
      var i = 0;
      for (var k = 0; k < marks.length; k++) if (t >= marks[k] - 0.01) i = k;
      return i;
    }

    function render() {
      var t = video.currentTime || 0;
      var i = indexAt(t);
      if (i !== active) {
        steps.forEach(function (s, k) {
          s.classList.toggle("is-active", k === i);
          if (k !== i) s.style.removeProperty("--p");
        });
        active = i;
      }
      var end = i + 1 < marks.length ? marks[i + 1] : (video.duration || marks[i] + 1);
      var p = Math.max(0, Math.min(1, (t - marks[i]) / Math.max(0.01, end - marks[i])));
      steps[i].style.setProperty("--p", p.toFixed(3));
    }

    function loop() {
      render();
      raf = video.paused ? 0 : requestAnimationFrame(loop);
    }

    // Steps dim and fold only once the video is actually playing: on touch
    // devices it waits on its poster, and then every step stays readable.
    video.addEventListener("play", function () {
      rail.classList.add("is-synced");
      if (!raf) raf = requestAnimationFrame(loop);
    });
    video.addEventListener("seeked", render);
    video.addEventListener("loadedmetadata", render);
    video.addEventListener("pause", render);

    function jump(k) {
      try { video.currentTime = marks[k]; } catch (e) {}
      render();
      if (video.paused) {
        var pr = video.play();
        if (pr && typeof pr.catch === "function") pr.catch(function () {});
        var wrap = video.parentElement;
        if (wrap && wrap.classList.contains("tap-to-play")) wrap.classList.add("is-playing");
      }
    }

    steps.forEach(function (s, k) {
      // the number becomes a real button for keyboard and screen-reader users
      var num = s.querySelector(".hiw-step-num");
      if (num && num.tagName !== "BUTTON") {
        var b = document.createElement("button");
        b.type = "button";
        b.className = num.className;
        b.textContent = num.textContent;
        b.setAttribute("aria-label", "Показать шаг " + (k + 1) + " в видео");
        num.parentNode.replaceChild(b, num);
      }
      s.addEventListener("click", function (e) {
        if (e.target.closest("a")) return; // links inside a step keep working
        jump(k);
      });
    });

    if (!video.paused) rail.classList.add("is-synced");
    render();
  }

  function boot() {
    document.querySelectorAll("[data-steps-for]").forEach(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
