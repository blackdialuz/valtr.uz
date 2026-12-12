/* VALTR — общий скрипт для всех страниц */

(function () {
  var header = document.getElementById("header");
  var menuButton = document.getElementById("menuButton");
  var mobileMenu = document.getElementById("mobileMenu");

  function onScroll() {
    header.classList.toggle("scrolled", window.scrollY > 20);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    mobileMenu.classList.toggle("active", open);
    menuButton.classList.toggle("active", open);
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("menu-open", open);
  }
  menuButton.addEventListener("click", function () {
    setMenu(!mobileMenu.classList.contains("active"));
  });
  mobileMenu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });

  // Плавное появление блоков при прокрутке
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("visible"); });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();


/* Снег */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.getElementById("snow");
  if (!canvas) return;
  // Стили задаём прямо здесь, чтобы холст никогда не растягивал страницу,
  // даже если браузер взял старый style.css из кэша
  canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:70;display:block";
  var ctx = canvas.getContext("2d");
  var flakes = [], w, h, dpr, running = true;

  function count() { return Math.round(Math.min(90, (w * h) / 15000)); }

  function makeFlake(top) {
    var star = Math.random() < 0.75;             // 3/4 — снежинки, остальное — мелкий снег для глубины
    var r = star ? Math.random() * 7 + 5 : Math.random() * 1.6 + 0.8;
    return {
      x: Math.random() * w,
      y: top ? Math.random() * h : -20,
      r: r,
      star: star,
      vy: star ? r * 0.06 + 0.35 : r * 0.35 + 0.25,
      vx: Math.random() * 0.4 - 0.2,
      phase: Math.random() * Math.PI * 2,
      sway: Math.random() * 0.6 + 0.2,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.012,
      a: Math.random() * 0.4 + 0.55
    };
  }

  // Рисуем одну снежинку один раз в отдельный холст и потом только копируем — так быстро даже на телефоне
  var sprite = (function () {
    var S = 64, c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = c.height = S;
    g.translate(S / 2, S / 2);
    g.lineCap = "round";
    function arms(color, width) {
      g.strokeStyle = color; g.lineWidth = width;
      for (var k = 0; k < 6; k++) {
        g.save(); g.rotate(k * Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -26);              // луч
        g.moveTo(0, -10); g.lineTo(-6, -16);           // веточки
        g.moveTo(0, -10); g.lineTo(6, -16);
        g.moveTo(0, -18); g.lineTo(-4.5, -22.5);
        g.moveTo(0, -18); g.lineTo(4.5, -22.5);
        g.stroke();
        g.restore();
      }
    }
    arms("rgba(90,80,80,0.35)", 6);    // мягкий тёмный контур — чтобы было видно на светлом фоне
    arms("#ffffff", 3);
    g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
    return c;
  })();

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    // clientWidth — ширина экрана без учёта масштаба страницы (на iPhone innerWidth может расти)
    var nw = document.documentElement.clientWidth, nh = window.innerHeight;
    if (nw === w && Math.abs(nh - h) < 120) return; // на телефоне не пересчитываем при скрытии адресной строки
    w = nw; h = nh;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = count();
    while (flakes.length < n) flakes.push(makeFlake(true));
    flakes.length = n;
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += 0.01;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * f.sway * 0.3;
      if (f.y > h + 20 || f.x < -20 || f.x > w + 20) { flakes[i] = makeFlake(false); continue; }
      ctx.globalAlpha = f.a;
      if (f.star) {
        f.rot += f.vr;
        var s = f.r * 2;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprite, -s / 2, -s / 2, s, s);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running) requestAnimationFrame(frame);
  });
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
})();
