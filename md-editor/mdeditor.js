(function () {
  var arts = document.querySelectorAll(".md-anim, .md-sec .art");
  if (!arts.length || !("IntersectionObserver" in window)) {
    return;
  }
  document.querySelectorAll(".md-sec .art").forEach(function (art) {
    art.querySelectorAll(".line").forEach(function (line, i) {
      line.style.setProperty("--n", i);
    });
  });
  document.body.classList.add("md-ready");
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.target.classList.contains("md-anim")) {
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      } else if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
      }
    });
  }, { threshold: 0.25 });
  arts.forEach(function (art) {
    observer.observe(art);
  });
})();
