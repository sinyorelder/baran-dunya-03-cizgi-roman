// BARAN · Sayı 1 — çizgi roman: patlamalar, mürekkeple çizilen paneller, sayfa sayacı.
(() => {
  const sakin = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";

  /* ---------- SVG patlamaları (yansıma sözcükleri) ---------- */
  const renkler = {
    sari: { dis: "#ffd43b", ic: "#fffdf6", yazi: "#d7261e" },
    kirmizi: { dis: "#d7261e", ic: "#ffd43b", yazi: "#fffdf6" },
    camgobegi: { dis: "#22b8d9", ic: "#fffdf6", yazi: "#e5398f" },
  };

  function rastgele(tohum) {
    let s = tohum >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function yildiz(cx, cy, rx, ry, uc, oran, r) {
    const n = [];
    for (let i = 0; i < uc * 2; i++) {
      const aci = (Math.PI * i) / uc - Math.PI / 2;
      const k = i % 2 === 0 ? 0.86 + r() * 0.2 : oran + r() * 0.08;
      n.push(`${(cx + Math.cos(aci) * rx * k).toFixed(1)},${(cy + Math.sin(aci) * ry * k).toFixed(1)}`);
    }
    return n.join(" ");
  }

  function patlamaKur(yer, sira) {
    const metin = yer.dataset.patlama || "";
    const renk = renkler[yer.dataset.renk] || renkler.sari;
    const r = rastgele(metin.length * 97 + sira * 131 + 7);
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 220 180");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const dis = document.createElementNS(SVG, "polygon");
    dis.setAttribute("points", yildiz(110, 90, 108, 88, 13, 0.62, r));
    dis.setAttribute("fill", renk.dis);
    dis.setAttribute("stroke", "#15120f");
    dis.setAttribute("stroke-width", "6");
    dis.setAttribute("stroke-linejoin", "miter");

    const ic = document.createElementNS(SVG, "polygon");
    ic.setAttribute("points", yildiz(110, 90, 72, 56, 11, 0.7, r));
    ic.setAttribute("fill", renk.ic);
    ic.setAttribute("opacity", "0.9");

    svg.append(dis, ic);

    const satirlar = metin.includes(" ") ? metin.split(" ") : [metin];
    const enUzun = Math.max(...satirlar.map((s) => s.length));
    const boyut = Math.min(58, 150 / (enUzun * 0.5));
    const yazi = document.createElementNS(SVG, "text");
    yazi.setAttribute("class", "patlama-yazi");
    yazi.setAttribute("text-anchor", "middle");
    yazi.setAttribute("fill", renk.yazi);
    yazi.setAttribute("font-size", boyut.toFixed(1));
    yazi.setAttribute("transform", "rotate(-9 110 90)");
    const ilkY = 90 + boyut * 0.35 - ((satirlar.length - 1) * boyut * 0.92) / 2;
    satirlar.forEach((s, i) => {
      const t = document.createElementNS(SVG, "tspan");
      t.setAttribute("x", "110");
      t.setAttribute("y", (ilkY + i * boyut * 0.92).toFixed(1));
      t.textContent = s;
      yazi.append(t);
    });
    svg.append(yazi);
    yer.append(svg);
  }

  document.querySelectorAll("[data-patlama]").forEach(patlamaKur);

  /* ---------- Paneller: önce çizgi, sonra renk ---------- */
  const paneller = document.querySelectorAll(".panel");
  const sayfalar = document.querySelectorAll(".kapak, .sayfa, .arka");

  if (!("IntersectionObserver" in window)) {
    paneller.forEach((p) => p.classList.add("ink"));
    sayfalar.forEach((s) => s.classList.add("acik"));
  } else {
    const panelGozcu = new IntersectionObserver((girdiler, g) => {
      let sira = 0;
      girdiler.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--gecikme", `${Math.min(sira, 4) * 110}ms`);
        e.target.classList.add("ink");
        g.unobserve(e.target);
        sira++;
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.12 });
    paneller.forEach((p) => panelGozcu.observe(p));

    const sayfaGozcu = new IntersectionObserver((girdiler, g) => {
      girdiler.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("acik");
        g.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    sayfalar.forEach((s) => sayfaGozcu.observe(s));

    /* Sayfa sayacı */
    const sayac = document.querySelector("[data-sayfa]");
    const sayacGozcu = new IntersectionObserver((girdiler) => {
      girdiler.forEach((e) => {
        if (!e.isIntersecting || !sayac) return;
        const t = e.target;
        sayac.textContent = t.classList.contains("kapak") ? "Kapak"
          : t.classList.contains("arka") ? "Arka kapak"
          : `Sayfa ${t.dataset.no} / 9`;
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sayfalar.forEach((s) => sayacGozcu.observe(s));
  }

  /* ---------- Kapak paralaksı: tek rAF döngüsü, boşta durur ---------- */
  const sehir = document.querySelector("[data-paralaks]");
  let bekliyor = false;
  let sonY = -1;
  function kare() {
    bekliyor = false;
    const y = window.scrollY;
    if (y === sonY) return;
    sonY = y;
    if (sehir && y < window.innerHeight * 1.3) {
      sehir.style.transform = `translate3d(0, ${(y * 0.22).toFixed(1)}px, 0)`;
    }
  }
  if (!sakin && sehir) {
    window.addEventListener("scroll", () => {
      if (!bekliyor) { bekliyor = true; requestAnimationFrame(kare); }
    }, { passive: true });
  }

  /* ---------- Video düğmesi ---------- */
  const video = document.querySelector(".video");
  const dugme = document.querySelector("[data-video-dugme]");
  if (video && dugme) {
    const etiket = dugme.querySelector("[data-video-etiket]");
    const guncelle = () => {
      const oynuyor = !video.paused;
      dugme.setAttribute("aria-pressed", String(oynuyor));
      etiket.textContent = oynuyor ? "Durdur" : "Oynat";
    };
    dugme.addEventListener("click", () => {
      if (video.paused) video.play().catch(() => {}); else video.pause();
    });
    video.addEventListener("play", guncelle);
    video.addEventListener("pause", guncelle);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((g) => {
        g.forEach((e) => { if (!e.isIntersecting && !video.paused) video.pause(); });
      }).observe(video);
    }
  }
})();
