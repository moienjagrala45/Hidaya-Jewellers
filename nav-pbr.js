/* ==========================================================================
   HIDAYA JEWELLERS — MORPHING COLLECTIONS PREVIEW DROPDOWN (nav-pbr.js, ?v=235)
   - Gliding liquid rose-gold PBR morph pill inside curved nav capsule (no dots)
   - Fixed Bangles & Bracelets preview photos with dedicated authentic imagery
   - Smart cover/contain framing per category so no jewellery piece is cropped
   - Live PBR cursor specular reflection on brushed rose-gold tray
   ========================================================================== */
(function () {
  "use strict";

  const PREVIEWS = {
    gold: {
      title: "Gold",
      desc: "Warm, radiant gold pieces crafted for daily wear and family celebrations.",
      img: "assets/images/hj-collections/7.webp",
      fit: "contain",
      backdrop: "light",
      pos: "center",
    },
    diamond: {
      title: "Diamond",
      desc: "Luminous diamond silhouettes shaped to catch soft natural light.",
      img: "assets/images/hj-collections/Main.webp",
      fit: "cover",
      backdrop: "dark",
      pos: "center",
    },
    necklaces: {
      title: "Necklaces",
      desc: "Graceful chokers, layered haars, and timeless statement necklaces.",
      img: "assets/images/hj-collections/1.webp",
      fit: "cover",
      backdrop: "light",
      pos: "center 38%",
    },
    rings: {
      title: "Rings",
      desc: "Refined gemstone and diamond rings balanced for effortless comfort.",
      img: "assets/images/hj-collections/11.webp",
      fit: "cover",
      backdrop: "dark",
      pos: "center",
    },
    earrings: {
      title: "Earrings",
      desc: "From luminous everyday studs to poised ceremonial drops and jhumkas.",
      img: "assets/images/hj-collections/10.webp",
      fit: "cover",
      backdrop: "dark",
      pos: "center",
    },
    bangles: {
      title: "Bangles",
      desc: "Sculpted gold bangles crafted to shine solo or stacked in harmony.",
      img: "assets/images/collection-bangles.jpg",
      fit: "cover",
      backdrop: "dark",
      pos: "center",
    },
    bracelets: {
      title: "Bracelets",
      desc: "Fluid gold and rose-gold links designed to move naturally with you.",
      img: "assets/images/catalogue/bracelets/br_64_rosegold_stand.jpg",
      fit: "contain",
      backdrop: "dark",
      pos: "center",
    },
    pendants: {
      title: "Pendants",
      desc: "Delicate focal pendants made to frame every everyday neckline.",
      img: "assets/images/hj-collections/17.webp",
      fit: "cover",
      backdrop: "dark",
      pos: "center",
    },
    bridal: {
      title: "Bridal",
      desc: "Grand bridal suites celebrating weddings, rituals, and lasting heirlooms.",
      img: "assets/images/hj-collections/12.webp",
      fit: "cover",
      backdrop: "dark",
      pos: "center 44%",
    },
    sets: {
      title: "Sets",
      desc: "Thoughtfully matched ensembles for festive and formal evenings.",
      img: "assets/images/hj-collections/5.webp",
      fit: "contain",
      backdrop: "light",
      pos: "center",
    },
  };

  function getSlug(btn) {
    if (btn.hasAttribute("data-hx-open-necklaces")) return "necklaces";
    return btn.getAttribute("data-hx-open-cat") || "necklaces";
  }

  function applyMediaFrame(mediaEl, imgEl, info) {
    const isContain = info.fit === "contain";
    imgEl.classList.toggle("is-contain", isContain);
    imgEl.style.objectPosition = info.pos || "center";
    mediaEl.classList.toggle("is-contain-light", isContain && info.backdrop === "light");
    mediaEl.classList.toggle("is-contain-dark", isContain && info.backdrop !== "light");
  }

  document.addEventListener("DOMContentLoaded", () => {
    // 1. Liquid rose-gold morph pill gliding smoothly inside curved nav capsule
    const nav = document.getElementById("hx-topnav");
    if (nav) {
      const pill = document.createElement("span");
      pill.className = "hx-nav-morph-pill";
      pill.setAttribute("aria-hidden", "true");
      nav.appendChild(pill);

      const triggers = Array.from(nav.querySelectorAll(".hx-topnav__trigger"));
      const movePill = (target) => {
        if (!target) {
          pill.classList.remove("is-visible");
          return;
        }
        const nr = nav.getBoundingClientRect();
        const r = target.getBoundingClientRect();
        pill.style.width = `${r.width}px`;
        pill.style.transform = `translateX(${r.left - nr.left}px)`;
        pill.classList.add("is-visible");
      };

      triggers.forEach((btn) => {
        btn.addEventListener("pointerenter", () => movePill(btn));
        btn.addEventListener("focus", () => movePill(btn));
      });

      nav.addEventListener("pointerleave", () => {
        const openTrigger = nav.querySelector(".hx-topnav__item.is-open > .hx-topnav__trigger");
        if (openTrigger) movePill(openTrigger);
        else pill.classList.remove("is-visible");
      });
    }

    // 2. Upgrade Collections dropdown into 2-column Morphing Showcase
    document.querySelectorAll("#site-header .hx-topnav__item[data-hx-dd]").forEach((wrap) => {
      const panel = wrap.querySelector(".hx-mega-dd--vertical");
      const trigger = wrap.querySelector(".hx-topnav__trigger");
      if (!panel) return;

      const links = Array.from(panel.querySelectorAll(".hx-mega-dd__link"));
      if (links.length && !panel.querySelector(".hx-dd-list-col")) {
        const listCol = document.createElement("div");
        listCol.className = "hx-dd-list-col";
        links.forEach((lnk) => listCol.appendChild(lnk));
        panel.appendChild(listCol);

        const initial = PREVIEWS.necklaces;
        const preview = document.createElement("div");
        preview.className = "hx-dd-preview";
        preview.innerHTML = `
          <div class="hx-dd-preview__media">
            <img class="hx-dd-preview__img" src="${initial.img}" alt="${initial.title} preview">
          </div>
          <div class="hx-dd-preview__meta">
            <h4 class="hx-dd-preview__title">${initial.title}</h4>
            <p class="hx-dd-preview__desc">${initial.desc}</p>
            <button type="button" class="hx-dd-preview__cta">Explore Collection &rarr;</button>
          </div>
        `;
        panel.appendChild(preview);

        const mediaEl = preview.querySelector(".hx-dd-preview__media");
        const imgEl = preview.querySelector(".hx-dd-preview__img");
        const titleEl = preview.querySelector(".hx-dd-preview__title");
        const descEl = preview.querySelector(".hx-dd-preview__desc");
        const ctaBtn = preview.querySelector(".hx-dd-preview__cta");

        // Initialize default active link & framing
        let activeSlug = "necklaces";
        let swapTimer = 0;
        applyMediaFrame(mediaEl, imgEl, initial);
        links.forEach((l) => l.classList.toggle("is-preview-active", getSlug(l) === activeSlug));

        const setPreview = (slug) => {
          const info = PREVIEWS[slug] || PREVIEWS.necklaces;
          if (slug === activeSlug && imgEl.getAttribute("src") === info.img) return;
          activeSlug = slug;

          links.forEach((l) => l.classList.toggle("is-preview-active", getSlug(l) === slug));
          imgEl.classList.add("is-morphing");
          clearTimeout(swapTimer);
          swapTimer = setTimeout(() => {
            applyMediaFrame(mediaEl, imgEl, info);
            imgEl.src = info.img;
            imgEl.alt = `${info.title} preview`;
            titleEl.textContent = info.title;
            descEl.textContent = info.desc;
            imgEl.classList.remove("is-morphing");
          }, 120);
        };

        let preloaded = false;
        const preloadAll = () => {
          if (preloaded) return;
          preloaded = true;
          Object.values(PREVIEWS).forEach((p) => {
            const im = new Image();
            im.src = p.img;
          });
        };

        wrap.addEventListener("pointerenter", preloadAll, { once: true });

        links.forEach((lnk) => {
          const slug = getSlug(lnk);
          lnk.addEventListener("pointerenter", () => setPreview(slug));
          lnk.addEventListener("focus", () => setPreview(slug));
        });

        ctaBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          wrap.classList.remove("is-open");
          if (activeSlug === "necklaces" && typeof window.hxOpenNecklaceExhibition === "function") {
            window.hxOpenNecklaceExhibition();
          } else if (typeof window.hxOpenCatalogueCategory === "function") {
            window.hxOpenCatalogueCategory(activeSlug);
          }
        });
      }

      // Real-time PBR cursor specular reflection
      panel.addEventListener("pointermove", (e) => {
        const rect = panel.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        panel.style.setProperty("--mx", `${x.toFixed(1)}%`);
        panel.style.setProperty("--my", `${y.toFixed(1)}%`);
      }, { passive: true });

      panel.addEventListener("pointerleave", () => {
        panel.style.setProperty("--mx", "60%");
        panel.style.setProperty("--my", "20%");
      }, { passive: true });

      if (trigger) {
        trigger.addEventListener("click", (e) => {
          e.stopPropagation();
          const open = wrap.classList.toggle("is-open");
          trigger.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
    });

    const closeAll = () => {
      document.querySelectorAll("#site-header .hx-topnav__item[data-hx-dd].is-open").forEach((w) => {
        w.classList.remove("is-open");
        const t = w.querySelector(".hx-topnav__trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    };

    document.addEventListener("click", closeAll);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });
  });
})();
