/* ==========================================================================
   HIDAYA JEWELLERS — 3D NECKLACE EXHIBITION (necklace-exhibition.js, ?v=162)
   - Bottom-to-top curved PBR bending reveal (subdivided rose-gold panel)
   - Seamless infinite left-to-right horizontal necklace gallery
   - Selected necklace displayed cleanly on LEFT (no hanger behind jewellery!)
   - Procedural 3D PBR metallic hanger on RIGHT with HORIZONTAL hanging tags
   ========================================================================== */
(function () {
  "use strict";

  const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";

  const NECKLACES = [
    {
      id: "nk-01",
      title: "Heritage Bridal Set",
      img: "assets/images/catalogue/necklaces/n_26_r1c1.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Bridal",
      desc: "A layered collar and long drop silhouette showcased in our primary gallery cabinet.",
    },
    {
      id: "nk-02",
      title: "Ornate Filigree Suite",
      img: "assets/images/catalogue/necklaces/n_26_r1c2.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Bridal & Festive",
      desc: "Delicate scalloped lacework uniting a sculpted choker with an elongated pendant chain.",
    },
    {
      id: "nk-03",
      title: "Royal Medallion Haar",
      img: "assets/images/catalogue/necklaces/n_26_r1c3.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Ceremonial",
      desc: "Grand ceremonial medallion pendant anchored below an intricate floral choker.",
    },
    {
      id: "nk-04",
      title: "Lattice Gold Collar",
      img: "assets/images/catalogue/necklaces/n_26_r2c1.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Festive",
      desc: "Contemporary cascading lattice bib finished with warm mirror-bright gold links.",
    },
    {
      id: "nk-05",
      title: "Sunburst Layered Haar",
      img: "assets/images/catalogue/necklaces/n_26_r2c2.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Festive & Wedding",
      desc: "Classic sunburst medallion necklace paired gracefully beneath a crescent collar.",
    },
    {
      id: "nk-06",
      title: "Floral Motif Chain Haar",
      img: "assets/images/catalogue/necklaces/n_26_r2c3.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Daily & Festive",
      desc: "Fine floral station chain leading to a pierced antique-inspired drop pendant.",
    },
    {
      id: "nk-07",
      title: "Cascading Drop Collar",
      img: "assets/images/catalogue/necklaces/n_26_r3c1.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Bridal",
      desc: "Graceful V-line bridal collar accented with articulated gold droplet fringe.",
    },
    {
      id: "nk-08",
      title: "Classic Bridal Bib",
      img: "assets/images/catalogue/necklaces/n_26_r3c2.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Bridal & Wedding",
      desc: "Sweeping sculpted neckline collar crafted for balanced light return and comfort.",
    },
    {
      id: "nk-09",
      title: "Signature Crescent Collar",
      img: "assets/images/catalogue/necklaces/n_26_r3c3.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Festive & Wedding",
      desc: "Broad luminous crescent bib featuring fine chased surface detailing.",
    },
    {
      id: "nk-10",
      title: "Beaded Cascade Necklace",
      img: "assets/images/catalogue/necklaces/n_31_beaded.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Traditional Wear",
      desc: "Graduated spherical gold beads culminating in an heirloom tasselled pendant.",
    },
    {
      id: "nk-11",
      title: "Engraved Choker & Haar",
      img: "assets/images/catalogue/necklaces/n_34_choker_haar.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Bridal & Festive",
      desc: "Matched engraved choker and architectural long haar in rich classic gold.",
    },
    {
      id: "nk-12",
      title: "Fan-Pendant Layered Suite",
      img: "assets/images/catalogue/necklaces/n_35_fan_layered.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Wedding & Festive",
      desc: "Sculpted fan pendant choker layered above a filigree circular medallion haar.",
    },
    {
      id: "nk-13",
      title: "Geometric Tassel Necklace",
      img: "assets/images/catalogue/necklaces/n_38_geo_tassel.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Evening & Festive",
      desc: "Openwork geometric statement pendant suspended with delicate teardrop tassels.",
    },
    {
      id: "nk-14",
      title: "Floral Medallion Haar",
      img: "assets/images/catalogue/necklaces/n_65_floral_top.jpg",
      category: "Women",
      collection: "Necklaces",
      material: "Yellow Gold",
      occasion: "Daily & Festive",
      desc: "Delicate floral-link layered haar finished with a gleaming fan-drop motif.",
    },
  ];

  let threePromise = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threePromise) return threePromise;
    threePromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = THREE_CDN;
      s.async = true;
      s.onload = () => resolve(window.THREE || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return threePromise;
  }

  // Procedural brushed-metal roughness texture for authentic PBR response
  function makeBrushedTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#848484";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 108 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function buildExhibitionDOM() {
    if (document.getElementById("nx-exhibition")) return document.getElementById("nx-exhibition");
    const root = document.createElement("div");
    root.id = "nx-exhibition";
    root.className = "nx-exhibition";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Hidaya Jewellers Necklace Exhibition");
    root.hidden = true;

    root.innerHTML = `
      <canvas class="nx-panels-canvas" id="nx-panels-canvas" aria-hidden="true"></canvas>

      <header class="nx-topbar">
        <div class="nx-topbar__left"></div>
        <h2 class="nx-topbar__title">Necklaces</h2>
        <div class="nx-topbar__right">
          <button type="button" class="nx-close" id="nx-close-btn" aria-label="Close necklace exhibition">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
          </button>
        </div>
      </header>

      <section class="nx-gallery-view" id="nx-gallery-view" aria-label="Continuous necklace gallery">
        <div class="nx-marquee-shell" id="nx-marquee-shell">
          <div class="nx-marquee-track" id="nx-marquee-track"></div>
        </div>
        <div class="nx-gallery-controls">
          <button type="button" class="nx-arrow" id="nx-scroll-prev" aria-label="Scroll left">
            <svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"></path></svg>
          </button>
          <button type="button" class="nx-arrow" id="nx-scroll-next" aria-label="Scroll right">
            <svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"></path></svg>
          </button>
        </div>
      </section>

      <section class="nx-detail-view" id="nx-detail-view" aria-label="Selected necklace exhibition" hidden>
        <!-- LEFT: Clean framed necklace photo (NO hanger behind the jewellery!) -->
        <div class="nx-photo-stage">
          <img class="nx-photo-img" id="nx-photo-img" src="" alt="Selected Hidaya necklace">
        </div>

        <!-- RIGHT: Procedural 3D PBR metallic hanger + HORIZONTAL hanging info tags -->
        <div class="nx-hanger-stage" id="nx-hanger-stage">
          <canvas class="nx-hanger-canvas" id="nx-hanger-canvas" aria-hidden="true"></canvas>
          <div class="nx-hanger-content" id="nx-hanger-content">
            <div class="nx-title-tag">
              <div class="nx-title-text" id="nx-title-text">Necklace</div>
            </div>

            <div class="nx-tags-row" id="nx-tags-row"></div>

            <div class="nx-note-tag">
              <p id="nx-note-text"></p>
            </div>

            <div class="nx-detail-actions">
              <button type="button" class="nx-arrow" id="nx-prev-item" aria-label="Previous necklace">
                <svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"></path></svg>
              </button>
              <button type="button" class="nx-arrow" id="nx-next-item" aria-label="Next necklace">
                <svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"></path></svg>
              </button>
              <button type="button" class="nx-btn" id="nx-back-btn">All Designs</button>
              <button type="button" class="nx-btn nx-btn--gold" id="nx-enquire-btn">Book Consultation</button>
              <span class="nx-counter" id="nx-counter">1 / ${NECKLACES.length}</span>
            </div>
          </div>
        </div>
      </section>
    `;
    document.body.appendChild(root);
    return root;
  }

  // BOTTOM-TO-TOP PROCEDURAL PBR BENDING PANEL REVEAL
  function playBottomBendReveal(THREE, canvas, onDone) {
    if (!THREE || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (canvas) canvas.classList.add("is-done");
      if (onDone) onDone();
      return () => {};
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (_) {
      canvas.classList.add("is-done");
      if (onDone) onDone();
      return () => {};
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 0, 10.5);

    const key = new THREE.DirectionalLight(0xfff1d6, 2.4);
    key.position.set(3, 6, 8);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xe4b59a, 1.5);
    rim.position.set(-5, -3, 6);
    scene.add(rim);

    scene.add(new THREE.AmbientLight(0xf6e6d6, 0.85));

    const brushTex = makeBrushedTexture(THREE);
    const viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const viewW = viewH * camera.aspect;

    // Single wide subdivided curved architectural rose-gold sheet lifting from BOTTOM -> TOP
    const segX = 28;
    const segY = 36;
    const geo = new THREE.PlaneGeometry(viewW * 1.06, viewH * 1.06, segX, segY);
    const pos = geo.attributes.position;
    const origY = new Float32Array(pos.count);
    for (let k = 0; k < pos.count; k++) {
      origY[k] = pos.getY(k);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: 0x92544e,
      metalness: 0.78,
      roughness: 0.3,
      roughnessMap: brushTex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
    });
    const sheet = new THREE.Mesh(geo, mat);
    scene.add(sheet);

    // Classic-gold bottom leading edge rod that rides upward with the curling edge
    const trimGeo = new THREE.CylinderGeometry(0.055, 0.055, viewW * 1.08, 24);
    trimGeo.rotateZ(Math.PI / 2);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xe8c67d,
      metalness: 0.94,
      roughness: 0.16,
      transparent: true,
      opacity: 1,
    });
    const bottomEdge = new THREE.Mesh(trimGeo, trimMat);
    scene.add(bottomEdge);

    canvas.classList.remove("is-done");
    const t0 = performance.now();
    const duration = 5000; // Full 5-second silky bottom-to-top PBR curved bend reveal
    let raf = 0;
    let disposed = false;
    let revealedDesigns = false;

    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      geo.dispose();
      trimGeo.dispose();
      mat.dispose();
      trimMat.dispose();
      brushTex.dispose();
      renderer.dispose();
    };

    const tick = (now) => {
      if (disposed) return;
      const p = Math.min(1, (now - t0) / duration);
      // Smooth slow ease-in-out so the physical upward curl is clearly visible
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const halfH = viewH * 0.53;

      // Curl line travels smoothly from BOTTOM (-halfH) upward to TOP (+halfH)
      const curlY = -halfH + ease * (viewH * 1.18);
      const curlR = 0.72 + Math.sin(p * Math.PI) * 0.38;

      for (let k = 0; k < pos.count; k++) {
        const y0 = origY[k];
        if (y0 < curlY) {
          const dist = curlY - y0;
          const angle = Math.min(Math.PI * 1.05, dist / curlR);
          const ny = curlY - Math.sin(angle) * curlR;
          const nz = (1 - Math.cos(angle)) * curlR;
          pos.setY(k, ny);
          pos.setZ(k, nz);
        } else {
          pos.setY(k, y0);
          pos.setZ(k, 0);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();

      bottomEdge.position.set(0, Math.min(halfH + 0.4, curlY), 0.12);
      const op = Math.max(0, 1 - Math.pow(Math.max(0, (p - 0.72) / 0.28), 1.5));
      mat.opacity = op;
      trimMat.opacity = op;

      // Smoothly bring the necklace designs into view right as the bend finishes lifting
      if (!revealedDesigns && p >= 0.35 && onDone) {
        revealedDesigns = true;
        onDone("reveal-bg");
      }

      renderer.render(scene, camera);

      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        canvas.classList.add("is-done");
        cleanup();
        if (onDone) onDone("complete");
      }
    };

    raf = requestAnimationFrame(tick);
    return cleanup;
  }

  // Procedural 3D PBR Metallic Hanger Rack behind the RIGHT-side info tags
  function createInfoHangerScene(THREE, stageEl, canvas) {
    if (!THREE || !stageEl || !canvas) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (_) {
      return null;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0, 8.2);

    const key = new THREE.DirectionalLight(0xfff4de, 2.5);
    key.position.set(3.5, 5, 6);
    scene.add(key);

    const fill = new THREE.PointLight(0xe5b89e, 1.5, 22);
    fill.position.set(-4, 2, 5);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xf6d899, 1.4);
    rim.position.set(0, 4, -4);
    scene.add(rim);

    scene.add(new THREE.AmbientLight(0xfaf0e4, 0.92));

    const brushTex = makeBrushedTexture(THREE);
    const roseMetal = new THREE.MeshStandardMaterial({
      color: 0xa6625b,
      metalness: 0.88,
      roughness: 0.22,
      roughnessMap: brushTex,
    });
    const goldMetal = new THREE.MeshStandardMaterial({
      color: 0xe8c67d,
      metalness: 0.94,
      roughness: 0.16,
    });

    const rack = new THREE.Group();

    // Top horizontal PBR hanging crossbar (positioned right above the info tags!)
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 6.2, 32), goldMetal);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 1.98, 0);
    rack.add(topBar);

    // Ornate rose-gold end finials & hanging rings
    [-3.12, 3.12].forEach((xx) => {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), roseMetal);
      finial.position.set(xx, 1.98, 0);
      rack.add(finial);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 14, 32), goldMetal);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(xx * 0.94, 1.98, 0);
      rack.add(collar);
    });

    // Vertical suspension rods reaching upward to the top frame
    [-2.55, 2.55].forEach((xx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.6, 16), roseMetal);
      rod.position.set(xx, 2.75, 0);
      rack.add(rod);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 12, 28), goldMetal);
      ring.position.set(xx, 1.98, 0);
      rack.add(ring);
    });

    // Subtle secondary classic-gold mounting beads along the bar
    [-1.4, -0.5, 0.5, 1.4].forEach((xx) => {
      const bead = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 12, 24), roseMetal);
      bead.rotation.y = Math.PI / 2;
      bead.position.set(xx, 1.98, 0);
      rack.add(bead);
    });

    scene.add(rack);

    const resize = () => {
      const w = Math.max(1, stageEl.clientWidth);
      const h = Math.max(1, stageEl.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    let raf = 0;
    let active = true;
    const t0 = performance.now();
    const render = (now) => {
      if (!active) return;
      const t = (now - t0) * 0.0007;
      rack.rotation.x = Math.sin(t) * 0.03;
      key.position.x = 3.5 + Math.sin(t * 1.4) * 1.4;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return {
      resize,
      dispose: () => {
        active = false;
        cancelAnimationFrame(raf);
        rack.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
        });
        roseMetal.dispose();
        goldMetal.dispose();
        brushTex.dispose();
        renderer.dispose();
      },
    };
  }

  function init() {
    let root = null;
    let marqueeRaf = 0;
    let marqueeOffset = 0;
    let marqueePaused = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartOffset = 0;
    let selectedIdx = 0;
    let panelCleanup = () => {};
    let hangerCtrl = null;
    let isOpen = false;
    let savedOverflow = "";

    const renderTags = (item) => {
      const titleEl = document.getElementById("nx-title-text");
      const noteEl = document.getElementById("nx-note-text");
      const rowEl = document.getElementById("nx-tags-row");
      if (titleEl) titleEl.textContent = item.title;
      if (noteEl) noteEl.textContent = item.desc;
      if (!rowEl) return;

      const specs = [
        { label: "Collection", value: item.collection },
        { label: "Category", value: item.category },
        { label: "Metal Tone", value: item.material },
        { label: "Occasion", value: item.occasion },
      ].filter((s) => Boolean(s.value));

      rowEl.innerHTML = "";
      specs.forEach((s) => {
        const card = document.createElement("div");
        card.className = "nx-hang-tag";
        card.innerHTML = `
          <span class="nx-tag-label">${s.label}</span>
          <span class="nx-tag-value">${s.value}</span>
        `;
        rowEl.appendChild(card);
      });
    };

    const showDetail = async (idx) => {
      selectedIdx = (idx + NECKLACES.length) % NECKLACES.length;
      const item = NECKLACES[selectedIdx];
      const gallery = document.getElementById("nx-gallery-view");
      const detail = document.getElementById("nx-detail-view");
      const backBtn = document.getElementById("nx-back-btn");
      const brandMark = document.getElementById("nx-brand-mark");
      const img = document.getElementById("nx-photo-img");
      const counter = document.getElementById("nx-counter");

      marqueePaused = true;
      gallery.classList.add("is-hidden");
      detail.hidden = false;
      if (backBtn) backBtn.hidden = false;
      if (brandMark) brandMark.hidden = true;
      if (counter) counter.textContent = `${selectedIdx + 1} / ${NECKLACES.length}`;

      img.style.opacity = "0";
      setTimeout(() => {
        img.src = item.img;
        img.alt = item.title;
        img.style.opacity = "1";
      }, 120);

      detail.classList.remove("is-active");
      renderTags(item);
      requestAnimationFrame(() => detail.classList.add("is-active"));

      if (!hangerCtrl) {
        const THREE = await loadThree();
        hangerCtrl = createInfoHangerScene(
          THREE,
          document.getElementById("nx-hanger-stage"),
          document.getElementById("nx-hanger-canvas")
        );
      } else {
        hangerCtrl.resize();
      }
    };

    const showGallery = () => {
      const gallery = document.getElementById("nx-gallery-view");
      const detail = document.getElementById("nx-detail-view");
      const backBtn = document.getElementById("nx-back-btn");
      const brandMark = document.getElementById("nx-brand-mark");
      detail.classList.remove("is-active");
      setTimeout(() => { detail.hidden = true; }, 220);
      gallery.classList.remove("is-hidden");
      if (backBtn) backBtn.hidden = true;
      if (brandMark) brandMark.hidden = false;
      marqueePaused = false;
    };

    const buildTrack = (track) => {
      track.innerHTML = "";
      NECKLACES.concat(NECKLACES).forEach((item, i) => {
        const origIdx = i % NECKLACES.length;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nx-card";
        btn.setAttribute("aria-label", `Inspect ${item.title}`);
        btn.innerHTML = `
          <span class="nx-card__frame">
            <img class="nx-card__img" src="${item.img}" alt="${item.title}" loading="lazy" decoding="async">
          </span>
          <span class="nx-card__label">${item.title}</span>
        `;
        btn.addEventListener("mouseenter", () => { marqueePaused = true; });
        btn.addEventListener("mouseleave", () => {
          if (!document.getElementById("nx-detail-view").classList.contains("is-active")) marqueePaused = false;
        });
        btn.addEventListener("click", () => {
          if (Math.abs(marqueeOffset - dragStartOffset) < 8 || !isDragging) {
            showDetail(origIdx);
          }
        });
        track.appendChild(btn);
      });
    };

    const startMarquee = (track) => {
      cancelAnimationFrame(marqueeRaf);
      const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.65;
      const loop = () => {
        if (!isOpen) return;
        const half = track.scrollWidth / 2;
        if (!marqueePaused && !isDragging && speed > 0 && half > 0) {
          marqueeOffset += speed;
        }
        if (half > 0) {
          marqueeOffset = ((marqueeOffset % half) + half) % half;
        }
        track.style.transform = `translate3d(${-marqueeOffset.toFixed(1)}px, 0, 0)`;
        marqueeRaf = requestAnimationFrame(loop);
      };
      marqueeRaf = requestAnimationFrame(loop);
    };

    const closeExhibition = () => {
      if (!root || !isOpen) return;
      isOpen = false;
      cancelAnimationFrame(marqueeRaf);
      panelCleanup();
      if (hangerCtrl) {
        hangerCtrl.dispose();
        hangerCtrl = null;
      }
      root.classList.remove("is-visible");
      setTimeout(() => { root.hidden = true; }, 360);
      document.body.style.overflow = savedOverflow;
    };

    const openExhibition = async () => {
      root = buildExhibitionDOM();
      const mega = document.getElementById("hx-mega-menu");
      if (mega) mega.hidden = true;
      const heroModal = document.getElementById("hx-gallery-modal");
      if (heroModal) heroModal.hidden = true;

      if (!root.dataset.nxBound) {
        root.dataset.nxBound = "1";
        buildTrack(document.getElementById("nx-marquee-track"));

        document.getElementById("nx-close-btn").addEventListener("click", closeExhibition);
        document.getElementById("nx-back-btn").addEventListener("click", showGallery);
        document.getElementById("nx-prev-item").addEventListener("click", () => showDetail(selectedIdx - 1));
        document.getElementById("nx-next-item").addEventListener("click", () => showDetail(selectedIdx + 1));
        document.getElementById("nx-scroll-prev").addEventListener("click", () => { marqueeOffset -= 300; });
        document.getElementById("nx-scroll-next").addEventListener("click", () => { marqueeOffset += 300; });
        document.getElementById("nx-enquire-btn").addEventListener("click", () => {
          closeExhibition();
          const appt = document.getElementById("hx-appt-modal");
          if (appt) appt.hidden = false;
        });

        const shell = document.getElementById("nx-marquee-shell");
        shell.addEventListener("pointerdown", (e) => {
          isDragging = true;
          dragStartX = e.clientX;
          dragStartOffset = marqueeOffset;
        });
        window.addEventListener("pointermove", (e) => {
          if (!isDragging || !isOpen) return;
          marqueeOffset = dragStartOffset - (e.clientX - dragStartX);
        });
        window.addEventListener("pointerup", () => { isDragging = false; });

        window.addEventListener("resize", () => {
          if (hangerCtrl) hangerCtrl.resize();
        });

        window.addEventListener("keydown", (e) => {
          if (!isOpen) return;
          const detailActive = document.getElementById("nx-detail-view").classList.contains("is-active");
          if (e.key === "Escape") {
            if (detailActive) showGallery();
            else closeExhibition();
          } else if (detailActive && e.key === "ArrowLeft") {
            showDetail(selectedIdx - 1);
          } else if (detailActive && e.key === "ArrowRight") {
            showDetail(selectedIdx + 1);
          }
        });
      }

      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      isOpen = true;
      marqueePaused = true; // Do NOT move designs until the 5s bend reveal finishes!
      root.classList.add("is-pre-reveal");
      root.hidden = false;
      showGallery();
      requestAnimationFrame(() => root.classList.add("is-visible"));

      const track = document.getElementById("nx-marquee-track");
      const THREE = await loadThree();
      panelCleanup();

      const beginDesigns = () => {
        if (!isOpen) return;
        root.classList.remove("is-pre-reveal");
        marqueePaused = false;
        startMarquee(track);
      };

      if (!THREE || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        beginDesigns();
        return;
      }

      panelCleanup = playBottomBendReveal(
        THREE,
        document.getElementById("nx-panels-canvas"),
        (phase) => {
          if (phase === "reveal-bg") {
            // Reveal designs silently underneath as the curved sheet curls upward
            root.classList.remove("is-pre-reveal");
          } else {
            // Start continuous left-to-right motion ONLY after the 5s bend completes!
            beginDesigns();
          }
        }
      );
    };

    window.hxOpenNecklaceExhibition = openExhibition;

    // Preload Three.js quietly in the background so clicking Necklaces starts INSTANTLY
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => { loadThree(); }, { timeout: 2500 });
    } else {
      window.setTimeout(() => { loadThree(); }, 1800);
    }

    document.querySelectorAll('#hx-vmenu-list [data-hx-nav="necklaces"]').forEach((el) => {
      const parentItem = el.closest(".hx-vmenu__item");
      const pTitle = parentItem ? ((parentItem.querySelector(".hx-vmenu__btn span") || {}).textContent || "").trim().toLowerCase() : "";
      const txt = (el.textContent || "").trim().toLowerCase();
      const isNecklaceLink =
        pTitle === "necklaces" ||
        (pTitle !== "sets" && pTitle !== "bridal collection" && txt === "necklaces");
      if (!isNecklaceLink) return;
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openExhibition();
      }, true);
    });

    document.querySelectorAll("#site-footer .footer-links a").forEach((el) => {
      if ((el.textContent || "").trim().toLowerCase() === "necklaces") {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openExhibition();
        }, true);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
