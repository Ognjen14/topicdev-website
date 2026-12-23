(function () {
  // An example day: start hour, end hour, category
  var day = [
    [7.15, 7.4, "web"], [7.4, 7.6, "comm"],
    [8.6, 9.35, "dev"], [9.35, 9.55, "comm"], [9.6, 10.55, "dev"], [10.55, 10.8, "web"], [10.9, 11.95, "dev"],
    [12.05, 12.25, "comm"], [13.2, 14.05, "work"], [14.05, 14.25, "comm"], [14.3, 15.25, "work"], [15.25, 15.55, "web"], [15.7, 16.7, "work"],
    [18.9, 19.2, "web"], [19.2, 19.4, "comm"], [19.6, 21.3, "ent"], [21.6, 22.6, "game"], [22.75, 23.1, "web"]
  ];
  var names = { dev: "Development", work: "Work", comm: "Communication", ent: "Entertainment", game: "Games", web: "Browsing" };
  var NS = "http://www.w3.org/2000/svg";
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function make(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    for (var key in attrs) {
      el.setAttribute(key, attrs[key]);
    }
    if (parent) {
      parent.appendChild(el);
    }
    return el;
  }

  // Clock position of an hour, 12 at the top
  function at(cx, cy, r, hour) {
    var a = (hour % 12) / 12 * 2 * Math.PI;
    return [(cx + r * Math.sin(a)).toFixed(2), (cy - r * Math.cos(a)).toFixed(2)];
  }

  function arc(cx, cy, r, from, to) {
    var a = at(cx, cy, r, from);
    var b = at(cx, cy, r, to);
    return "M" + a[0] + " " + a[1] + "A" + r + " " + r + " 0 " + (to - from > 6 ? 1 : 0) + " 1 " + b[0] + " " + b[1];
  }

  function clock(hour) {
    var minutes = Math.round(hour * 60) % 1440;
    return ("0" + Math.floor(minutes / 60)).slice(-2) + ":" + ("0" + minutes % 60).slice(-2);
  }

  function length(hours) {
    var minutes = Math.round(hours * 60);
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    return h ? h + " h" + (m ? " " + m + " min" : "") : m + " min";
  }

  function used(until) {
    return day.reduce(function (sum, s) {
      return sum + Math.max(0, Math.min(s[1], until) - s[0]);
    }, 0);
  }

  // Outer ring is midnight to noon, inner ring noon to midnight, as in the app
  function Dial(svg, withNumbers) {
    var c = 220;
    make("circle", { "class": "ring", cx: c, cy: c, r: 152, "stroke-width": 28 }, svg);
    make("circle", { "class": "ring", cx: c, cy: c, r: 119, "stroke-width": 28 }, svg);
    for (var h = 0; h < 12; h++) {
      var big = h % 3 === 0;
      var p = at(c, c, big ? 176 : 178, h);
      var q = at(c, c, 187, h);
      make("line", { "class": big ? "tick big" : "tick", x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, svg);
      if (big && withNumbers) {
        var n = at(c, c, 204, h);
        make("text", { "class": "num", x: n[0], y: +n[1] + 6 }, svg).textContent = h || 12;
      }
    }
    this.segs = day.map(function (s) {
      return make("path", { "class": "seg s-" + s[2], "stroke-width": 28 }, svg);
    });
    this.hand = make("g", { "class": "hand" }, svg);
    make("line", { x1: c, y1: 46, x2: c, y2: 122 }, this.hand);
    this.dot = make("circle", { cx: c, r: 9 }, this.hand);
  }

  Dial.prototype.show = function (hour) {
    var segs = this.segs;
    day.forEach(function (s, i) {
      var end = Math.min(s[1], hour);
      segs[i].setAttribute("d", end > s[0] ? arc(220, 220, s[0] < 12 ? 152 : 119, s[0], end) : "");
    });
    this.hand.setAttribute("transform", "rotate(" + (hour % 12) * 30 + " 220 220)");
    this.dot.setAttribute("cy", hour % 24 < 12 ? 68 : 101);
  };

  // Hero: the visitor's own time on an example day
  var heroSvg = document.getElementById("dc-hero-dial");
  if (heroSvg) {
    var hero = new Dial(heroSvg, true);
    var big = make("text", { "class": "big-text", x: 220, y: 226 }, heroSvg);
    var small = make("text", { "class": "small-text", x: 220, y: 252 }, heroSvg);
    var shown = 0;

    var rest = function () {
      heroSvg.classList.remove("is-hover");
      hero.segs.forEach(function (el) { el.classList.remove("is-on"); });
      big.textContent = length(used(shown));
      small.textContent = "so far today";
    };

    var target = function () {
      var now = new Date();
      var hour = now.getHours() + now.getMinutes() / 60;
      return { hour: hour, until: hour < 9.5 ? 24 : hour };
    };

    var settle = function () {
      var t = target();
      shown = t.until;
      hero.show(shown);
      hero.hand.setAttribute("transform", "rotate(" + (t.hour % 12) * 30 + " 220 220)");
      hero.dot.setAttribute("cy", t.hour < 12 ? 68 : 101);
      if (!heroSvg.classList.contains("is-hover")) {
        rest();
        small.textContent = t.until === 24 ? "in the whole day" : "so far today";
      }
    };

    var began = null;
    var draw = function (stamp) {
      began = began === null ? stamp : began;
      var part = Math.min(1, (stamp - began) / 2600);
      var eased = 1 - Math.pow(1 - part, 3);
      shown = 6 + (target().until - 6) * eased;
      hero.show(shown);
      rest();
      if (part < 1) {
        requestAnimationFrame(draw);
      } else {
        settle();
      }
    };

    if (calm) {
      settle();
    } else {
      requestAnimationFrame(draw);
    }
    window.setInterval(settle, 30000);

    hero.segs.forEach(function (el, i) {
      el.addEventListener("pointerenter", function () {
        var s = day[i];
        hero.segs.forEach(function (other) { other.classList.toggle("is-on", other === el); });
        heroSvg.classList.add("is-hover");
        big.textContent = length(Math.min(s[1], shown) - s[0]);
        small.textContent = names[s[2]] + ", " + clock(s[0]);
      });
      el.addEventListener("pointerleave", settleSoon);
    });
  }

  function settleSoon() {
    heroSvg.classList.remove("is-hover");
    settle();
  }

  // Small dials in the drawings: made-up days, always the same ones
  var kinds = ["dev", "work", "comm", "web", "ent", "game"];
  document.querySelectorAll("[data-mini]").forEach(function (g) {
    var seed = +g.getAttribute("data-mini");
    var r = +g.getAttribute("data-r");
    var w = r * 0.42;
    var t = 0.4 + seed % 3;
    var random = function () {
      seed = (seed * 16807 + 11) % 2147483647;
      return seed / 2147483647;
    };
    random();
    make("circle", { "class": "mini-ring", r: r, "stroke-width": w }, g);
    while (t < 10.6) {
      var len = 0.5 + random() * 1.5;
      make("path", { "class": "mini s-" + kinds[Math.floor(random() * 6)], d: arc(0, 0, r, t, t + len), "stroke-width": w }, g);
      t += len + (random() < 0.4 ? 0.9 : 0.06);
    }
  });

  // The day that passes while you scroll
  var section = document.querySelector(".dc-day");
  var watchSvg = document.getElementById("dc-watch-dial");
  if (section && watchSvg) {
    var watch = new Dial(watchSvg, false);
    var sun = watchSvg.querySelector(".sun-group");
    var moon = watchSvg.querySelector(".moon-group");
    var now = document.getElementById("dc-now");
    var total = document.getElementById("dc-total");
    var chapters = Array.prototype.slice.call(section.querySelectorAll(".dc-chapter"));
    var hours = chapters.map(function (el) { return +el.getAttribute("data-hour"); });
    var waiting = false;

    // From horizon to horizon over the dial
    var ride = function (el, hour, rise, set) {
      var part = (hour - rise) / (set - rise);
      var a = Math.PI * (1 - part);
      el.setAttribute("transform", "translate(" + (220 + 218 * Math.cos(a)).toFixed(1) + " " + (220 - 218 * Math.sin(a)).toFixed(1) + ")");
      el.style.opacity = part < 0 || part > 1 ? 0 : 1;
    };

    var update = function () {
      waiting = false;
      var middle = window.innerHeight * 0.55;
      var centres = chapters.map(function (el) {
        var box = el.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      var last = chapters.length - 1;
      var hour = hours[0];
      var nearest = 0;
      for (var i = 0; i <= last; i++) {
        if (Math.abs(centres[i] - middle) < Math.abs(centres[nearest] - middle)) {
          nearest = i;
        }
        if (i < last && centres[i] <= middle && centres[i + 1] > middle) {
          hour = hours[i] + (hours[i + 1] - hours[i]) * (middle - centres[i]) / (centres[i + 1] - centres[i]);
        }
      }
      if (centres[last] <= middle) {
        hour = hours[last];
      }
      section.setAttribute("data-sky", chapters[nearest].getAttribute("data-sky"));
      watch.show(hour);
      ride(sun, hour, 6, 19.2);
      ride(moon, hour, 18.8, 28);
      now.textContent = clock(hour);
      total.textContent = length(used(hour)) + " on this day";
    };

    var ask = function () {
      if (!waiting) {
        waiting = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    update();
  }

  if ("IntersectionObserver" in window) {
    document.body.classList.add("dc-ready");
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      });
    }, { threshold: 0.2 });
    document.querySelectorAll(".dc-art, .dc-rise").forEach(function (art) {
      observer.observe(art);
    });
  }
})();
