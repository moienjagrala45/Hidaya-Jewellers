/* ==========================================================================
   HIDAYA JEWELLERS — PBR PORTRAIT EXPLORING GRID (explore-grid.js, ?v=187)
   - True 9:16 portrait center gallery video (zero crop, zero hazy sheen)
   - Phase 1 (0.00 -> 0.44): 4 corner portrait tiles drift smoothly outward
     while the center portrait video zooms smoothly up to full height
   - Phase 2 (0.44 -> 0.68): Clean uncluttered center portrait showcase hold
   - Phase 3 (0.68 -> 1.00): Center fades softly back while all 4 jewellery tiles
     glide into a crisp, NON-overlapping 4-column horizontal row directly before
     #row-necklaces rises seamlessly over it!
   ========================================================================== */
(function () {
  "use strict";

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function initExploreGrid() {
    const section = document.getElementById("hx-explore-grid") || document.getElementById("home");
    if (!section || !section.classList.contains("hxg-section")) return;

    const sticky = section.querySelector(".hxg-sticky");
    const center = section.querySelector(".hxg-center");
    const centerVideo = section.querySelector("#hxg-center-video");
    const halo = section.querySelector(".hxg-center-halo");
    const ambient = section.querySelector(".hxg-ambient");
    const gridLines = section.querySelector(".hxg-grid-lines");
    const cornerTL = section.querySelector(".hxg-corner--tl");
    const cornerTR = section.querySelector(".hxg-corner--tr");
    const cornerBL = section.querySelector(".hxg-corner--bl");
    const cornerBR = section.querySelector(".hxg-corner--br");
    const sheens = Array.from(section.querySelectorAll(".hxg-tile__sheen"));
    const corners = [cornerTL, cornerTR, cornerBL, cornerBR].filter(Boolean);

    if (!sticky || !center) return;

    // Click any corner jewellery tile to glide smoothly to its chapter
    corners.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-hxg-target");
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ensureVideosPlaying = () => {
      section.querySelectorAll("video").forEach((v) => {
        v.muted = true;
        if (v.paused) v.play().catch(() => {});
      });
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) ensureVideosPlaying();
          });
        },
        { rootMargin: "200px 0px" }
      );
      io.observe(section);
    }

    let targetP = 0;
    let currentP = 0;
    let rafId = 0;
    let mouseX = 0;
    let mouseY = 0;

    sticky.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = sticky.getBoundingClientRect();
        mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        scheduleRender();
      },
      { passive: true }
    );

    sticky.addEventListener(
      "pointerleave",
      () => {
        mouseX = 0;
        mouseY = 0;
        scheduleRender();
      },
      { passive: true }
    );

    const computeTargetProgress = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const overlap = window.innerWidth > 960 ? vh : 0;
      const travel = Math.max(1, rect.height - vh - overlap);
      targetP = clamp01(-rect.top / travel);
    };

    const applyFrame = (p) => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const isMobile = vw <= 900;

      const zoomIn = easeInOutCubic(clamp01(p / 0.44));           // Phase 1
      const handoff = easeInOutCubic(clamp01((p - 0.68) / 0.32)); // Phase 3
      const holdGlow = Math.sin(clamp01((p - 0.30) / 0.44) * Math.PI);

      // Center 9:16 portrait video zooms cleanly to fill ~94% viewport height
      const cH = center.offsetHeight || vh * 0.76;
      const maxZoomScale = Math.max(1.16, Math.min((vh * 0.94) / Math.max(1, cH), 1.48));
      const centerScale = lerp(lerp(1, maxZoomScale, zoomIn), 0.86, handoff);
      const centerOpacity = lerp(1, 0, easeOutCubic(handoff));
      const tiltX = -mouseY * 2.0 * (1 - zoomIn * 0.8);
      const tiltY = mouseX * 2.4 * (1 - zoomIn * 0.8);

      center.style.transform = `translate(-50%, -50%) translate3d(0, 0, ${lerp(0, 48, zoomIn) - handoff * 90}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${centerScale.toFixed(4)})`;
      center.style.opacity = centerOpacity.toFixed(3);

      if (halo) {
        halo.style.transform = `translate(-50%, -50%) scale(${lerp(0.95, 1.32, zoomIn) + handoff * 0.15})`;
        halo.style.opacity = (lerp(0.5, 0.9, holdGlow) * (1 - handoff)).toFixed(3);
      }
      if (ambient) {
        ambient.style.transform = `scale(${lerp(1, 1.1, zoomIn).toFixed(3)})`;
      }
      if (gridLines) {
        gridLines.style.opacity = lerp(0.85, 0.22, zoomIn * (1 - handoff * 0.6)).toFixed(3);
      }

      sheens.forEach((el, idx) => {
        const sweepPos = lerp(-125, 135, clamp01(p * 1.25 - idx * 0.06));
        el.style.transform = `translate3d(${sweepPos.toFixed(1)}%, 0, 0)`;
      });

      // Measure actual rendered sizes so ALL 5 tiles ALWAYS fit cleanly inside
      // the viewport with balanced symmetry, ZERO clipping, and ZERO overlap!
      const cW = center.offsetWidth || vh * 0.41;
      const tW = cornerTL ? cornerTL.offsetWidth : vh * 0.49;
      const tH = cornerTL ? cornerTL.offsetHeight : vh * 0.37;

      const padX = isMobile ? 14 : Math.max(24, vw * 0.032);
      const minGapY = isMobile ? 18 : Math.max(22, vh * 0.045);

      // Center of each flanking column sits symmetrically between viewport edge
      // and the center 9:16 video edge (never touches center, never clips edge!)
      const maxStartX = Math.max(0, vw / 2 - tW / 2 - padX);
      const minStartX = cW / 2 + tW / 2 + (isMobile ? 10 : 28);
      const startX = isMobile
        ? maxStartX
        : Math.min(maxStartX, (minStartX + maxStartX) / 2);

      // Top & bottom row Y strictly bounded inside viewport with crisp middle gap
      const maxStartY = Math.max(0, vh / 2 - tH / 2 - (isMobile ? 24 : 26));
      const minStartY = tH / 2 + minGapY / 2;
      const startY = Math.min(maxStartY, Math.max(minStartY, maxStartY * 0.92));

      const outX = vw / 2 + tW * 0.72;
      const outY = vh / 2 + tH * 0.45;

      // Final clean 4-column horizontal PORTRAIT row (larger tall cards, ZERO overlap!)
      const fitScale = isMobile
        ? Math.min(0.92, (vw * 0.94) / Math.max(1, tW * 4 + 30))
        : Math.min(1.18, (vw * 0.88) / Math.max(1, tW * 4 + 96), (vh * 0.72) / Math.max(1, tH));
      const scaledW = tW * fitScale;
      const rowStep = isMobile
        ? scaledW + 8
        : Math.min((vw * 0.90 - scaledW) / 3, scaledW + 30);

      // Shift hero center slightly upward at p=0 so the bottom fits above the fold
      // under the 100px header, then glide to true vertical center as user scrolls!
      const headerLift = isMobile ? 0 : lerp(-28, 0, zoomIn);
      if (center) {
        center.style.transform = `translate(-50%, -50%) translate3d(0, ${headerLift.toFixed(1)}px, ${lerp(0, 48, zoomIn) - handoff * 90}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${centerScale.toFixed(4)})`;
      }

      const defs = [
        { el: cornerTL, sx: -startX, sy: -startY + headerLift * 0.5, ox: -outX, oy: -outY, fx: -1.5 * rowStep, fy: 0, sRy: 6,  fTilt: -1.6 },
        { el: cornerTR, sx:  startX, sy: -startY + headerLift * 0.5, ox:  outX, oy: -outY, fx: -0.5 * rowStep, fy: 0, sRy: -6, fTilt: -0.5 },
        { el: cornerBL, sx: -startX, sy:  startY + headerLift * 0.5, ox: -outX, oy:  outY, fx:  0.5 * rowStep, fy: 0, sRy: 6,  fTilt:  0.5 },
        { el: cornerBR, sx:  startX, sy:  startY + headerLift * 0.5, ox:  outX, oy:  outY, fx:  1.5 * rowStep, fy: 0, sRy: -6, fTilt:  1.6 },
      ];

      defs.forEach((d, idx) => {
        if (!d.el) return;
        const x1 = lerp(d.sx, d.ox, zoomIn);
        const y1 = lerp(d.sy, d.oy, zoomIn);
        const x = lerp(x1, d.fx, handoff);
        const y = lerp(y1, d.fy, handoff);
        const scale = lerp(lerp(1, 0.88, zoomIn), fitScale, handoff);
        const ry = lerp(lerp(d.sRy, d.sRy * 2.1, zoomIn), 0, handoff);
        const rz = lerp(0, d.fTilt, handoff);
        const op = lerp(lerp(1, 0.0, clamp01(zoomIn * 1.15)), 1, easeOutCubic(clamp01((handoff - idx * 0.06) / 0.82)));

        d.el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${lerp(0, -60, zoomIn) + handoff * 30}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        d.el.style.opacity = clamp01(op).toFixed(3);
        d.el.style.pointerEvents = op > 0.35 ? "auto" : "none";
      });

      if (centerVideo) {
        const rect = section.getBoundingClientRect();
        if (rect.bottom > -200 && rect.top < vh + 200 && centerVideo.paused) {
          centerVideo.play().catch(() => {});
        }
      }
    };

    const tick = () => {
      rafId = 0;
      computeTargetProgress();
      const diff = targetP - currentP;
      if (Math.abs(diff) > 0.0008) {
        currentP += diff * 0.16;
        rafId = requestAnimationFrame(tick);
      } else {
        currentP = targetP;
      }
      applyFrame(currentP);
    };

    const scheduleRender = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    computeTargetProgress();
    currentP = targetP;
    applyFrame(currentP);

    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", scheduleRender, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initExploreGrid);
  } else {
    initExploreGrid();
  }
})();
