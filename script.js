/**
 * Hidaya Jewellers — Category-Tagged Luxury Animation Engine & Boutique Storefront
 * Clean modular ES6 architecture separating product data, category motion bindings,
 * suspended earring stage, catalogue filtering, and product detail views.
 */

(function () {
  "use strict";

  const BREAKPOINTS = Object.freeze({
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
  });

  function qs(selector, scope = document) {
    return scope.querySelector(selector);
  }

  function qsa(selector, scope = document) {
    return Array.from(scope.querySelectorAll(selector));
  }

  function getCurrentBreakpoint() {
    const w = window.innerWidth;
    if (w >= BREAKPOINTS.xl) return "xl";
    if (w >= BREAKPOINTS.lg) return "lg";
    if (w >= BREAKPOINTS.md) return "md";
    if (w >= BREAKPOINTS.sm) return "sm";
    return "xs";
  }

  /* --------------------------------------------------------------------------
     1. CATEGORY-TAGGED ANIMATION REGISTRY (8 PHYSICAL MOTION PROFILES)
     -------------------------------------------------------------------------- */
  const CATEGORY_MOTION_MAP = Object.freeze({
    necklace: {
      className: "motion-necklace",
      label: "Necklaces",
      motionLabel: "Draped Lustre Sweep",
      darkStage: false,
    },
    earrings: {
      className: "motion-earrings",
      label: "Earrings",
      motionLabel: "Top-Hook Pendulum Poise",
      darkStage: true,
    },
    rings: {
      className: "motion-rings",
      label: "Rings",
      motionLabel: "Center-Stone Axis Focus",
      darkStage: false,
    },
    bangles: {
      className: "motion-bangles",
      label: "Bangles",
      motionLabel: "Circular Rim Reflection",
      darkStage: false,
    },
    bracelets: {
      className: "motion-bracelets",
      label: "Bracelets",
      motionLabel: "Wrist-Contour Link Glide",
      darkStage: false,
    },
    "bridal-sets": {
      className: "motion-bridal-sets",
      label: "Bridal Sets",
      motionLabel: "Coordinated Suite Bloom",
      darkStage: false,
    },
    pendants: {
      className: "motion-pendants",
      label: "Pendants",
      motionLabel: "Suspended Centerpiece Halo",
      darkStage: false,
    },
    chains: {
      className: "motion-chains",
      label: "Chains",
      motionLabel: "Vertical Link Lustre",
      darkStage: false,
    },
  });

  const ALL_MOTION_CLASSES = Object.values(CATEGORY_MOTION_MAP).map((cfg) => cfg.className);

  const CategoryMotionEngine = {
    resolve(category, overrideKey) {
      const targetKey = overrideKey && CATEGORY_MOTION_MAP[overrideKey] ? overrideKey : category;
      return CATEGORY_MOTION_MAP[targetKey] || CATEGORY_MOTION_MAP.rings;
    },

    apply(el, category, overrideKey) {
      if (!el) return null;
      const cfg = this.resolve(category, overrideKey || el.getAttribute("data-anim-override"));
      el.classList.remove(...ALL_MOTION_CLASSES);
      el.classList.add(cfg.className);

      const frame = el.classList.contains("media-frame") || el.classList.contains("piece-modal__loupe-wrap")
        ? el
        : qs(".media-frame", el);

      if (frame && !qs(".studio-light-layer", frame)) {
        const shimmer = document.createElement("span");
        shimmer.className = "studio-light-layer";
        shimmer.setAttribute("aria-hidden", "true");
        frame.appendChild(shimmer);
      }
      return cfg;
    },
  };

  /* --------------------------------------------------------------------------
     2. STRUCTURED JEWELLERY CATALOGUE (REAL PHOTOGRAPHY ACROSS ALL 8 CATEGORIES)
     -------------------------------------------------------------------------- */
  const HIDAYA_CATALOGUE = Object.freeze([
    {
      id: "ring-aurelia-halo",
      title: "Aurelia Halo Solitaire",
      category: "rings",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "18K Rose Gold · Natural Brilliant Diamonds",
      craft: "Micro-Pavé Halo & Mirror-Polished Gallery",
      img: "assets/images/hero-ring-rose-gold.jpg",
      desc: "Warm 18K brushed rose gold band elevated with a continuous diamond micro-pavé halo framing a luminous center solitaire.",
    },
    {
      id: "necklace-gulzar-collar",
      title: "Gulzar 22K Floral Collar",
      category: "necklace",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "22K Signature Gold · Hand-Engraved Links & Pearls",
      craft: "Brushed Satin Relief & Matching Drop Accents",
      img: "assets/images/collection-necklaces.jpg",
      desc: "Graduated articulated satin-gold ovals flowing into a sculpted floral medallion accented with enamel petals and natural pearl clusters.",
    },
    {
      id: "earring-noor-rosette",
      title: "Noor Rosette Diamond Drops",
      category: "earrings",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "18K Gold · Scalloped Rosette & Brilliant Diamonds",
      craft: "Open-Back Collet Setting & Hinged Drops",
      img: "assets/images/earring-cutout-rosette.png",
      desc: "Scalloped gold floral rosettes suspending fiery old-mine brilliant diamonds proportioned for graceful top-hook movement.",
    },
    {
      id: "bangle-meher-filigree",
      title: "Meher Botanical Filigree Bangle",
      category: "bangles",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "22K Heritage Gold · Pierced Scrollwork & Rubies",
      craft: "Chased Floral Openwork & Concealed Hinge",
      img: "assets/images/kinetic-filigree-bangle.jpg",
      desc: "Hand-pierced botanical scrollwork bangle punctuated with deep cabochon crimson accents along a sculpted oval profile.",
    },
    {
      id: "bracelet-zoya-link",
      title: "Zoya Architectural Link Bracelet",
      category: "bracelets",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "18K Rose Gold · Mirror-Faceted Articulated Links",
      craft: "Precision Flush Hinge Links & Box Clasp",
      img: "assets/images/hero-bracelet-rose-gold.jpg",
      desc: "Clean geometric rose-gold prism panels engineered to conform fluidly along the wrist with satin chamfered edges.",
    },
    {
      id: "bridal-safiya-parure",
      title: "Safiya Royal Bridal Parure",
      category: "bridal-sets",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "22K Signature Gold · Hand-Strung Pearls",
      craft: "Coordinated Collar, Jhumkas, Tikka & Kadas",
      img: "assets/images/collection-bridal.jpg",
      desc: "Complete heirloom ceremonial ensemble uniting sculpted gold collar work, teardrop jhumka earrings, tika, and matched engraved bangles.",
    },
    {
      id: "pendant-noor-halo",
      title: "Noor Concentric Medallion",
      category: "pendants",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "18K Rose Gold · Tiered Pavé Diamonds",
      craft: "Concentric Floating Halos & Matching Studs",
      img: "assets/images/kinetic-suite-pendant.jpg",
      desc: "Tiered concentric diamond medallion warm-framed in 18K rose gold, creating clean radial light balance around the center cluster.",
    },
    {
      id: "chain-layla-silk",
      title: "Layla Fine Solitaire Chain",
      category: "chains",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Gold · Delicate Diamond-Cut Cable Links",
      craft: "Ultra-Fine Soldered Links & Marquise Frame",
      img: "assets/images/kinetic-pendant-silk.jpg",
      desc: "Featherweight precious link chain crafted to drape cleanly with an open architectural lozenge drop.",
    },
    {
      id: "earring-meher-granulated",
      title: "Meher Sculpted Gold Drops",
      category: "earrings",
      badge: "Heritage Edit",
      bestseller: false,
      newArrival: false,
      metal: "22K Heritage Gold · Artisan Micro-Granulation",
      craft: "Hand-Fused Spherical Granules & Hoop Hooks",
      img: "assets/images/earring-cutout-granulated.png",
      desc: "Hollow-spun spheres adorned with hundreds of hand-applied micro-gold granules suspended from sculptural wire hooks.",
    },
    {
      id: "earring-safiya-emerald",
      title: "Safiya Carved Emerald Drops",
      category: "earrings",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "Fine Gold Filigree · Baguettes & Carved Emerald",
      craft: "Stepped Marquise Spires & Briolette Drops",
      img: "assets/images/earring-cutout-artdeco.png",
      desc: "Architectural tapered diamond filigree spires suspending matched carved green briolette teardrops.",
    },
    {
      id: "earring-zahra-pearl",
      title: "Zahra Gold & Pearl Halos",
      category: "earrings",
      badge: "Atelier Signature",
      bestseller: false,
      newArrival: false,
      metal: "Rose & Classic Gold · Concentric Seed Pearls",
      craft: "Woven Pearl Medallions & Filigree Crest",
      img: "assets/images/earring-cutout-goldpearl.png",
      desc: "Glowing golden disc drops circled delicately by hand-threaded concentric natural seed pearls.",
    },
    {
      id: "earring-aurelia-chandelier",
      title: "Aurelia Crescent Chandeliers",
      category: "earrings",
      badge: "Heritage Edit",
      bestseller: false,
      newArrival: false,
      metal: "22K Signature Gold · Hand-Chased Tassels",
      craft: "Repoussé Rosette Disk & Crescent Chains",
      img: "assets/images/earring-cutout-chandelier.png",
      desc: "Ornate repoussé rosettes supporting woven gold crescent boats and delicate hand-shaped amphora tassels.",
    },
    {
      id: "earring-zahra-clusters",
      title: "Zahra Rose Cluster Studs",
      category: "earrings",
      badge: "Bestseller",
      bestseller: true,
      newArrival: false,
      metal: "18K Rose Gold · Pear & Round Brilliant Diamonds",
      craft: "Tri-Lobed Floral Bezel Setting",
      img: "assets/images/kinetic-earrings-study.jpg",
      desc: "Symmetrical tri-lobed rose-gold cluster studs engineered for close ear poise and balanced facet sparkle.",
    },
    {
      id: "ring-noor-eternity",
      title: "Noor Eternity Duo",
      category: "rings",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Rose Gold · Matched Diamond Pavé Bands",
      craft: "Shared-Prong Halo & Stackable Profile",
      img: "assets/images/kinetic-diamond-macro.jpg",
      desc: "Stacked rose-gold halo solitaire nestled seamlessly alongside its matching curved full-eternity diamond band.",
    },
    {
      id: "ring-ruhani-trio",
      title: "Ruhani Cocktail Quartet Trio",
      category: "rings",
      badge: "Heritage Edit",
      bestseller: false,
      newArrival: false,
      metal: "22K Signature Gold · Tapered Baguettes",
      craft: "Geometric Channel & Bezel Architecture",
      img: "assets/images/hero-campaign-gold-rings.jpg",
      desc: "Three commanding architectural statement rings combining warm 22K satin gold with channel-set baguette and fancy-yellow stones.",
    },
    {
      id: "ring-parchment-band",
      title: "Amaan Inscribed Rose Band",
      category: "rings",
      badge: "Atelier Signature",
      bestseller: false,
      newArrival: false,
      metal: "18K Rose Gold · Mirror Court Profile",
      craft: "Hand-Engraved Outer Motif & Comfort Fit",
      img: "assets/images/ring-golden-parchment.jpg",
      desc: "Understated court-profile rose gold band accented with clean geometric hallmark engravings.",
    },
    {
      id: "ring-promise-duo",
      title: "Maison Twin Promise Bands",
      category: "rings",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Gold & White Gold · Princess & Classic Bands",
      craft: "Paired Beaded Band & Bezel Solitaire",
      img: "assets/images/kinetic-studio-rings.jpg",
      desc: "Balanced duo contrasting a classic square-cut cathedral band with a delicate beaded gold solitaire ring.",
    },
    {
      id: "bangle-anaya-antique",
      title: "Anaya Antique Diamond Kada",
      category: "bangles",
      badge: "Heritage Edit",
      bestseller: false,
      newArrival: false,
      metal: "22K Carved Gold · Old-Cut Diamonds & Safety Chain",
      craft: "Hand-Engraved Foliate Band & Pin Lock",
      img: "assets/images/hero-bangle-diamond.jpg",
      desc: "Hinged heirloom gold kada inlaid with graduating old-mine cut diamonds and classic filigree safety chain.",
    },
    {
      id: "bangle-shahnaz-stepped",
      title: "Shahnaz Stepped Pavé Bangle",
      category: "bangles",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Rose Gold · Pierced Gallery & Diamonds",
      craft: "Asymmetric Triple-Wing Rim Setting",
      img: "assets/images/featured-rosegold-bangle.jpg",
      desc: "Architectural stepped rose-gold diamond bangle finished with an airy lattice interior gallery.",
    },
    {
      id: "bangle-zari-emerald",
      title: "Zari Diamond & Emerald Kadas",
      category: "bangles",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "Gold & Platinum Setting · Calibrated Emeralds",
      craft: "Triple-Tier Lattice & Floral Rosettes",
      img: "assets/images/bangle-kadas-emerald.jpg",
      desc: "Matched pair of architectural wrist kadas framing vibrant green emerald rows between laced diamond rims.",
    },
    {
      id: "bangle-noorani-trio",
      title: "Noorani Chased Trio Bangles",
      category: "bangles",
      badge: "Heritage Edit",
      bestseller: false,
      newArrival: false,
      metal: "22K Signature Gold · Pear-Set Accents",
      craft: "Deep Relief Floral Chasing",
      img: "assets/images/collection-bangles.jpg",
      desc: "Stack of richly chased 22K gold bangles highlighting warm interior brilliance and teardrop station inlays.",
    },
    {
      id: "bracelet-inaya-cuff",
      title: "Inaya Triple-Row Lace Cuff",
      category: "bracelets",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Rose Gold · Bezel & Prong Diamond Rows",
      craft: "Open Parallel Tension Architecture",
      img: "assets/images/bangle-rosegold-lace.jpg",
      desc: "Graceful open triple-strand rose-gold cuff lined with alternating bezel and claw-set brilliant stones.",
    },
    {
      id: "pendant-tara-cluster",
      title: "Tara Brilliant Cluster Pendant",
      category: "pendants",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "18K Precious Gold · Faceted Bead Chain",
      craft: "Tightly Packed Seven-Stone Cluster Basket",
      img: "assets/images/featured-diamond-pendant.jpg",
      desc: "Architectural cluster pendant showcasing seven matched round brilliant diamonds set closely for uninterrupted scintillation.",
    },
    {
      id: "chain-mirha-graduated",
      title: "Mirha Triple-Strand Chains",
      category: "chains",
      badge: "New Arrival",
      bestseller: false,
      newArrival: true,
      metal: "Fine Precious Metal · Three-Length Layering Chains",
      craft: "Precision Faceted Cable Links",
      img: "assets/images/necklace-layered-diamonds.jpg",
      desc: "Trio of graduated delicate cable chains weighted evenly with bezel and double-halo solitaire drops.",
    },
  ]);

  const PRODUCT_BY_ID = Object.freeze(
    HIDAYA_CATALOGUE.reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {})
  );

  /* --------------------------------------------------------------------------
     3. NAVIGATION, WISHLIST, BAG & SMOOTH SCROLLING
     -------------------------------------------------------------------------- */
  const savedPieces = new Set();
  const bagItems = new Map();

  function setActiveNav(targetHref) {
    qsa("[data-nav-link]").forEach((link) => {
      const isMatch = link.getAttribute("href") === targetHref;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function scrollToSection(href) {
    if (!href || !href.startsWith("#")) return;
    const targetEl = document.getElementById(href.slice(1));
    if (!targetEl) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }

  function renderWishlistState() {
    const wishlistCountEl = qs("#wishlist-count");
    const wishlistBodyEl = qs("#wishlist-panel-body");

    if (wishlistCountEl) {
      wishlistCountEl.textContent = String(savedPieces.size);
      wishlistCountEl.hidden = savedPieces.size === 0;
    }

    if (!wishlistBodyEl) return;
    wishlistBodyEl.replaceChildren();

    if (savedPieces.size === 0) {
      const emptyEl = document.createElement("p");
      emptyEl.className = "header-popover__empty";
      emptyEl.textContent = "Your wishlist is currently empty.";
      wishlistBodyEl.appendChild(emptyEl);
      return;
    }

    const list = document.createElement("ul");
    list.className = "wishlist-mini-list";
    savedPieces.forEach((label) => {
      const item = document.createElement("li");
      item.className = "wishlist-mini-item";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = label;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "wishlist-mini-remove";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", () => {
        savedPieces.delete(label);
        syncCardWishlistButtons(label, false);
        renderWishlistState();
      });
      item.append(nameSpan, removeBtn);
      list.appendChild(item);
    });
    wishlistBodyEl.appendChild(list);
  }

  function syncCardWishlistButtons(label, pressed) {
    qsa("[data-wishlist-toggle]").forEach((btn) => {
      if (btn.getAttribute("data-piece-name") === label) {
        btn.setAttribute("aria-pressed", String(pressed));
      }
    });
  }

  function toggleWishlistItem(label) {
    if (!label) return false;
    const nextSaved = !savedPieces.has(label);
    if (nextSaved) savedPieces.add(label);
    else savedPieces.delete(label);
    syncCardWishlistButtons(label, nextSaved);
    renderWishlistState();
    return nextSaved;
  }

  function renderBag() {
    const bagCountEl = qs("#bag-count");
    const bagBodyEl = qs("#bag-panel-body");

    if (bagCountEl) {
      bagCountEl.textContent = String(bagItems.size);
      bagCountEl.hidden = bagItems.size === 0;
    }

    if (!bagBodyEl) return;
    bagBodyEl.replaceChildren();

    if (bagItems.size === 0) {
      const empty = document.createElement("p");
      empty.className = "header-popover__empty";
      empty.textContent = "Your shopping bag is currently empty.";
      bagBodyEl.appendChild(empty);
      return;
    }

    const list = document.createElement("ul");
    list.className = "wishlist-mini-list";
    bagItems.forEach((item, key) => {
      const li = document.createElement("li");
      li.className = "wishlist-mini-item";
      const span = document.createElement("span");
      span.textContent = item.title;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "wishlist-mini-remove";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", () => {
        bagItems.delete(key);
        renderBag();
      });
      li.append(span, removeBtn);
      list.appendChild(li);
    });

    const inquireLink = document.createElement("a");
    inquireLink.href = "#store";
    inquireLink.className = "btn btn--rose-gold";
    inquireLink.style.marginTop = "0.75rem";
    inquireLink.style.width = "100%";
    inquireLink.textContent = "Arrange Salon Viewing";
    inquireLink.addEventListener("click", (e) => {
      e.preventDefault();
      const backdrop = qs("#header-backdrop");
      if (backdrop && !backdrop.hidden) backdrop.click();
      scrollToSection("#store");
      const form = qs("#private-viewing-form");
      const toggle = qs("#book-viewing-toggle");
      if (form && form.hidden && toggle) toggle.click();
    });

    bagBodyEl.append(list, inquireLink);
  }

  function initHeader(onFilterJump) {
    const header = qs("#site-header");
    if (!header) return;

    const backdrop = qs("#header-backdrop");
    const menuToggle = qs("#menu-toggle");
    const searchInput = qs("#header-search-input");
    const searchForm = qs("#header-search-form");
    const searchFeedback = qs("#header-search-feedback");

    const panels = {
      menu: qs("#mobile-nav-drawer"),
      search: qs("#header-search-panel"),
      wishlist: qs("#header-wishlist-panel"),
      bag: qs("#header-bag-panel"),
    };

    const triggers = {
      menu: qs("#menu-toggle"),
      search: qs("#search-toggle"),
      wishlist: qs("#wishlist-toggle"),
      bag: qs("#bag-toggle"),
    };

    let activePanel = null;

    function closeAllPanels(restoreFocus = false) {
      const prevTrigger = activePanel ? triggers[activePanel] : null;
      Object.entries(panels).forEach(([k, p]) => {
        if (p) p.hidden = true;
        if (triggers[k]) triggers[k].setAttribute("aria-expanded", "false");
      });
      if (menuToggle) menuToggle.setAttribute("aria-label", "Open navigation menu");
      if (backdrop) backdrop.hidden = true;
      activePanel = null;
      if (restoreFocus && prevTrigger) prevTrigger.focus();
    }

    function openPanel(name) {
      if (activePanel === name) {
        closeAllPanels();
        return;
      }
      closeAllPanels();
      const panel = panels[name];
      const trigger = triggers[name];
      if (!panel || !trigger) return;
      panel.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      activePanel = name;
      if (name === "menu" && menuToggle) menuToggle.setAttribute("aria-label", "Close navigation menu");
      if (backdrop) backdrop.hidden = false;
      if (name === "search" && searchInput) window.requestAnimationFrame(() => searchInput.focus());
    }

    qsa("[data-panel-trigger]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-panel-trigger");
        if (name) openPanel(name);
      });
    });

    qsa("[data-panel-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeAllPanels(true));
    });

    if (backdrop) backdrop.addEventListener("click", () => closeAllPanels());

    document.addEventListener("click", (e) => {
      if (activePanel && !header.contains(e.target)) closeAllPanels();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activePanel) closeAllPanels(true);
    });

    qsa('[data-nav-link], .brand-link, .footer-links a[href^="#"]').forEach((link) => {
      if (link.hasAttribute("data-filter-jump")) return;
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (!href || !href.startsWith("#")) return;
        e.preventDefault();
        closeAllPanels();
        scrollToSection(href);
        if (qsa("[data-nav-link]").some((l) => l.getAttribute("href") === href)) {
          setActiveNav(href);
        }
      });
    });

    const searchRoutes = [
      { keys: ["necklace", "collar"], href: "#necklaces", filter: "necklace" },
      { keys: ["earring", "drop", "jhumka", "stud", "chandelier"], href: "#earrings", filter: "earrings" },
      { keys: ["ring", "solitaire", "eternity", "band"], href: "#rings", filter: "rings" },
      { keys: ["bangle", "kada"], href: "#bangles", filter: "bangles" },
      { keys: ["bracelet", "cuff"], href: "#featured", filter: "bracelets" },
      { keys: ["bridal", "parure", "wedding"], href: "#bridal", filter: "bridal-sets" },
      { keys: ["pendant", "medallion"], href: "#featured", filter: "pendants" },
      { keys: ["chain", "cable"], href: "#featured", filter: "chains" },
      { keys: ["bestseller"], href: "#featured", filter: "bestsellers" },
      { keys: ["new", "arrival"], href: "#featured", filter: "new-arrivals" },
      { keys: ["story", "about", "craft"], href: "#about", filter: null },
      { keys: ["store", "salon", "boutique"], href: "#store", filter: null },
    ];

    if (searchForm && searchInput && searchFeedback) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = searchInput.value.trim();
        searchFeedback.hidden = false;
        if (!raw) {
          searchFeedback.textContent = "Enter a collection such as necklaces, earrings, rings, bracelets, or chains.";
          searchInput.focus();
          return;
        }
        const query = raw.toLowerCase();
        const matched = searchRoutes.find((r) => r.keys.some((k) => query.includes(k)));
        if (matched) {
          if (matched.filter && onFilterJump) onFilterJump(matched.filter, matched.href);
          else scrollToSection(matched.href);
          searchFeedback.textContent = `Showing ${matched.filter || matched.href.replace("#", "")} collection.`;
        } else {
          searchFeedback.textContent = `No collection matched "${raw}". Try rings, earrings, necklaces, bangles, bracelets, bridal, pendants, or chains.`;
        }
      });
    }

    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      if (window.innerWidth >= BREAKPOINTS.lg && activePanel === "menu") closeAllPanels();
    });
  }

  /* --------------------------------------------------------------------------
     4. CATALOGUE RENDERER & PRODUCT DETAIL VIEW (PDP) CONTROLLER
     -------------------------------------------------------------------------- */
  function initCatalogueAndPDP() {
    const gridEl = qs("#showcase-grid");
    const filterBtns = qsa("[data-filter]");
    const modal = qs("#piece-modal");
    const loupeStage = qs("#piece-loupe-stage");
    const modalImg = qs("#piece-modal-img");
    const loupeLens = qs("#piece-loupe-lens");
    const pdpViewPills = qs("#pdp-view-pills");
    const pdpLoupeNote = qs("#pdp-loupe-note");
    const modalCat = qs("#piece-modal-category");
    const pdpBadge = qs("#pdp-badge");
    const modalTitle = qs("#piece-modal-title");
    const modalMetal = qs("#piece-modal-metal");
    const modalDesc = qs("#piece-modal-desc");
    const specCat = qs("#pdp-spec-cat");
    const specCraft = qs("#pdp-spec-craft");
    const specMotion = qs("#pdp-spec-motion");
    const modalStatus = qs("#piece-modal-status");
    const addBagBtn = qs("#modal-add-bag");
    const saveWishBtn = qs("#modal-save-wishlist");
    const bookInquiryBtn = qs("#modal-book-inquiry");
    const relatedGrid = qs("#pdp-related-grid");

    let currentProduct = null;
    let currentViewMode = "studio";
    let lastTriggerEl = null;
    let currentFilter = "all";

    function createCardElement(item) {
      const cfg = CategoryMotionEngine.resolve(item.category, item.animOverride);
      const card = document.createElement("article");
      card.className = "piece-card scroll-reveal-card";
      card.setAttribute("data-anim-target", "");
      card.setAttribute("data-category", item.category);
      card.setAttribute("data-piece-id", item.id);
      if (item.bestseller) card.setAttribute("data-bestseller", "true");
      if (item.newArrival) card.setAttribute("data-new-arrival", "true");

      const mediaWrap = document.createElement("div");
      mediaWrap.className = "piece-card__media-wrap";

      const frame = document.createElement("div");
      frame.className = item.img.endsWith(".png")
        ? "media-frame media-frame--piece media-frame--contain"
        : "media-frame media-frame--piece";

      const img = document.createElement("img");
      img.src = item.img;
      img.alt = item.title;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("click", () => openProductDetail(item.id, img));
      frame.appendChild(img);

      if (item.badge) {
        const badgeEl = document.createElement("span");
        badgeEl.className = "piece-card__badge";
        badgeEl.textContent = item.badge;
        mediaWrap.appendChild(badgeEl);
      }

      const wishlistKey = `${item.title} — ${cfg.label}`;
      const wishBtn = document.createElement("button");
      wishBtn.type = "button";
      wishBtn.className = "piece-wishlist-btn";
      wishBtn.setAttribute("aria-label", `Save ${item.title} to wishlist`);
      wishBtn.setAttribute("aria-pressed", String(savedPieces.has(wishlistKey)));
      wishBtn.setAttribute("data-wishlist-toggle", "");
      wishBtn.setAttribute("data-piece-name", wishlistKey);
      wishBtn.innerHTML =
        '<svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.25s-7.5-4.7-9.2-8.95A4.9 4.9 0 0 1 12 6.65a4.9 4.9 0 0 1 9.2 4.65c-1.7 4.25-9.2 8.95-9.2 8.95z"></path></svg>';
      wishBtn.addEventListener("click", () => toggleWishlistItem(wishlistKey));

      mediaWrap.append(frame, wishBtn);

      const body = document.createElement("div");
      body.className = "piece-card__body";

      const catLine = document.createElement("span");
      catLine.className = "piece-card__category";
      catLine.textContent = `${cfg.label} · ${cfg.motionLabel}`;

      const h3 = document.createElement("h3");
      h3.className = "piece-card__title";
      h3.textContent = item.title;

      const detail = document.createElement("p");
      detail.className = "piece-card__detail";
      detail.textContent = item.desc;

      const footer = document.createElement("div");
      footer.className = "piece-card__footer";

      const inquiryText = document.createElement("span");
      inquiryText.className = "piece-card__price";
      inquiryText.textContent = "Atelier Inquiry";

      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "piece-inspect-btn";
      inspectBtn.textContent = "View Details →";
      inspectBtn.addEventListener("click", () => openProductDetail(item.id, inspectBtn));

      footer.append(inquiryText, inspectBtn);
      body.append(catLine, h3, detail, footer);
      card.append(mediaWrap, body);

      CategoryMotionEngine.apply(card, item.category, item.animOverride);
      return card;
    }

    function renderInitialCatalogue() {
      if (!gridEl) return;
      gridEl.replaceChildren();
      HIDAYA_CATALOGUE.forEach((item) => {
        gridEl.appendChild(createCardElement(item));
      });
    }

    function applyFilter(filterKey, scrollTarget) {
      currentFilter = filterKey || "all";
      filterBtns.forEach((btn) => {
        const active = btn.getAttribute("data-filter") === currentFilter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      qsa(".piece-card", gridEl).forEach((card) => {
        let visible = true;
        if (currentFilter === "bestsellers") {
          visible = card.getAttribute("data-bestseller") === "true";
        } else if (currentFilter === "new-arrivals") {
          visible = card.getAttribute("data-new-arrival") === "true";
        } else if (currentFilter !== "all") {
          visible = card.getAttribute("data-category") === currentFilter;
        }
        card.hidden = !visible;
        if (visible && currentFilter !== "all") {
          card.classList.add("is-inview", "is-revealed");
        }
      });

      if (scrollTarget) {
        scrollToSection(scrollTarget);
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.getAttribute("data-filter")));
    });

    qsa("[data-filter-jump]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const f = el.getAttribute("data-filter-jump");
        applyFilter(f, "#featured");
      });
    });

    function setLoupeView(mode, item) {
      if (!loupeStage || !modalImg) return;
      currentViewMode = mode;
      const isPng = item.img.endsWith(".png");
      loupeStage.classList.toggle("is-dark-stage", isPng);
      loupeStage.classList.toggle("is-contain-mode", isPng);
      modalImg.style.transformOrigin = "center";
      modalImg.style.transform = mode === "macro" ? "scale(1.38)" : "";

      if (pdpLoupeNote) {
        pdpLoupeNote.textContent = mode === "macro"
          ? "Close-up craftsmanship study active"
          : "Hover stage for 2× detail zoom";
      }

      qsa(".pdp-view-pill", pdpViewPills).forEach((pill) => {
        pill.classList.toggle("is-active", pill.getAttribute("data-view-mode") === mode);
      });
    }

    function openProductDetail(productId, triggerEl) {
      const item = PRODUCT_BY_ID[productId];
      if (!item || !modal || !modalImg) return;

      currentProduct = item;
      lastTriggerEl = triggerEl || document.activeElement;
      const cfg = CategoryMotionEngine.apply(loupeStage, item.category, item.animOverride);
      loupeStage.classList.add("is-inview");

      modalImg.src = item.img;
      modalImg.alt = item.title;
      setLoupeView("studio", item);

      if (pdpViewPills) {
        pdpViewPills.replaceChildren();
        [
          { key: "studio", label: "Studio View" },
          { key: "macro", label: "Craft Close-Up" },
        ].forEach((view) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = view.key === "studio" ? "pdp-view-pill is-active" : "pdp-view-pill";
          btn.setAttribute("data-view-mode", view.key);
          btn.textContent = view.label;
          btn.addEventListener("click", () => setLoupeView(view.key, item));
          pdpViewPills.appendChild(btn);
        });
      }

      if (modalCat) modalCat.textContent = cfg ? cfg.label : item.category;
      if (pdpBadge) pdpBadge.textContent = item.badge || "Atelier Signature";
      if (modalTitle) modalTitle.textContent = item.title;
      if (modalMetal) modalMetal.textContent = item.metal;
      if (modalDesc) modalDesc.textContent = item.desc;
      if (specCat) specCat.textContent = cfg ? cfg.label : item.category;
      if (specCraft) specCraft.textContent = item.craft;
      if (specMotion) specMotion.textContent = cfg ? cfg.motionLabel : "Studio Poise";
      if (modalStatus) {
        modalStatus.hidden = true;
        modalStatus.textContent = "";
      }

      if (relatedGrid) {
        relatedGrid.replaceChildren();
        const sameCat = HIDAYA_CATALOGUE.filter((p) => p.category === item.category && p.id !== item.id);
        const fallback = HIDAYA_CATALOGUE.filter((p) => p.category !== item.category);
        const picks = [...sameCat, ...fallback].slice(0, 4);

        picks.forEach((rel) => {
          const rCfg = CategoryMotionEngine.resolve(rel.category);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pdp-related-btn";
          const img = document.createElement("img");
          img.src = rel.img;
          img.alt = rel.title;
          const metaWrap = document.createElement("div");
          const titleSpan = document.createElement("span");
          titleSpan.textContent = rel.title;
          const subSmall = document.createElement("small");
          subSmall.textContent = rCfg.label;
          metaWrap.append(titleSpan, subSmall);
          btn.append(img, metaWrap);
          btn.addEventListener("click", () => openProductDetail(rel.id, btn));
          relatedGrid.appendChild(btn);
        });
      }

      modal.hidden = false;
      const closeBtn = qs(".piece-modal__close", modal);
      if (closeBtn) window.requestAnimationFrame(() => closeBtn.focus());
    }

    function closePieceModal() {
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      if (modalImg) {
        modalImg.style.transform = "";
        modalImg.style.transformOrigin = "center";
      }
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus();
      }
    }

    if (modal) {
      qsa("[data-modal-close]", modal).forEach((el) => {
        el.addEventListener("click", closePieceModal);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.hidden) closePieceModal();
      });
    }

    if (addBagBtn) {
      addBagBtn.addEventListener("click", () => {
        if (!currentProduct) return;
        bagItems.set(currentProduct.title, currentProduct);
        renderBag();
        if (modalStatus) {
          modalStatus.hidden = false;
          modalStatus.textContent = `${currentProduct.title} added to your shopping bag.`;
        }
      });
    }

    if (saveWishBtn) {
      saveWishBtn.addEventListener("click", () => {
        if (!currentProduct) return;
        const cfg = CategoryMotionEngine.resolve(currentProduct.category);
        const key = `${currentProduct.title} — ${cfg.label}`;
        const saved = toggleWishlistItem(key);
        if (modalStatus) {
          modalStatus.hidden = false;
          modalStatus.textContent = saved
            ? `${currentProduct.title} saved to your wishlist.`
            : `${currentProduct.title} removed from your wishlist.`;
        }
      });
    }

    if (bookInquiryBtn) {
      bookInquiryBtn.addEventListener("click", () => {
        const piece = currentProduct;
        closePieceModal();
        scrollToSection("#store");
        const form = qs("#private-viewing-form");
        const toggle = qs("#book-viewing-toggle");
        const guestInput = qs("#viewing-name");
        const collectionSelect = qs("#viewing-collection");
        const feedback = qs("#store-feedback");
        if (form && form.hidden && toggle) toggle.click();
        if (collectionSelect && piece) {
          const cfg = CategoryMotionEngine.resolve(piece.category);
          const wanted = piece.category === "pendants" || piece.category === "chains" ? "Pendants & Chains" : cfg.label;
          const hasOption = Array.from(collectionSelect.options).some((opt) => opt.value === wanted);
          if (hasOption) collectionSelect.value = wanted;
        }
        if (feedback && piece) {
          feedback.hidden = false;
          feedback.textContent = `Preparing private salon inquiry for ${piece.title}.`;
        }
        if (guestInput) window.requestAnimationFrame(() => guestInput.focus());
      });
    }

    // Interactive Optical 2x Loupe on Desktop Pointer Hover
    if (loupeStage && modalImg && loupeLens) {
      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (finePointer && !reducedMotion) {
        loupeStage.addEventListener("pointermove", (e) => {
          const rect = loupeStage.getBoundingClientRect();
          const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
          loupeStage.classList.add("is-loupe-active");
          modalImg.style.transformOrigin = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
          modalImg.style.transform = "scale(2.05)";
          loupeLens.style.left = `${x.toFixed(1)}%`;
          loupeLens.style.top = `${y.toFixed(1)}%`;
        });
        loupeStage.addEventListener("pointerleave", () => {
          loupeStage.classList.remove("is-loupe-active");
          modalImg.style.transformOrigin = "center";
          modalImg.style.transform = currentViewMode === "macro" ? "scale(1.38)" : "";
        });
      }
    }

    // Bind static section triggers cleanly to PDP
    qsa("[data-open-pdp]").forEach((trigger) => {
      const pdpId = trigger.getAttribute("data-open-pdp");
      if (!pdpId) return;
      trigger.style.cursor = "pointer";
      trigger.addEventListener("click", () => openProductDetail(pdpId, trigger));
    });

    renderInitialCatalogue();

    return {
      openProductDetail,
      applyFilter,
    };
  }

  /* --------------------------------------------------------------------------
     5. EARRINGS STUDIO SUSPENSION SHOWCASE (#earrings)
     -------------------------------------------------------------------------- */
  function initEarringCinema(openProductDetail) {
    const stage = qs("#earrings-stage");
    if (!stage) return;

    const canvasWrap = qs("#earrings-studio-canvas", stage);
    const pieces = qsa(".showcase-pedestal", stage);
    const dots = qsa("[data-earring-dot]", stage);
    const prevBtn = qs("#earrings-prev-btn", stage);
    const nextBtn = qs("#earrings-next-btn", stage);
    const captionEl = qs("#earrings-caption", stage);
    const counterEl = qs("#earrings-active-counter", stage);
    const titleEl = qs("#earrings-active-title", stage);
    const subEl = qs("#earrings-active-sub", stage);
    const timerFillEl = qs("#earrings-timer-fill", stage);
    const pdpBtn = qs("#earrings-open-pdp-btn", stage);

    const total = pieces.length;
    if (!total) return;

    const CYCLE_MS = 3800;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leaveTimeouts = new Map();

    let activeIdx = 0;
    let inViewport = false;
    let advanceTimerId = null;
    let swapTextTimerId = null;

    if (canvasWrap) {
      canvasWrap.style.setProperty("--cycle-ms", `${CYCLE_MS}ms`);
    }

    function clearAdvanceTimer() {
      if (advanceTimerId) {
        window.clearTimeout(advanceTimerId);
        advanceTimerId = null;
      }
    }

    function restartProgressBar() {
      if (!timerFillEl) return;
      timerFillEl.classList.remove("is-animating");
      void timerFillEl.offsetWidth;
      if (!prefersReducedMotion) timerFillEl.classList.add("is-animating");
    }

    function scheduleAutoAdvance() {
      clearAdvanceTimer();
      if (prefersReducedMotion) return;
      restartProgressBar();
      advanceTimerId = window.setTimeout(() => {
        setActivePiece(activeIdx + 1, 1);
      }, CYCLE_MS);
    }

    function setActivePiece(nextIdx, direction = 1, immediate = false) {
      const normalized = ((nextIdx % total) + total) % total;
      const prevIdx = activeIdx;
      const enterOffset = direction >= 0 ? "34px" : "-34px";
      activeIdx = normalized;

      pieces.forEach((el, idx) => {
        const tid = leaveTimeouts.get(idx);
        if (tid) {
          window.clearTimeout(tid);
          leaveTimeouts.delete(idx);
        }

        if (idx === activeIdx) {
          el.style.setProperty("--enter-x", enterOffset);
          el.setAttribute("aria-hidden", "false");
          el.removeAttribute("tabindex");
          if (immediate || prefersReducedMotion || prevIdx === activeIdx) {
            el.setAttribute("data-state", "active");
          } else {
            el.setAttribute("data-state", "entering");
            void el.offsetWidth;
            el.setAttribute("data-state", "active");
          }
        } else if (idx === prevIdx && prevIdx !== activeIdx && !immediate && !prefersReducedMotion) {
          el.style.setProperty("--enter-x", enterOffset);
          el.setAttribute("data-state", "leaving");
          el.setAttribute("aria-hidden", "true");
          el.setAttribute("tabindex", "-1");
          const outTimer = window.setTimeout(() => {
            if (idx !== activeIdx) el.setAttribute("data-state", "hidden");
            leaveTimeouts.delete(idx);
          }, 760);
          leaveTimeouts.set(idx, outTimer);
        } else {
          el.setAttribute("data-state", "hidden");
          el.setAttribute("aria-hidden", "true");
          el.setAttribute("tabindex", "-1");
        }
      });

      dots.forEach((dot, dIdx) => {
        const active = dIdx === activeIdx;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", String(active));
      });

      const activeEl = pieces[activeIdx];
      if (activeEl) {
        const nextNum = activeEl.getAttribute("data-num") || `0${activeIdx + 1} / 0${total}`;
        const nextTitle = activeEl.getAttribute("data-title") || "";
        const nextSub = activeEl.getAttribute("data-subtitle") || "";

        if (!captionEl || prefersReducedMotion || immediate) {
          if (counterEl) counterEl.textContent = nextNum;
          if (titleEl) titleEl.textContent = nextTitle;
          if (subEl) subEl.textContent = nextSub;
        } else {
          if (swapTextTimerId) window.clearTimeout(swapTextTimerId);
          captionEl.classList.add("is-swapping");
          swapTextTimerId = window.setTimeout(() => {
            if (counterEl) counterEl.textContent = nextNum;
            if (titleEl) titleEl.textContent = nextTitle;
            if (subEl) subEl.textContent = nextSub;
            captionEl.classList.remove("is-swapping");
          }, 220);
        }
      }

      if (inViewport || !immediate) {
        scheduleAutoAdvance();
      }
    }

    function openActiveEarringDetail(trigger) {
      const activeEl = pieces[activeIdx];
      const pdpId = activeEl ? activeEl.getAttribute("data-pdp-id") : null;
      if (pdpId && openProductDetail) openProductDetail(pdpId, trigger);
    }

    pieces.forEach((el, idx) => {
      el.addEventListener("click", () => {
        if (idx === activeIdx) openActiveEarringDetail(el);
        else setActivePiece(idx, idx > activeIdx ? 1 : -1);
      });
    });

    if (pdpBtn) {
      pdpBtn.addEventListener("click", () => openActiveEarringDetail(pdpBtn));
    }

    dots.forEach((dot, dIdx) => {
      dot.addEventListener("click", () => {
        if (dIdx !== activeIdx) setActivePiece(dIdx, dIdx > activeIdx ? 1 : -1);
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", () => setActivePiece(activeIdx - 1, -1));
    if (nextBtn) nextBtn.addEventListener("click", () => setActivePiece(activeIdx + 1, 1));

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActivePiece(activeIdx - 1, -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActivePiece(activeIdx + 1, 1);
      }
    });

    let touchStartX = null;
    stage.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) setActivePiece(dx < 0 ? activeIdx + 1 : activeIdx - 1, dx < 0 ? 1 : -1);
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          inViewport = entry.isIntersecting;
          if (entry.isIntersecting) scheduleAutoAdvance();
          else {
            clearAdvanceTimer();
            if (timerFillEl) timerFillEl.classList.remove("is-animating");
          }
        });
      }, { threshold: 0.06 });
      obs.observe(stage);
    } else {
      inViewport = true;
      scheduleAutoAdvance();
    }

    setActivePiece(0, 1, true);
  }

  /* --------------------------------------------------------------------------
     6. EXPERIENCE TABS, SALON CONCIERGE & CATEGORY MOTION OBSERVER
     -------------------------------------------------------------------------- */
  function initSignatureExperience() {
    const tabs = qsa("[data-exp-tab]");
    const panels = qsa("[data-exp-panel]");
    if (!tabs.length || !panels.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetId = tab.getAttribute("data-exp-tab");
        tabs.forEach((t) => {
          const selected = t.getAttribute("data-exp-tab") === targetId;
          t.classList.toggle("is-active", selected);
          t.setAttribute("aria-selected", String(selected));
        });
        panels.forEach((p) => {
          p.hidden = p.getAttribute("data-exp-panel") !== targetId;
        });
      });
    });
  }

  function initSalonConcierge() {
    const storeFeedback = qs("#store-feedback");
    const footerFeedback = qs("#footer-feedback");
    const viewingToggle = qs("#book-viewing-toggle");
    const viewingForm = qs("#private-viewing-form");
    const viewingName = qs("#viewing-name");
    const viewingCollection = qs("#viewing-collection");

    if (viewingToggle && viewingForm) {
      viewingToggle.addEventListener("click", () => {
        const opening = viewingForm.hidden;
        viewingForm.hidden = !opening;
        viewingToggle.setAttribute("aria-expanded", String(opening));
        if (opening && viewingName) window.requestAnimationFrame(() => viewingName.focus());
      });

      viewingForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const guest = viewingName ? viewingName.value.trim() : "";
        const focusCol = viewingCollection ? viewingCollection.value : "signature creations";
        if (storeFeedback) {
          storeFeedback.hidden = false;
          storeFeedback.textContent = guest
            ? `Thank you, ${guest} — your salon viewing interest for ${focusCol} has been noted by our concierge.`
            : `Your private viewing interest for ${focusCol} has been noted.`;
        }
        viewingForm.hidden = true;
        viewingToggle.setAttribute("aria-expanded", "false");
        viewingForm.reset();
      });
    }

    qsa("[data-placeholder-action]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const action = el.getAttribute("data-placeholder-action");
        if (action === "directions" && storeFeedback) {
          storeFeedback.hidden = false;
          storeFeedback.textContent = "Private showroom address coordinates will be published once finalized.";
        }
        if (action === "social" && footerFeedback) {
          footerFeedback.hidden = false;
          footerFeedback.textContent = "Official social handles are linked via our maison announcements.";
        }
      });
    });
  }

  function initMotionAndRevealObservers() {
    // 1. Bind every static [data-anim-target] card via category registry
    qsa("[data-anim-target]").forEach((el) => {
      const cat = el.getAttribute("data-category");
      const override = el.getAttribute("data-anim-override");
      if (cat || override) CategoryMotionEngine.apply(el, cat, override);
    });

    const animatedNodes = qsa("[data-anim-target], [data-reveal], .scroll-reveal-card");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!("IntersectionObserver" in window) || reducedMotion) {
      animatedNodes.forEach((el) => {
        el.classList.add("is-inview", "is-revealed");
      });
      return;
    }

    const viewObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview", "is-revealed");
          } else {
            // Pause off-viewport category shimmer loops cleanly for performance
            entry.target.classList.remove("is-inview");
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    animatedNodes.forEach((el) => viewObs.observe(el));

    // Scroll progress bar
    const progressBar = qs("#scroll-progress-bar");
    if (progressBar) {
      let ticking = false;
      const updateBar = () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) {
          progressBar.style.transform = `scaleX(${Math.max(0, Math.min(1, window.scrollY / maxScroll)).toFixed(4)})`;
        }
        ticking = false;
      };
      updateBar();
      window.addEventListener("scroll", () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateBar);
        }
      }, { passive: true });
    }

    // Active section nav spy
    const spySections = ["home", "collections", "necklaces", "earrings", "rings", "bangles", "bridal", "featured", "about"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (spySections.length) {
      const spyObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveNav(`#${entry.target.id}`);
          });
        },
        { threshold: 0.3 }
      );
      spySections.forEach((sec) => spyObs.observe(sec));
    }
  }

  /* --------------------------------------------------------------------------
     6B. HYBRID ALTERNATING SPLIT-SCREEN VIDEO EXPERIENCE
     Reusable category video registry + viewport play/pause controller +
     smooth reveal transitions without scroll hijacking or snapping.
     -------------------------------------------------------------------------- */
  const CATEGORY_VIDEO_CONFIG = Object.freeze({
    necklace: { src: "assets/videos/necklace-showcase.mp4", poster: "assets/images/featured-diamond-pendant.jpg", status: "available" },
    earrings: { src: "assets/videos/earrings-showcase.mp4", poster: "assets/images/earring-cutout-rosette.png", status: "available" },
    rings: { src: "assets/videos/rings-showcase.mp4", poster: "assets/images/hero-ring-rose-gold.jpg", status: "awaiting-asset" },
    bangles: { src: "assets/videos/bangles-showcase.mp4", poster: "assets/images/kinetic-filigree-bangle.jpg", status: "awaiting-asset" },
    "bridal-sets": { src: "assets/videos/bridal-showcase.mp4", poster: "assets/images/collection-bridal.jpg", status: "awaiting-asset" },
  });

  function initNecklaceWindowShowcase(onExploreNecklaces) {
    const journey = qs("#necklace-showcase");
    if (!journey) return;

    const scenes = qsa(".split-scene", journey);
    const videos = qsa(".chapter-video");
    const toggleBtns = qsa("[data-video-toggle]");
    const videoBands = qsa("[data-video-chapter]");
    const exploreLinks = qsa("[data-scene-explore]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Respect reduced motion for autoplay videos
    if (prefersReducedMotion) {
      videos.forEach((v) => {
        v.removeAttribute("autoplay");
        v.pause();
      });
    }

    // Play/Pause toggle pills (Spenta-style subtle control)
    toggleBtns.forEach((btn) => {
      const targetId = btn.getAttribute("data-video-toggle");
      const video = targetId ? qs(`#${targetId}`) : null;
      if (!video) return;
      btn.addEventListener("click", () => {
        if (video.paused) {
          video.play().catch(() => {});
          btn.textContent = "Pause Film";
          btn.setAttribute("aria-pressed", "false");
          video.dataset.userPaused = "false";
        } else {
          video.pause();
          btn.textContent = "Play Film";
          btn.setAttribute("aria-pressed", "true");
          video.dataset.userPaused = "true";
        }
      });
    });

    if ("IntersectionObserver" in window && !prefersReducedMotion) {
      const sceneObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const chapterVideos = qsa(".chapter-video", entry.target);
            if (entry.isIntersecting) {
              entry.target.classList.add("is-inview");
              chapterVideos.forEach((video) => {
                if (video.dataset.userPaused !== "true" && video.paused) {
                  video.play().catch(() => {});
                }
              });
            } else {
              chapterVideos.forEach((video) => {
                if (!video.paused) video.pause();
              });
            }
          });
        },
        { threshold: 0.16, rootMargin: "0px 0px -6% 0px" }
      );
      scenes.forEach((scene) => sceneObserver.observe(scene));
      videoBands.forEach((band) => {
        if (!band.classList.contains("split-scene")) sceneObserver.observe(band);
      });
    } else {
      scenes.forEach((scene) => scene.classList.add("is-inview"));
    }

    exploreLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        const categoryKey = link.getAttribute("data-scene-explore");
        const targetHash = link.getAttribute("data-scene-target") || link.getAttribute("href");
        if (!targetHash) return;
        e.preventDefault();
        if (categoryKey === "necklace" && targetHash === "#necklaces" && typeof onExploreNecklaces === "function") {
          onExploreNecklaces();
          return;
        }
        scrollToSection(targetHash);
        setActiveNav(targetHash);
        if (window.location.hash !== targetHash) {
          window.history.replaceState(null, "", targetHash);
        }
      });
    });

    // Expose config for diagnostics/future category video drop-ins
    window.HIDAYA_VIDEO_CONFIG = CATEGORY_VIDEO_CONFIG;

    // Initialize Spenta-style Collection Narrative Tag Bar (#collections)
    initNarrativeTagBar();
    initMiraEarringsShowcase();
    initHeroFilm();
    initCollapsingStrips();
    initFanOutDeck();
    initStripChapters();
    initMaisonHero();
  }

  function initMaisonHero() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const navEntries = performance.getEntriesByType && performance.getEntriesByType("navigation");
    const isReload = navEntries && navEntries[0] && navEntries[0].type === "reload";
    if (isReload && window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (isReload || !window.location.hash || window.location.hash === "#home") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }

    const vid = qs("#maison-hero-video");
    if (!vid) return;
    vid.muted = true;
    const ensurePlay = () => {
      if (vid.paused) vid.play().catch(() => {});
    };
    ensurePlay();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) ensurePlay();
    });
  }

  // Accurate scroll-spy for sticky .deep-index-nav so active tab ALWAYS matches the visible chapter
  (function initAccurateChapterSpy() {
    const setup = () => {
      const links = Array.from(document.querySelectorAll(".deep-index-link"));
      const ids = ["row-necklaces", "exp-earrings", "exp-rings", "exp-bracelets"];
      const chapters = ids.map((id) => document.getElementById(id)).filter(Boolean);
      if (!links.length || !chapters.length) return;

      const updateActive = () => {
        const probeY = window.innerHeight * 0.42;
        let currentId = chapters[0].id;
        for (const ch of chapters) {
          const r = ch.getBoundingClientRect();
          if (r.top <= probeY) {
            currentId = ch.id;
          }
        }
        links.forEach((lnk) => {
          const isMatch = lnk.getAttribute("href") === "#" + currentId;
          lnk.classList.toggle("is-active", isMatch);
        });
      };

      window.addEventListener("scroll", updateActive, { passive: true });
      window.addEventListener("resize", updateActive, { passive: true });
      updateActive();
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Continuous Jumping Diamond Dots -> JEWELLERS -> Butterfly H Emblem (#brand-cinema, ?v=104)
  // Cursive "Hidaya" appears first (dots hidden) -> 3 metallic rose-gold diamond dots
  // drop continuously (overlapping, NOT waiting) onto H, bounce smoothly across, and
  // paste directly onto i (32.8%), middle a (61.8%), and final a (86.2%) ->
  // "JEWELLERS" reveals below -> butterfly H emblem forms above to complete the logo ->
  // champagne halo & diagonal light sweep -> seamless dock into #header-logo-img.
  (function initBrandCinemaEntrance() {
    const setup = () => {
      const stage = document.getElementById("brand-cinema");
      const wrap = document.getElementById("hx-c-wrap");
      const dot1 = document.getElementById("hx-c-dot-1");
      const dot2 = document.getElementById("hx-c-dot-2");
      const dot3 = document.getElementById("hx-c-dot-3");
      const jDots = [
        document.getElementById("hx-jdot-0"),
        document.getElementById("hx-jdot-1"),
        document.getElementById("hx-jdot-2"),
      ];
      const pulseDots = [dot1, dot2, dot3];
      const targetLogo = document.getElementById("header-logo-img");
      const replayBtn = document.getElementById("bc-replay-btn");
      const soundBtn = document.getElementById("hx-c-sound-btn");
      if (!stage || !wrap || !jDots[0] || !jDots[1] || !jDots[2]) return;

      // Delicate Web Audio crystalline diamond chimes (zero external audio files!)
      let audioCtx = null;
      let soundEnabled = true;
      const getAudio = () => {
        if (!soundEnabled) return null;
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          audioCtx = new AC();
        }
        if (audioCtx.state === "suspended") {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      };
      const playTone = (freq, dur = 0.55, vol = 0.08, type = "sine", delay = 0) => {
        const ctx = getAudio();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      };
      const playHBounce = () => playTone(320, 0.16, 0.055, "triangle");
      const playDotChime = (idx) => {
        // Ascending crystalline luxury chord: E6 -> G#6 -> B6
        const notes = [1318.5, 1661.2, 1975.5];
        const f = notes[idx] || 1318.5;
        playTone(f, 0.85, 0.065, "sine", 0);
        playTone(f * 2, 0.42, 0.022, "sine", 0.01);
      };
      const playEmblemChord = () => {
        // Soft warm champagne harp swell when complete Hidaya logo forms
        playTone(523.25, 1.8, 0.04, "sine", 0.0);
        playTone(659.25, 1.8, 0.036, "sine", 0.08);
        playTone(783.99, 1.9, 0.036, "sine", 0.16);
        playTone(1046.5, 2.2, 0.03, "sine", 0.24);
      };

      if (soundBtn) {
        soundBtn.addEventListener("click", () => {
          soundEnabled = !soundEnabled;
          soundBtn.textContent = soundEnabled ? "Sound On" : "Sound Off";
          if (soundEnabled) getAudio();
        });
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        stage.classList.add("is-done");
        return;
      }

      const savedBodyOverflow = document.body.style.overflow;
      const savedHtmlOverflow = document.documentElement.style.overflow;
      const savedLogoOpacity = targetLogo ? targetLogo.style.opacity : "";
      const savedLogoTransition = targetLogo ? targetLogo.style.transition : "";
      let locked = false;

      const lockPage = () => {
        if (locked) return;
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        if (targetLogo) {
          targetLogo.style.transition = "opacity 360ms ease";
          targetLogo.style.opacity = "0";
        }
        locked = true;
      };
      const restorePage = () => {
        if (!locked) return;
        document.body.style.overflow = savedBodyOverflow;
        document.documentElement.style.overflow = savedHtmlOverflow;
        if (targetLogo) {
          targetLogo.style.opacity = savedLogoOpacity;
          targetLogo.style.transition = savedLogoTransition;
        }
        locked = false;
      };

      let timers = [];
      let rafId = 0;
      const clearTimers = () => {
        timers.forEach((id) => window.clearTimeout(id));
        timers = [];
      };
      const later = (fn, ms) => timers.push(window.setTimeout(fn, ms));

      const pulseDot = (el) => {
        if (!el) return;
        el.classList.remove("is-pulse");
        void el.offsetWidth;
        el.classList.add("is-pulse");
      };

      // Exact pixel-verified landing coordinates (% of .hx-c-art) from flood-fill measurement:
      // H top center = (14.5%, 56.5%) -> i dot (31.25%, 61.00%), a dot (60.60%, 62.38%), last a dot (86.72%, 62.38%)
      const H_PT = { x: 14.5, y: 56.5 };
      const DOTS = [
        { el: jDots[0], pulse: pulseDots[0], tx: 31.25, ty: 61.00, delay: 650,  dropMs: 650, hopMs: 950,  arc: 16 },
        { el: jDots[1], pulse: pulseDots[1], tx: 60.60, ty: 62.38, delay: 1450, dropMs: 650, hopMs: 1150, arc: 23 },
        { el: jDots[2], pulse: pulseDots[2], tx: 86.72, ty: 62.38, delay: 2250, dropMs: 650, hopMs: 1350, arc: 29 },
      ];

      const placeDot = (el, x, y, scale = 1, rot = 45, opacity = 1) => {
        el.style.left = `${x}%`;
        el.style.top = `${y}%`;
        el.style.opacity = String(opacity);
        el.style.transform = `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`;
      };

      const run = () => {
        clearTimers();
        window.cancelAnimationFrame(rafId);

        wrap.style.transform = "";
        wrap.style.opacity = "";
        stage.classList.remove("is-done", "is-draw", "is-emblem", "is-jewellers", "is-collide", "is-forge", "is-halo", "is-sheen", "is-reveal-bg");
        pulseDots.forEach((d) => d && d.classList.remove("is-pulse"));
        DOTS.forEach((d) => {
          d.bounced = false;
          d.landed = false;
          d.el.classList.remove("is-landed");
          d.el.style.opacity = "0";
        });

        lockPage();
        void stage.offsetWidth;

        // 0.2s: Smoothly reveal intact cursive "Hidaya" body (without dots & emblem)
        later(() => {
          stage.classList.add("is-draw");
        }, 200);

        // Continuous overlapping physics loop for all 3 jumping diamond dots with sound
        const startTs = performance.now();
        const animateDots = (now) => {
          const elapsed = now - startTs;
          let anyActive = false;

          for (let i = 0; i < DOTS.length; i++) {
            const d = DOTS[i];
            const local = elapsed - d.delay;
            if (local < 0) {
              anyActive = true;
              continue;
            }
            if (local < d.dropMs) {
              anyActive = true;
              const p = local / d.dropMs;
              const ease = p * p;
              const y = -10 + (H_PT.y - -10) * ease;
              placeDot(d.el, H_PT.x, y, 0.92 + 0.14 * p, 45 + (1 - p) * 90, Math.min(1, p * 2.2));
            } else if (local < d.dropMs + d.hopMs) {
              if (!d.bounced) {
                d.bounced = true;
                playHBounce();
              }
              anyActive = true;
              const p = (local - d.dropMs) / d.hopMs;
              // Smooth sinusoidal deceleration curve for effortless graceful arc
              const easeP = 0.5 - 0.5 * Math.cos(p * Math.PI);
              const x = H_PT.x + (d.tx - H_PT.x) * easeP;
              const yLin = H_PT.y + (d.ty - H_PT.y) * easeP;
              const y = yLin - 4 * d.arc * p * (1 - p);
              const air = Math.sin(p * Math.PI);
              placeDot(d.el, x, y, 1 + air * 0.16, 45 + easeP * 180, 1);
            } else {
              placeDot(d.el, d.tx, d.ty, 1, 45, 1);
              if (!d.landed) {
                d.landed = true;
                d.el.classList.add("is-landed");
                pulseDot(d.pulse);
                playDotChime(i);
              }
            }
          }

          if (anyActive) {
            rafId = window.requestAnimationFrame(animateDots);
          }
        };
        rafId = window.requestAnimationFrame(animateDots);

        // 4.55s: Smoothly reveal original JEWELLERS wordmark below Hidaya BEFORE collision
        later(() => {
          stage.classList.add("is-jewellers");
        }, 4550);

        // 5.85s: EXTREME 3D COLLISION — BOTH words surge upward into the emblem focal point!
        later(() => {
          stage.classList.add("is-collide");
          playHBounce();
        }, 5850);

        // 6.45s: Golden light flare bursts at exact impact point -> butterfly H emblem forges out!
        later(() => {
          stage.classList.add("is-forge");
          playEmblemChord();
        }, 6450);

        // 6.72s: Release words back cleanly beneath the forged butterfly H emblem as ONE unified logo
        later(() => {
          stage.classList.remove("is-collide");
          stage.classList.add("is-emblem");
        }, 6720);

        // 7.65s: Soft champagne-gold halo blooms gently behind the complete logo
        later(() => {
          stage.classList.add("is-halo");
        }, 7650);

        // 8.1s: Fine diagonal metallic light sweep across the complete logo
        later(() => {
          stage.classList.add("is-sheen");
        }, 8100);

        // 9.75s -> 11.1s: Smoothly dock logo dead-center onto #header-logo-img (zero jump!)
        later(() => {
          const hero = document.getElementById("home");
          if (hero) hero.classList.add("is-revealed");
          stage.classList.add("is-reveal-bg");
          if (targetLogo) {
            wrap.style.transformOrigin = "center center";
            const from = wrap.getBoundingClientRect();
            const to = targetLogo.getBoundingClientRect();
            const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
            const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
            const scale = Math.max(0.06, Math.min(to.width / Math.max(1, from.width), to.height / Math.max(1, from.height)));
            wrap.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          }
          // Hand off seamlessly once the moving logo settles on #header-logo-img
          later(() => {
            if (targetLogo) {
              targetLogo.style.transition = "opacity 320ms ease";
              targetLogo.style.opacity = "1";
            }
            wrap.style.transition = "opacity 320ms ease";
            wrap.style.opacity = "0";
          }, 1140);
          later(() => {
            restorePage();
            stage.classList.add("is-done");
          }, 1480);
        }, 9750);
      };

      if (replayBtn) {
        replayBtn.addEventListener("click", run);
      }

      run();
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Step-by-step curtain-fold reveal: H -> I -> D -> A -> Y -> A -> JEWELLERS
  (function initCurtainFoldHero() {
    const setup = () => {
      const stage = document.getElementById("cf-stage");
      const replay = document.getElementById("cf-replay");
      if (!stage) return;

      const play = () => {
        stage.classList.remove("is-playing");
        void stage.offsetWidth;
        stage.classList.add("is-playing");
      };

      if (replay) replay.addEventListener("click", play);
      window.requestAnimationFrame(play);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Vertical 3D bottom-to-top folding HIDAYA letter reveal hero
  (function initFoldLettersHero() {
    const setup = () => {
      const stage = document.getElementById("fold-stage");
      const replay = document.getElementById("fold-replay");
      if (!stage) return;

      const play = () => {
        stage.classList.remove("is-playing");
        void stage.offsetWidth;
        stage.classList.add("is-playing");
      };

      if (replay) replay.addEventListener("click", play);
      window.requestAnimationFrame(play);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Premium Header Search, Mega Menu, Store Locator, WhatsApp & Appointment (?v=126)
  (function initLuxuryHeaderAndMenu() {
    const setup = () => {
      const mega = document.getElementById("hx-mega-menu");
      const menuOpen = document.getElementById("hx-menu-open");
      const menuClose = document.getElementById("hx-mega-close");
      const megaBackdrop = document.getElementById("hx-mega-backdrop");
      const megaHome = document.getElementById("hx-mega-home");

      const storeOpen = document.getElementById("hx-store-open");
      const waOpen = document.getElementById("hx-wa-open");
      const apptOpen = document.getElementById("hx-appt-open");

      const storeModal = document.getElementById("hx-store-modal");
      const waModal = document.getElementById("hx-wa-modal");
      const apptModal = document.getElementById("hx-appt-modal");
      const infoModal = document.getElementById("hx-info-modal");
      const infoKicker = document.getElementById("hx-info-kicker");
      const infoTitle = document.getElementById("hx-info-title");
      const infoBody = document.getElementById("hx-info-body");

      const searchForm = document.getElementById("hx-hdr-search");
      const searchInput = document.getElementById("hx-hdr-search-input");
      const searchResults = document.getElementById("hx-hdr-search-results");

      const apptForm = document.getElementById("hx-appt-form");
      const apptFeedback = document.getElementById("hx-appt-feedback");

      // Set verified official WhatsApp number here when ready (digits only, e.g. "9198XXXXXXXX")
      const VERIFIED_WHATSAPP = "";

      const allModals = [mega, storeModal, waModal, apptModal, infoModal].filter(Boolean);
      const closeAll = () => {
        allModals.forEach((m) => { m.hidden = true; });
        if (menuOpen) menuOpen.setAttribute("aria-expanded", "false");
        if (searchResults) searchResults.hidden = true;
      };
      const openModal = (m) => {
        closeAll();
        if (!m) return;
        m.hidden = false;
        if (m === mega && menuOpen) menuOpen.setAttribute("aria-expanded", "true");
      };

      const INFO_CONTENT = {
        about: {
          kicker: "The Hidaya Experience",
          title: "About Hidaya",
          body: "Hidaya Jewellers brings together muted metallic rose gold, rich classic gold, and natural diamonds in architectural silhouettes crafted for quiet permanence.",
        },
        heritage: {
          kicker: "The Hidaya Experience",
          title: "Our Heritage & Craftsmanship",
          body: "Every piece highlights natural metal finish, balanced proportion, and authentic studio photography — preserving real craftsmanship without artificial exaggeration.",
        },
        care: {
          kicker: "Customer Support",
          title: "Jewellery Care Guide",
          body: "Store rose-gold and gold creations separately in soft lined pouches. Keep away from perfumes, hairsprays, and moisture. Wipe gently with a clean, dry microfiber cloth after wear.",
        },
        faq: {
          kicker: "Customer Support",
          title: "Frequently Asked Questions",
          body: "Private salon viewings, bridal curation, and custom sizing enquiries can be requested through our Book an Appointment form. Exact showroom address details will be published once finalized.",
        },
        craftsmanship: {
          kicker: "About Us",
          title: "Craftsmanship",
          body: "Each piece reflects balanced proportion, natural metallic finish, and authentic studio photography — preserving real detail without exaggeration.",
        },
        pendants: {
          kicker: "Collections",
          title: "Pendants",
          body: "Dedicated pendant pieces are being curated for online preview. Request a private salon consultation to view available designs.",
        },
        chains: {
          kicker: "Collections",
          title: "Chains",
          body: "Dedicated chain designs are being curated for online preview. Request a private salon consultation to view available designs.",
        },
        anklets: {
          kicker: "Collections",
          title: "Anklets",
          body: "Anklets are being curated for online preview. Request a private salon consultation for current availability.",
        },
        nosepins: {
          kicker: "Collections",
          title: "Nose Pins",
          body: "Nose pins are being curated for online preview. Request a private salon consultation for current availability.",
        },
        latest: { kicker: "New Arrivals", title: "Latest Designs", body: "Latest arrivals are updated in our salon. Book a consultation for an early preview." },
        recent: { kicker: "New Arrivals", title: "Recently Added", body: "Recently added creations are available for private viewing by appointment." },
        popular: { kicker: "Bestsellers", title: "Most Popular Designs", body: "Explore our core hero chapters for featured Necklaces, Earrings, Rings, and Bracelets." },
        favourites: { kicker: "Bestsellers", title: "Customer Favourites", body: "Browse our featured collections or request a salon consultation to discover favourites." },
        track: { kicker: "Customer Support", title: "Track Your Order", body: "Order tracking instructions will be shared once Hidaya's official support channel is connected." },
        shipping: { kicker: "Customer Support", title: "Shipping & Delivery", body: "Shipping schedules and insured delivery options will be published once finalized." },
        returns: { kicker: "Customer Support", title: "Returns & Exchange Policy", body: "Official return and exchange terms will be published once finalized." },
        payment: { kicker: "Customer Support", title: "Payment Information", body: "Accepted payment methods will be confirmed directly through our salon concierge." },
        size: { kicker: "Customer Support", title: "Size Guide", body: "Custom sizing assistance for rings, bangles, bracelets, and chains is available during private consultations." },
        blogs: { kicker: "Blogs", title: "Latest Blogs", body: "Editorial stories and care articles are coming soon." },
        guides: { kicker: "Blogs", title: "Jewellery Guides", body: "Helpful buying and care guides are coming soon." },
        inspiration: { kicker: "Blogs", title: "Style & Inspiration", body: "Curated bridal and everyday styling stories are coming soon." },
      };

      // Accordion dropdown toggle for main menu items & MORE groups
      document.querySelectorAll("[data-hx-acc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const expanded = btn.getAttribute("aria-expanded") === "true";
          const panel = btn.nextElementSibling;
          if (!panel) return;
          btn.setAttribute("aria-expanded", expanded ? "false" : "true");
          panel.hidden = expanded;
        });
      });

      // Smooth jump from menu category links directly to their real section
      document.querySelectorAll("[data-hx-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-hx-nav");
          const map = {
            necklaces: "#row-necklaces",
            earrings: "#exp-earrings",
            rings: "#exp-rings",
            bracelets: "#exp-bracelets",
          };
          const sel = map[key];
          if (sel) {
            closeAll();
            const target = document.querySelector(sel);
            if (target) target.scrollIntoView({ behavior: "smooth" });
          }
        });
      });

      const CURATED_COLLECTIONS = {
        "new-arrivals": { title: "New Arrivals", ready: false },
        bestsellers: { title: "Bestsellers", ready: false },
        bridal: { title: "Bridal Collection", ready: true, target: "#row-necklaces" },
        signature: { title: "Signature Collection", ready: true, target: "#row-necklaces" },
        exclusive: { title: "Exclusive Designs", ready: false },
        gifting: { title: "Gifting Collection", ready: false },
      };

      const showInfo = (kicker, title, body) => {
        if (infoKicker) infoKicker.textContent = kicker;
        if (infoTitle) infoTitle.textContent = title;
        if (infoBody) infoBody.textContent = body;
        openModal(infoModal);
      };

      if (menuOpen) menuOpen.addEventListener("click", () => openModal(mega));
      if (menuClose) menuClose.addEventListener("click", closeAll);
      if (megaBackdrop) megaBackdrop.addEventListener("click", closeAll);
      if (megaHome) megaHome.addEventListener("click", closeAll);

      if (storeOpen) storeOpen.addEventListener("click", () => openModal(storeModal));
      if (apptOpen) apptOpen.addEventListener("click", () => openModal(apptModal));
      if (waOpen) waOpen.addEventListener("click", () => {
        if (VERIFIED_WHATSAPP) {
          window.open(`https://wa.me/${VERIFIED_WHATSAPP}?text=${encodeURIComponent("Hello Hidaya Jewellers, I would like to enquire about your collections.")}`, "_blank", "noopener");
        } else {
          openModal(waModal);
        }
      });

      document.querySelectorAll("[data-hx-close]").forEach((el) => {
        el.addEventListener("click", () => {
          const target = document.getElementById(el.getAttribute("data-hx-close"));
          if (target) target.hidden = true;
        });
      });
      document.querySelectorAll("[data-hx-switch]").forEach((el) => {
        el.addEventListener("click", () => {
          const target = document.getElementById(el.getAttribute("data-hx-switch"));
          openModal(target);
        });
      });

      document.querySelectorAll("[data-hx-info]").forEach((el) => {
        el.addEventListener("click", () => {
          const info = INFO_CONTENT[el.getAttribute("data-hx-info")];
          if (info) showInfo(info.kicker, info.title, info.body);
        });
      });

      document.querySelectorAll("[data-hx-menu-col]").forEach((el) => {
        el.addEventListener("click", () => {
          const cfg = CURATED_COLLECTIONS[el.getAttribute("data-hx-menu-col")];
          if (!cfg) return;
          if (cfg.ready && cfg.target) {
            closeAll();
            const sec = document.querySelector(cfg.target);
            if (sec) sec.scrollIntoView({ behavior: "smooth" });
          } else {
            showInfo(
              "Explore Collections",
              cfg.title,
              `${cfg.title} is currently being curated. Request a private consultation to preview upcoming pieces directly with our salon.`
            );
          }
        });
      });

      document.querySelectorAll("[data-hx-action]").forEach((el) => {
        el.addEventListener("click", () => {
          const act = el.getAttribute("data-hx-action");
          if (act === "appt") openModal(apptModal);
          else if (act === "store") openModal(storeModal);
          else if (act === "wa") {
            if (VERIFIED_WHATSAPP) {
              window.open(`https://wa.me/${VERIFIED_WHATSAPP}?text=${encodeURIComponent("Hello Hidaya Jewellers, I would like to enquire about your collections.")}`, "_blank", "noopener");
            } else {
              openModal(waModal);
            }
          } else if (act === "contact") {
            closeAll();
          }
        });
      });

      // Live search across real hero categories & curated collections
      const SEARCH_INDEX = [
        { label: "Necklaces", type: "Category", target: "#row-necklaces" },
        { label: "Earrings", type: "Category", target: "#exp-earrings" },
        { label: "Rings", type: "Category", target: "#exp-rings" },
        { label: "Bracelets & Bangles", type: "Category", target: "#exp-bracelets" },
        { label: "Bridal Collection", type: "Collection", target: "#row-necklaces" },
        { label: "Signature Collection", type: "Collection", target: "#row-necklaces" },
        { label: "New Arrivals", type: "Collection", info: "new-arrivals" },
        { label: "Bestsellers", type: "Collection", info: "bestsellers" },
        { label: "Exclusive Designs", type: "Collection", info: "exclusive" },
        { label: "Gifting Collection", type: "Collection", info: "gifting" },
        { label: "Jewellery Care Guide", type: "Experience", infoKey: "care" },
        { label: "Book an Appointment", type: "Assistance", modal: apptModal },
        { label: "Store Locator", type: "Assistance", modal: storeModal },
      ];

      const renderSearch = (query) => {
        if (!searchResults) return;
        const q = query.trim().toLowerCase();
        if (!q) {
          searchResults.hidden = true;
          return;
        }
        const hits = SEARCH_INDEX.filter((item) => item.label.toLowerCase().includes(q) || item.type.toLowerCase().includes(q));
        searchResults.innerHTML = "";
        if (!hits.length) {
          const empty = document.createElement("div");
          empty.className = "hx-search-item";
          empty.textContent = "No matching collections found.";
          searchResults.appendChild(empty);
        } else {
          hits.slice(0, 6).forEach((item) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "hx-search-item";
            b.innerHTML = `<span>${item.label}</span><small>${item.type}</small>`;
            b.addEventListener("click", () => {
              searchResults.hidden = true;
              if (item.target) {
                const sec = document.querySelector(item.target);
                if (sec) sec.scrollIntoView({ behavior: "smooth" });
              } else if (item.modal) {
                openModal(item.modal);
              } else if (item.infoKey && INFO_CONTENT[item.infoKey]) {
                const info = INFO_CONTENT[item.infoKey];
                showInfo(info.kicker, info.title, info.body);
              } else if (item.info && CURATED_COLLECTIONS[item.info]) {
                const cfg = CURATED_COLLECTIONS[item.info];
                showInfo("Explore Collections", cfg.title, `${cfg.title} is currently being curated. Book a private consultation for preview access.`);
              }
            });
            searchResults.appendChild(b);
          });
        }
        searchResults.hidden = false;
      };

      if (searchInput) {
        searchInput.addEventListener("input", () => renderSearch(searchInput.value));
        searchInput.addEventListener("focus", () => { if (searchInput.value.trim()) renderSearch(searchInput.value); });
      }
      if (searchForm) {
        searchForm.addEventListener("submit", (e) => {
          e.preventDefault();
          renderSearch(searchInput ? searchInput.value : "");
        });
      }
      document.addEventListener("click", (e) => {
        if (searchResults && searchForm && !searchForm.contains(e.target)) {
          searchResults.hidden = true;
        }
      });

      if (apptForm) {
        apptForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const name = (document.getElementById("hx-appt-name") || {}).value || "Guest";
          const focus = (document.getElementById("hx-appt-focus") || {}).value || "Private Salon Consultation";
          if (apptFeedback) {
            apptFeedback.textContent = `Thank you, ${name}. Your consultation request for ${focus} has been noted locally. Direct confirmation will be available once Hidaya's official contact details are linked.`;
            apptFeedback.hidden = false;
          }
          apptForm.reset();
        });
      }

      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeAll();
      });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Click-to-Open Centered Split Video + Story + Hyperlinked Tag Bar Modal (?v=137)
  (function initCinemaHeroGallery() {
    const setup = () => {
      const hero = document.getElementById("home");
      const modal = document.getElementById("hx-gallery-modal");
      const backdrop = document.getElementById("hx-gallery-backdrop");
      const closeBtn = document.getElementById("hx-gallery-close");
      const titleEl = document.getElementById("hx-gallery-title");
      const bioEl = document.getElementById("hx-gm-bio");
      const tagsEl = document.getElementById("hx-gm-tags");
      const ctaEl = document.getElementById("hx-gm-cta");
      const videoEl = document.getElementById("hx-gm-video");
      const photoEl = document.getElementById("hx-gm-photo");
      if (!hero || !modal || !titleEl || !bioEl || !tagsEl || !videoEl || !photoEl) return;

      // Ensure panels reveal smoothly even when reduced-motion skips the logo intro
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        hero.classList.add("is-revealed");
      }

      const COLLECTIONS = {
        necklaces: {
          title: "Necklaces",
          href: "#row-necklaces",
          video: "assets/videos/necklace-showcase.mp4?v=29",
          poster: "assets/images/hidaya-necklace-signature.jpg",
          bio: "Hand-finished collars, sculpted chokers, and layered bridal suites crafted in warm classic gold and muted rose gold. Designed to frame the collarbone with quiet balance, luminous light return, and heirloom comfort.",
          tags: [
            { label: "Signature Collar", href: "#row-necklaces" },
            { label: "Gold Choker", href: "#row-necklaces" },
            { label: "Rani Haar", href: "#row-necklaces" },
            { label: "Bridal Suite", href: "#row-necklaces" },
            { label: "Showroom Wall", href: "#row-necklaces" },
          ],
        },
        earrings: {
          title: "Earrings",
          href: "#exp-earrings",
          video: null,
          slides: [
            { src: "assets/images/hidaya-earring-hd-1.jpg", alt: "Hidaya bridal chandelier gold earring" },
            { src: "assets/images/hidaya-earring-hd-2.jpg", alt: "Hidaya signature drop earring pair" },
            { src: "assets/images/hidaya-earring-hd-3.jpg", alt: "Hidaya filigree earring detail" },
          ],
          bio: "Fine drops, chandeliers, and filigree silhouettes shaped for graceful movement and delicate poise. Each pair unites authentic goldsmithing detail with effortless wearability from intimate evenings to grand celebrations.",
          tags: [
            { label: "Bridal Drop", href: "#exp-earrings" },
            { label: "Signature Pair", href: "#exp-earrings" },
            { label: "Filigree Detail", href: "#exp-earrings" },
            { label: "Salon Classic", href: "#exp-earrings" },
          ],
        },
        rings: {
          title: "Rings",
          href: "#exp-rings",
          video: "assets/videos/rings-showcase.mp4",
          poster: "assets/images/hidaya-ring-sapphire.jpg",
          bio: "Architectural solitaire and gemstone rings set in rose gold and warm classic gold. Balanced proportions and hand-polished bezels highlight the natural colour and brilliance of every stone from every angle.",
          tags: [
            { label: "Sapphire Edit", href: "#exp-rings" },
            { label: "Floral Gold", href: "#exp-rings" },
            { label: "Velvet Classic", href: "#exp-rings" },
          ],
        },
        bracelets: {
          title: "Bracelets & Bangles",
          href: "#exp-bracelets",
          video: null,
          slides: [
            { src: "assets/images/hidaya-bracelet-twotone.jpg", alt: "Hidaya two-tone gold bracelet" },
            { src: "assets/images/hidaya-tray-bracelets-1.jpg", alt: "Hidaya bracelet tray" },
            { src: "assets/images/hidaya-tray-bracelets-2.jpg", alt: "Hidaya bangle selection" },
            { src: "assets/images/hidaya-showroom-chains-trays.jpg", alt: "Hidaya gold chains and trays" },
          ],
          bio: "Two-tone link bracelets, articulated chains, and classic bangles crafted for fluid drape around the wrist. Built for daily refinement or ceremonial layering with enduring lustre.",
          tags: [
            { label: "Two-Tone Link", href: "#exp-bracelets" },
            { label: "Salon Tray", href: "#exp-bracelets" },
            { label: "Chain Edit", href: "#exp-bracelets" },
            { label: "Bangles", href: "#exp-bracelets" },
          ],
        },
      };

      const heroVideos = Array.from(hero.querySelectorAll("video"));
      let modalSlideTimer = null;

      // Continuous seamless HD crossfade for the real Hidaya Earrings panel (matching upcoming page)
      const earringSlides = Array.from(hero.querySelectorAll(".hx-panel__earring-slide"));
      if (earringSlides.length > 1) {
        let eIdx = 0;
        window.setInterval(() => {
          if (!modal.hidden) return;
          earringSlides[eIdx].classList.remove("is-on");
          eIdx = (eIdx + 1) % earringSlides.length;
          earringSlides[eIdx].classList.add("is-on");
        }, 3600);
      }

      const stopModalMedia = () => {
        if (modalSlideTimer) {
          window.clearInterval(modalSlideTimer);
          modalSlideTimer = null;
        }
        videoEl.pause();
        videoEl.hidden = true;
        photoEl.hidden = true;
        photoEl.classList.remove("is-drift");
      };

      const closeModal = () => {
        stopModalMedia();
        modal.hidden = true;
        document.body.style.overflow = "";
        heroVideos.forEach((v) => v.play().catch(() => {}));
      };

      const jumpToSection = (href) => {
        closeModal();
        const target = document.querySelector(href);
        if (target) {
          window.setTimeout(() => {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 80);
        }
      };

      const openCat = (key) => {
        const col = COLLECTIONS[key];
        if (!col) return;
        stopModalMedia();

        titleEl.textContent = col.title;
        bioEl.textContent = col.bio;
        if (ctaEl) {
          ctaEl.href = col.href;
          ctaEl.onclick = (e) => {
            e.preventDefault();
            jumpToSection(col.href);
          };
        }

        tagsEl.innerHTML = "";
        col.tags.forEach((t) => {
          const a = document.createElement("a");
          a.href = t.href;
          a.className = "hx-gm-tag";
          a.textContent = t.label;
          a.addEventListener("click", (e) => {
            e.preventDefault();
            jumpToSection(t.href);
          });
          tagsEl.appendChild(a);
        });

        if (col.video) {
          videoEl.src = col.video;
          videoEl.poster = col.poster || "";
          videoEl.hidden = false;
          videoEl.currentTime = 0;
          videoEl.play().catch(() => {});
        } else if (col.slides && col.slides.length) {
          let sIdx = 0;
          photoEl.src = col.slides[0].src;
          photoEl.alt = col.slides[0].alt;
          photoEl.style.opacity = "1";
          photoEl.classList.add("is-drift");
          photoEl.hidden = false;
          if (col.slides.length > 1) {
            modalSlideTimer = window.setInterval(() => {
              sIdx = (sIdx + 1) % col.slides.length;
              photoEl.style.opacity = "0.18";
              window.setTimeout(() => {
                photoEl.src = col.slides[sIdx].src;
                photoEl.alt = col.slides[sIdx].alt;
                photoEl.style.opacity = "1";
              }, 260);
            }, 3200);
          }
        }

        modal.hidden = false;
        document.body.style.overflow = "hidden";
        heroVideos.forEach((v) => v.pause());
      };

      hero.querySelectorAll("[data-hx-cat]").forEach((btn) => {
        btn.addEventListener("click", () => openCat(btn.getAttribute("data-hx-cat")));
      });

      if (closeBtn) closeBtn.addEventListener("click", closeModal);
      if (backdrop) backdrop.addEventListener("click", closeModal);

      window.addEventListener("keydown", (e) => {
        if (!modal.hidden && e.key === "Escape") closeModal();
      });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Interactive Cinematic Hybrid Hero — switch real video / HD photo inside sculpted frame
  (function initHybridHero() {
    const setup = () => {
      const stage = document.getElementById("home");
      if (!stage || !stage.classList.contains("hero-hybrid")) return;

      const video = document.getElementById("hybrid-stage-video");
      const img = document.getElementById("hybrid-stage-img");
      const caption = document.getElementById("hybrid-caption");
      const cards = Array.from(stage.querySelectorAll("[data-hybrid-key]"));
      if (!video || !img || !cards.length) return;

      const media = {
        necklace: {
          label: "Necklaces",
          video: "assets/videos/necklace-showcase.mp4?v=29",
          image: "assets/images/hidaya-necklace-signature.jpg",
          alt: "Hidaya Jewellers signature gold necklace",
        },
        earrings: {
          label: "Earrings",
          video: null,
          image: "assets/images/hidaya-earring-hd-1.jpg",
          alt: "Hidaya Jewellers bridal gold drop earring",
        },
        rings: {
          label: "Rings",
          video: "assets/videos/rings-showcase.mp4",
          image: "assets/images/hidaya-ring-sapphire.jpg",
          alt: "Hidaya Jewellers sapphire gold ring",
        },
        bracelets: {
          label: "Bracelets",
          video: null,
          image: "assets/images/hidaya-bracelet-twotone.jpg",
          alt: "Hidaya Jewellers two-tone gold bracelet",
        },
      };

      const select = (key) => {
        const cfg = media[key];
        if (!cfg) return;

        cards.forEach((btn) => {
          const active = btn.getAttribute("data-hybrid-key") === key;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });

        if (caption) caption.textContent = cfg.label;

        img.src = cfg.image;
        img.alt = cfg.alt;

        if (cfg.video) {
          img.classList.remove("is-visible");
          if (video.getAttribute("src") !== cfg.video) {
            video.setAttribute("src", cfg.video);
            video.setAttribute("poster", cfg.image);
            video.load();
          }
          video.muted = true;
          video.classList.add("is-visible");
          video.play().catch(() => {
            video.classList.remove("is-visible");
            img.classList.add("is-visible");
          });
        } else {
          video.pause();
          video.classList.remove("is-visible");
          img.classList.add("is-visible");
        }
      };

      video.addEventListener("error", () => {
        video.classList.remove("is-visible");
        img.classList.add("is-visible");
      });

      cards.forEach((btn) => {
        btn.addEventListener("click", () => select(btn.getAttribute("data-hybrid-key")));
      });

      // Default selection: Necklaces live video
      select("necklace");
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Trigger the 4-card live fan-out hero immediately on load
  (function initHeroFanOut() {
    const setup = () => {
      const stage = document.querySelector("[data-hero-fan]");
      if (!stage) return;
      stage.querySelectorAll("video").forEach((v) => {
        v.muted = true;
        v.play().catch(() => {});
      });
      window.requestAnimationFrame(() => {
        window.setTimeout(() => stage.classList.add("is-fanned"), 120);
      });
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Scroll-linked glide: each Hero fan card flies smoothly into its matching
  // chapter media slot (Necklaces, Earrings, Rings, Bracelets) as you scroll,
  // and glides cleanly back to the Hero deck when scrolling upward.
  (function initHeroToSlotFlights() {
    const setup = () => {
      if (window.matchMedia("(max-width: 960px), (prefers-reduced-motion: reduce)").matches) return;
      const hero = document.getElementById("home");
      if (!hero) return;

      const mappings = [
        {
          cardSel: ".hero-fan-card--1",
          chapterSel: "#row-necklaces",
          targetSel: "#row-necklaces .spenta-video-card",
          poster: "assets/images/hidaya-necklace-signature.jpg",
          startRot: -12,
          arcX: 110, // enters gracefully from right side (matching its slot)
        },
        {
          cardSel: ".hero-fan-card--2",
          chapterSel: "#exp-earrings",
          targetSel: "#exp-earrings #earring-spotlight",
          poster: "assets/images/hidaya-earring-hd-1.jpg",
          startRot: -5,
          arcX: -120, // enters gracefully from left side (matching its slot)
        },
        {
          cardSel: ".hero-fan-card--3",
          chapterSel: "#exp-rings",
          targetSel: "#exp-rings .spenta-video-card",
          poster: "assets/images/hidaya-ring-sapphire.jpg",
          startRot: 5,
          arcX: 120, // enters gracefully from right side (matching its slot)
        },
        {
          cardSel: ".hero-fan-card--4",
          chapterSel: "#exp-bracelets",
          targetSel: "#exp-bracelets .live-drift-frame",
          poster: "assets/images/hidaya-bracelet-twotone.jpg",
          startRot: 12,
          arcX: -120, // enters gracefully from left side (matching its slot)
        },
      ];

      const layer = document.createElement("div");
      layer.className = "hero-transit-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);

      const dock = document.getElementById("corner-queue-dock");
      const dockItems = dock ? Array.from(dock.querySelectorAll(".cq-item")) : [];

      const items = mappings
        .map((m) => {
          const card = document.querySelector(m.cardSel);
          const chapter = document.querySelector(m.chapterSel);
          const target = document.querySelector(m.targetSel);
          if (!card || !chapter || !target) return null;
          target.classList.add("hero-chapter-dock-target");
          const vid = target.querySelector("video");
          if (vid) {
            vid.pause();
            vid.currentTime = 0;
          }

          const ghost = document.createElement("div");
          ghost.className = "hero-transit-card";
          const img = document.createElement("img");
          img.src = m.poster;
          img.alt = "";
          ghost.appendChild(img);
          layer.appendChild(ghost);
          return { ...m, card, chapter, target, vid, ghost };
        })
        .filter(Boolean);

      if (!items.length) return;

      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

      let ticking = false;
      const update = () => {
        ticking = false;
        const vh = window.innerHeight || 900;
        const scrollY = window.scrollY || 0;

        // First compute progress for each chapter and pick ONLY the single active arriving chapter
        let activeIdx = -1;
        let bestDist = Infinity;
        const progresses = items.map((it, idx) => {
          const chRect = it.chapter.getBoundingClientRect();
          const startAt = vh * 0.98;
          const endAt = 120;
          const p = clamp((startAt - chRect.top) / Math.max(1, startAt - endAt), 0, 1);
          if (scrollY >= 20 && p > 0.04 && p < 0.92) {
            const dist = Math.abs(0.5 - p);
            if (dist < bestDist) {
              bestDist = dist;
              activeIdx = idx;
            }
          }
          return { p, chRect };
        });

        items.forEach((it, idx) => {
          const { p, chRect } = progresses[idx];
          const isDocked = p >= 0.86;

          // Update line-wise corner queue dock: hide each thumbnail once pasted into its chapter
          if (dockItems[idx]) {
            dockItems[idx].classList.toggle("is-pasted", isDocked);
          }

          // Gate real video playback strictly until the card finishes docking into its slot
          it.target.classList.toggle("is-docked-visible", isDocked);
          it.target.classList.toggle("is-docked-pulse", p >= 0.88 && p <= 1.0 && chRect.bottom > 180);
          if (it.vid) {
            if (isDocked && chRect.bottom > 120) {
              if (it.vid.paused) it.vid.play().catch(() => {});
            } else {
              if (!it.vid.paused) it.vid.pause();
            }
          }

          // Only the single actively entering chapter renders its curved side-arc flight
          if (idx !== activeIdx) {
            it.ghost.style.opacity = "0";
            it.card.classList.remove("is-in-transit");
            return;
          }

          it.card.classList.add("is-in-transit");
          const e = easeInOutCubic(p);

          const toR = it.target.getBoundingClientRect();
          // Straight, clean VERTICAL drop-down directly into the slot — ZERO slanting, ZERO rotation!
          const startW = toR.width;
          const startH = toR.height;
          const startY = toR.top - vh * 0.58;

          const x = toR.left;
          const y = startY + (toR.top - startY) * e;
          const w = startW;
          const h = startH;

          let op = 1;
          if (p < 0.16) op = p / 0.16;
          else if (p > 0.80) op = (0.92 - p) / 0.12;

          it.ghost.style.width = `${w.toFixed(1)}px`;
          it.ghost.style.height = `${h.toFixed(1)}px`;
          it.ghost.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          it.ghost.style.opacity = `${clamp(op, 0, 1).toFixed(3)}`;
        });

        // Show the corner queue dock only after leaving the Hero while at least 1 upcoming card remains
        if (dock) {
          const remainingCount = dockItems.filter((el) => !el.classList.contains("is-pasted")).length;
          const pastHero = scrollY > Math.max(220, vh * 0.45);
          dock.classList.toggle("is-visible", pastHero && remainingCount > 0);
        }
      };

      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      };

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      update();
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  // Subtle pointer-reactive 3D perspective tilt on the main Ring showcase card
  (function initRingSubtleTilt() {
    const setup = () => {
      const card = document.querySelector(".spenta-video-card--rings");
      if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(1100px) rotateY(${(px * 6).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg) scale(1.02)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setup);
    } else {
      setup();
    }
  })();

  function initStripChapters() {
    const chapters = qsa("[data-strip-chapter]");
    if (!chapters.length) return;

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      chapters.forEach((ch) => ch.classList.add("is-open"));
      return;
    }

    // Unified rAF-throttled sync for ALL 4 sticky chapters (Necklaces, Earrings, Rings, Bracelets).
    // Opens when the chapter actually rises into view (never prematurely off-screen!),
    // handles fast/reverse scrolling & mid-page refresh, and re-arms cleanly below the fold.
    let ticking = false;
    const syncChapters = () => {
      ticking = false;
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const openLine = vh * 0.78;
      const resetLine = vh * 1.08;

      chapters.forEach((ch) => {
        const r = ch.getBoundingClientRect();
        const inView = r.top <= openLine && r.bottom >= 40;
        const farBelow = r.top > resetLine;
        if (inView && !ch.classList.contains("is-open")) {
          ch.classList.add("is-open");
        } else if (farBelow && ch.classList.contains("is-open")) {
          ch.classList.remove("is-open");
        }
      });
    };

    const requestSync = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(syncChapters);
      }
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(requestSync, {
        threshold: [0, 0.15, 0.35],
        rootMargin: "0px 0px -10% 0px",
      });
      chapters.forEach((ch) => io.observe(ch));
    }

    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", requestSync, { passive: true });
    syncChapters();

    // Active highlight state on cinematic browse tag bars
    qsa(".cine-tagbar").forEach((bar) => {
      const tags = qsa(".cine-tag", bar);
      tags.forEach((tag) => {
        tag.addEventListener("click", (e) => {
          e.preventDefault();
          tags.forEach((t) => t.classList.remove("is-active"));
          tag.classList.add("is-active");
        });
      });
    });
  }

  function initCollapsingStrips() {
    const rail = qs("[data-strips-rail]");
    if (!rail) return;
    const panels = qsa(".strip-panel", rail);
    if (!panels.length) return;

    const activate = (target) => {
      panels.forEach((p) => p.classList.toggle("is-active", p === target));
    };

    panels.forEach((panel) => {
      panel.addEventListener("mouseenter", () => {
        if (window.matchMedia("(min-width: 761px)").matches) activate(panel);
      });
      panel.addEventListener("click", (e) => {
        if (!e.target.closest(".strip-link") && !panel.classList.contains("is-active")) {
          activate(panel);
        }
      });
      panel.addEventListener("focus", () => activate(panel));
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              rail.classList.add("is-revealed");
              io.unobserve(rail);
            }
          });
        },
        { threshold: 0.18 }
      );
      io.observe(rail);
    } else {
      rail.classList.add("is-revealed");
    }
  }

  function initFanOutDeck() {
    const stage = qs("[data-fanout-stage]");
    if (!stage) return;

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              stage.classList.add("is-fanned");
              io.unobserve(stage);
            }
          });
        },
        { threshold: 0.22 }
      );
      io.observe(stage);
    } else {
      stage.classList.add("is-fanned");
    }
  }

  function initHeroFilm() {
    const video = qs("#hero-film-video");
    if (!video) return;
    video.muted = true;
    const ensurePlay = () => {
      if (video.paused) {
        video.play().catch(() => {});
      }
    };
    ensurePlay();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) ensurePlay();
    });
  }

  function initMiraEarringsShowcase() {
    const frame = qs("#earring-spotlight");
    if (!frame) return;
    const slides = qsa(".earring-spot-slide", frame);
    if (!slides.length) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let idx = 0;
    window.setInterval(() => {
      slides[idx].classList.remove("is-active");
      idx = (idx + 1) % slides.length;
      slides[idx].classList.add("is-active");
    }, 4800);
  }

  const HIDAYA_NARRATIVE_DATA = Object.freeze({
    necklaces: {
      eyebrow: "Hidaya Showroom Edit",
      title: "Signature Gold Necklaces",
      href: "#necklaces",
      items: [
        { img: "assets/images/hidaya-necklace-signature.jpg", name: "Elegance Floral Collar", tag: "Two-Tone Gold Set" },
        { img: "assets/images/hidaya-set-haar.jpg", name: "Classic Drop Haar", tag: "22K Gold Set" },
        { img: "assets/images/hidaya-set-pearl-collar.jpg", name: "Pearl Medallion Collar", tag: "Heritage Gold" },
      ],
    },
    bridal: {
      eyebrow: "Ceremonial Collection",
      title: "Royal Bridal Suites",
      href: "#bridal",
      items: [
        { img: "assets/images/hidaya-bridal-hero-set.jpg", name: "Royal Layered Haar", tag: "Choker & Long Set" },
        { img: "assets/images/hidaya-bridal-layered-1.jpg", name: "Double-Tier Bridal Set", tag: "Showroom Suite" },
        { img: "assets/images/hidaya-bridal-layered-2.jpg", name: "Heirloom Gold Parure", tag: "Complete Bridal" },
      ],
    },
    earrings: {
      eyebrow: "Showroom Gallery",
      title: "Signature Earrings",
      href: "#earrings",
      items: [
        { img: "assets/images/hidaya-set-floral.jpg", name: "Floral Drop Set", tag: "Matched Drops" },
        { img: "assets/images/hidaya-set-ruby-drop.jpg", name: "Petal Drop Earrings", tag: "Gold Drops" },
        { img: "assets/images/hidaya-set-gold-fan.jpg", name: "Classic Gold Earrings", tag: "Showroom Edit" },
      ],
    },
    rings: {
      eyebrow: "Pedestal Video Edit",
      title: "Fine Rings Collection",
      href: "#rings",
      items: [
        { img: "assets/images/hidaya-ring-sapphire.jpg", name: "Geometric Blue Crest", tag: "Statement Ring" },
        { img: "assets/images/hidaya-ring-floral-pink.jpg", name: "Rose-Stone Floral Ring", tag: "Pink Stone Gold" },
      ],
    },
    bracelets: {
      eyebrow: "Wrist & Link Architecture",
      title: "Bracelets & Chains",
      href: "#bangles",
      items: [
        { img: "assets/images/hidaya-bracelet-twotone.jpg", name: "Two-Tone Link Bracelet", tag: "Gold & White Gold" },
        { img: "assets/images/hidaya-tray-bracelets-1.jpg", name: "Fine Link Bracelets", tag: "Showroom Tray" },
        { img: "assets/images/hidaya-tray-bracelets-2.jpg", name: "Classic Gold Chains", tag: "Showroom Tray" },
      ],
    },
    pendants: {
      eyebrow: "Everyday Gold",
      title: "Mangalsutra & Pendants",
      href: "#bangles",
      items: [
        { img: "assets/images/hidaya-tray-mangalsutra.jpg", name: "Traditional Mangalsutra", tag: "Black-Bead Gold" },
        { img: "assets/images/hidaya-tray-pendants-1.jpg", name: "Carved Gold Pendants", tag: "Pendant Tray" },
        { img: "assets/images/hidaya-tray-pendants-2.jpg", name: "Filigree Gold Pendants", tag: "Pendant Tray" },
      ],
    },
  });

  function initNarrativeTagBar() {
    const shell = qs("#hidaya-narrative");
    if (!shell) return;
    const tabs = qsa("[data-narrative-cat]", shell);
    const eyebrow = qs("#narrative-eyebrow", shell);
    const title = qs("#narrative-title", shell);
    const jumpBtn = qs("#narrative-jump-btn", shell);
    const gallery = qs("#narrative-gallery", shell);
    const panel = qs("#narrative-panel", shell);

    function renderCategory(key) {
      const data = HIDAYA_NARRATIVE_DATA[key];
      if (!data || !gallery) return;
      tabs.forEach((t) => {
        const active = t.getAttribute("data-narrative-cat") === key;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      if (panel) panel.style.opacity = "0.4";
      window.setTimeout(() => {
        if (eyebrow) eyebrow.textContent = data.eyebrow;
        if (title) title.textContent = data.title;
        if (jumpBtn) jumpBtn.setAttribute("href", data.href);
        gallery.innerHTML = data.items
          .map(
            (item) => `
              <div class="narrative-item">
                <img src="${item.img}" alt="${item.name}" loading="lazy" decoding="async">
                <strong>${item.name}</strong>
                <span>${item.tag}</span>
              </div>`
          )
          .join("");
        if (panel) panel.style.opacity = "1";
      }, 120);
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        renderCategory(tab.getAttribute("data-narrative-cat"));
      });
    });

    renderCategory("necklaces");
  }

  function initSpentaScrollChoreography() {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = qsa(".section-header, .chapter-card, .bridal-hero-stage, .narrative-shell, .story-grid, .experience-grid, .store-grid, .footer-grid");
    if (!targets.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    targets.forEach((el, idx) => {
      el.classList.add("spenta-reveal");
      el.style.transitionDelay = `${(idx % 3) * 90}ms`;
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" }
    );

    targets.forEach((el) => revealObserver.observe(el));

    // Subtle Spenta-style depth scale & dim on covered sticky sheets as next sheet glides up
    // Live active scroll-spy for the sleek Deep Rose Gold Chapter Index bar
    const indexLinks = qsa(".deep-index-link");
    if (indexLinks.length && "IntersectionObserver" in window) {
      const spyTargets = indexLinks
        .map((a) => ({ link: a, el: qs(a.getAttribute("href")) }))
        .filter((pair) => pair.el);
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const match = spyTargets.find((p) => p.el === entry.target);
            if (!match) return;
            indexLinks.forEach((l) => l.classList.toggle("is-active", l === match.link));
          });
        },
        { threshold: 0.4 }
      );
      spyTargets.forEach((p) => spyObserver.observe(p.el));
    }

    const sheets = [
      { el: qs("#home"), next: qs("#exp-necklaces") },
      { el: qs("#exp-necklaces"), next: qs(".atelier-marquee") },
    ].filter((pair) => pair.el && pair.next && !pair.el.classList.contains("hxg-section"));

    const videoCards = qsa(".spenta-video-card");
    let ticking = false;
    const updateCurtainDepth = () => {
      ticking = false;
      const vh = window.innerHeight || 800;
      sheets.forEach(({ el, next }) => {
        const nextTop = next.getBoundingClientRect().top;
        // 0 when next sheet is still below viewport, 1 when it fully covers the sticky sheet
        const cover = Math.max(0, Math.min(1, 1 - nextTop / vh));
        const scale = 1 - cover * 0.045;
        const bright = 1 - cover * 0.42;
        el.style.transform = `scale(${scale.toFixed(4)})`;
        el.style.filter = `brightness(${bright.toFixed(3)})`;
      });

      videoCards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - vh / 2) / vh));
        card.style.transform = `translate3d(0, ${(progress * -18).toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateCurtainDepth);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", updateCurtainDepth, { passive: true });
    updateCurtainDepth();
  }

  /* --------------------------------------------------------------------------
     7. BOOTSTRAP
     -------------------------------------------------------------------------- */
  function init() {
    initSpentaScrollChoreography();
    document.documentElement.dataset.js = "ready";

    const catalogueApi = initCatalogueAndPDP();
    initNecklaceWindowShowcase(
      () => {
        if (catalogueApi && typeof catalogueApi.applyFilter === "function") {
          catalogueApi.applyFilter("necklace");
        }
        scrollToSection("#necklaces");
        setActiveNav("#necklaces");
        if (window.location.hash !== "#necklaces") {
          window.history.replaceState(null, "", "#necklaces");
        }
      },
      (pdpId, trigger) => {
        if (catalogueApi && typeof catalogueApi.openProductDetail === "function") {
          catalogueApi.openProductDetail(pdpId, trigger);
        }
      }
    );
    initHeader((filterKey, href) => {
      catalogueApi.applyFilter(filterKey, href);
    });
    initEarringCinema((pdpId, trigger) => {
      catalogueApi.openProductDetail(pdpId, trigger);
    });
    initSignatureExperience();
    initSalonConcierge();
    initMotionAndRevealObservers();

    const yearEl = qs("#copyright-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    window.Hidaya = Object.freeze({
      BREAKPOINTS,
      CATEGORY_MOTION_MAP,
      CategoryMotionEngine,
      catalogue: HIDAYA_CATALOGUE,
      qs,
      qsa,
      getCurrentBreakpoint,
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

// ==========================================================================
// ?v=150: Interactive Curated Jewellery Catalogue (all 61 real photos)
// ==========================================================================
(function initHidayaCatalogue() {
  const CATALOGUE_MANIFEST = {
    necklaces: [
      "assets/images/hj-collections/14.webp",
      "assets/images/hj-collections/16.webp",
      "assets/images/hj-collections/12.webp",
      "assets/images/hj-collections/7.webp",
    ],
    earrings: [
      "assets/images/hj-collections/10.webp",
      "assets/images/hj-collections/5.webp",
    ],
    rings: [
      "assets/images/hj-collections/13.webp",
      "assets/images/hj-collections/11.webp",
    ],
    bracelets: [
      "assets/images/hj-collections/15.webp",
      "assets/images/hj-collections/11.webp",
    ],
    bangles: [
      "assets/images/hj-collections/15.webp",
      "assets/images/hj-collections/11.webp",
    ],
    pendants: [
      "assets/images/hj-collections/17.webp",
      "assets/images/hj-collections/Main.webp",
    ],
    bridal: [
      "assets/images/hj-collections/1.webp",
      "assets/images/hj-collections/12.webp",
      "assets/images/hj-collections/6.webp",
    ],
    sets: [
      "assets/images/hj-collections/12.webp",
      "assets/images/hj-collections/1.webp",
      "assets/images/hj-collections/7.webp",
      "assets/images/hj-collections/Main.webp",
    ],
    "nose-pins": [
      "assets/images/hj-collections/10.webp",
      "assets/images/hj-collections/2.webp",
    ],
    gold: [
      "assets/images/hj-collections/7.webp",
      "assets/images/hj-collections/16.webp",
      "assets/images/hj-collections/15.webp",
      "assets/images/hj-collections/13.webp",
    ],
    diamond: [
      "assets/images/hj-collections/Main.webp",
      "assets/images/hj-collections/17.webp",
      "assets/images/hj-collections/10.webp",
    ],
    gifting: [
      "assets/images/hj-collections/5.webp",
      "assets/images/hj-collections/17.webp",
    ],
    custom: [
      "assets/images/hj-collections/2.webp",
      "assets/images/hj-collections/6.webp",
    ],
  };

  const CAT_LABELS = {
    necklaces: "Necklaces",
    earrings: "Earrings",
    rings: "Rings",
    bracelets: "Bracelets",
    bangles: "Bangles",
    pendants: "Pendants",
    bridal: "Bridal Jewellery",
    sets: "Sets",
    "nose-pins": "Nose Pins",
    gold: "Gold Jewellery",
    diamond: "Diamond Jewellery",
    gifting: "Gifting Pieces",
    custom: "Custom Designs",
  };

  const CAT_SUBTITLES = {
    necklaces: "Refined collars and graceful chains shaped to illuminate every neckline.",
    earrings: "From luminous everyday studs to poised ceremonial drops.",
    rings: "Sculpted silhouettes balanced for daily comfort and special occasions.",
    bracelets: "Fluid rose-gold and classic gold links made to move effortlessly with you.",
    bangles: "Timeless circular forms crafted to be worn solo or stacked in harmony.",
    pendants: "Delicate focal pieces that catch soft natural light every day.",
    bridal: "Statement bridal sets celebrating weddings, rituals, and lasting heirlooms.",
    sets: "Thoughtfully coordinated ensembles for festive and formal evenings.",
    "nose-pins": "Subtle luminous accents designed with delicate poise.",
    gold: "Warm, radiant gold jewellery for every day and every celebration.",
    diamond: "Brilliant designs that capture and return light with quiet elegance.",
    gifting: "Meaningful keepsakes prepared for the people you cherish most.",
    custom: "Share your vision with our specialists for bespoke jewellery creations.",
  };

  const OCCASION_MAP = {
    necklaces: "Festive & Classic",
    earrings: "Daily & Occasion",
    rings: "Everyday Elegance",
    bracelets: "Daily & Festive",
    bangles: "Everyday & Traditional",
    pendants: "Daily Wear",
    bridal: "Bridal & Wedding",
    sets: "Ceremonial & Festive",
    "nose-pins": "Daily Wear",
    gold: "Classic Gold",
    diamond: "Luminous Finish",
    gifting: "Thoughtful Keepsake",
    custom: "Bespoke Enquiry",
  };

  const setup = () => {
    const modal = document.getElementById("hx-cat-modal");
    const aboutPage = document.getElementById("hx-about-page");
    const aboutClose = document.getElementById("hx-about-close");
    const modalBack = document.getElementById("hx-cat-modal-backdrop");
    const modalClose = document.getElementById("hx-cat-modal-close");
    const heading = document.getElementById("hx-cat-heading");
    const subtitle = document.getElementById("hx-cat-subtitle");
    const grid = document.getElementById("hx-cat-grid");
    const tabsWrap = document.getElementById("hx-cat-tabs");
    const lb = document.getElementById("hx-cat-lightbox");
    const lbImg = document.getElementById("hx-cat-lb-img");
    const lbClose = document.getElementById("hx-cat-lb-close");
    const lbBack = document.getElementById("hx-cat-lb-backdrop");
    const lbPrev = document.getElementById("hx-cat-lb-prev");
    const lbNext = document.getElementById("hx-cat-lb-next");
    if (!modal || !grid || !tabsWrap || !lb || !lbImg) return;

    let activeList = [];
    let activeIdx = 0;

    const showLb = (idx) => {
      if (!activeList.length) return;
      activeIdx = (idx + activeList.length) % activeList.length;
      lbImg.src = activeList[activeIdx];
      lb.hidden = false;
      document.body.style.overflow = "hidden";
    };

    const closeLb = () => {
      lb.hidden = true;
      if (modal.hidden && (!aboutPage || aboutPage.hidden)) document.body.style.overflow = "";
    };

    const closeAbout = () => {
      if (!aboutPage) return;
      aboutPage.hidden = true;
      if (modal.hidden) document.body.style.overflow = "";
      if (window.location.hash === "#about") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };

    const closeModal = () => {
      lb.hidden = true;
      modal.hidden = true;
      if (!aboutPage || aboutPage.hidden) document.body.style.overflow = "";
      if (window.location.hash.startsWith("#collection/")) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };

    const renderCategory = (slug) => {
      const list = CATALOGUE_MANIFEST[slug];
      if (!list) return;
      activeList = list;
      const label = CAT_LABELS[slug] || slug;
      if (heading) heading.textContent = label;
      if (subtitle) subtitle.textContent = CAT_SUBTITLES[slug] || "Curated creations shaped in warm gold and muted rose gold.";

      tabsWrap.querySelectorAll("[data-cat-tab]").forEach((btn) => {
        const on = btn.getAttribute("data-cat-tab") === slug;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
      });

      grid.innerHTML = "";
      list.forEach((src, i) => {
        const card = document.createElement("article");
        card.className = "hx-col-card hx-col-card--pure";
        card.innerHTML = `
          <button type="button" class="hx-col-card__media" aria-label="View ${label} design ${i + 1}">
            <img src="${src}" alt="Hidaya Jewellers ${label} design ${i + 1}" loading="lazy" decoding="async">
          </button>
        `;
        card.querySelector(".hx-col-card__media").addEventListener("click", () => showLb(i));
        grid.appendChild(card);
      });
    };

    window.hxOpenCatalogueCategory = (slug) => {
      if (!CATALOGUE_MANIFEST[slug]) return;
      if (aboutPage) aboutPage.hidden = true;
      const mega = document.getElementById("hx-mega-menu");
      if (mega) mega.hidden = true;
      const heroModal = document.getElementById("hx-gallery-modal");
      if (heroModal) heroModal.hidden = true;
      renderCategory(slug);
      modal.hidden = false;
      modal.scrollTop = 0;
      document.body.style.overflow = "hidden";
      if (window.location.hash !== `#collection/${slug}`) {
        history.pushState({ hxView: slug }, "", `#collection/${slug}`);
      }
    };

    window.hxOpenAboutPage = () => {
      if (!aboutPage) return;
      lb.hidden = true;
      modal.hidden = true;
      aboutPage.hidden = false;
      aboutPage.scrollTop = 0;
      document.body.style.overflow = "hidden";
      if (window.location.hash !== "#about") {
        history.pushState({ hxView: "about" }, "", "#about");
      }
    };

    if (aboutClose) aboutClose.addEventListener("click", closeAbout);

    // About Us Mute / Unmute toggle (continuous loop stays uninterrupted, ?v=216)
    const aboutSoundBtn = document.getElementById("hx-about-sound");
    const aboutVideo = document.getElementById("hx-about-video");
    if (aboutSoundBtn && aboutVideo) {
      aboutSoundBtn.addEventListener("click", () => {
        const nextMuted = !aboutVideo.muted;
        aboutVideo.muted = nextMuted;
        if (!nextMuted && aboutVideo.paused) aboutVideo.play().catch(() => {});
        aboutSoundBtn.setAttribute("aria-pressed", nextMuted ? "false" : "true");
        aboutSoundBtn.setAttribute("aria-label", nextMuted ? "Unmute video" : "Mute video");
        const icoOff = aboutSoundBtn.querySelector(".hx-snd-off");
        const icoOn = aboutSoundBtn.querySelector(".hx-snd-on");
        if (icoOff) icoOff.hidden = !nextMuted;
        if (icoOn) icoOn.hidden = nextMuted;
      });
    }

    document.querySelectorAll("[data-hx-about-home]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAbout();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    document.querySelectorAll("[data-hx-about-store]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAbout();
        const store = document.getElementById("hx-store-modal");
        if (store) store.hidden = false;
      });
    });
    document.querySelectorAll("[data-hx-open-about]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        window.hxOpenAboutPage();
      });
    });
    document.querySelectorAll("[data-hx-about-explore]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.hxOpenCatalogueCategory(btn.getAttribute("data-hx-about-explore") || "bracelets");
      });
    });
    document.querySelectorAll("[data-hx-col-appt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeModal();
        closeAbout();
        const appt = document.getElementById("hx-appt-modal");
        if (appt) appt.hidden = false;
      });
    });
    document.querySelectorAll("[data-hx-footer-cat]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const slug = btn.getAttribute("data-hx-footer-cat");
        if (slug === "necklaces" && typeof window.hxOpenNecklaceExhibition === "function") {
          window.hxOpenNecklaceExhibition();
        } else if (slug) {
          window.hxOpenCatalogueCategory(slug);
        }
      });
    });

    // Support direct URL hash navigation & browser back/forward buttons
    const syncFromHash = () => {
      const h = window.location.hash || "";
      if (h === "#about") {
        window.hxOpenAboutPage();
      } else if (h.startsWith("#collection/")) {
        const slug = h.replace("#collection/", "").trim();
        if (CATALOGUE_MANIFEST[slug]) window.hxOpenCatalogueCategory(slug);
      } else {
        if (!modal.hidden) modal.hidden = true;
        if (aboutPage && !aboutPage.hidden) aboutPage.hidden = true;
        if (lb.hidden) document.body.style.overflow = "";
      }
    };
    window.addEventListener("popstate", syncFromHash);
    if (window.location.hash === "#about" || window.location.hash.startsWith("#collection/")) {
      syncFromHash();
    }

    tabsWrap.querySelectorAll("[data-cat-tab]").forEach((btn) => {
      btn.addEventListener("click", () => renderCategory(btn.getAttribute("data-cat-tab")));
    });

    // Route EVERY matching category link in the slide-out menu bar & footer
    // directly into that category's real photo overlay!
    const routeCategoryClick = (el, slug) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.hxOpenCatalogueCategory(slug);
      }, true);
    };

    document.querySelectorAll('[data-hx-info="pendants"]').forEach((el) => routeCategoryClick(el, "pendants"));
    document.querySelectorAll('[data-hx-info="nosepins"]').forEach((el) => routeCategoryClick(el, "nose-pins"));
    document.querySelectorAll('[data-hx-info="sets"]').forEach((el) => routeCategoryClick(el, "sets"));

    document.querySelectorAll("#hx-vmenu-list .hx-vmenu__sublink").forEach((el) => {
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt.includes("bridal")) routeCategoryClick(el, "bridal");
      else if (txt.includes("bangle") || txt === "kada") routeCategoryClick(el, "bangles");
      else if (txt.includes("bracelet")) routeCategoryClick(el, "bracelets");
      else if (txt.includes("set")) routeCategoryClick(el, "sets");
      else if (txt.includes("pendant")) routeCategoryClick(el, "pendants");
      else if (txt.includes("nose")) routeCategoryClick(el, "nose-pins");
      else if (txt.includes("earring") || txt.includes("jhumka") || txt.includes("chandbali")) routeCategoryClick(el, "earrings");
      else if (txt.includes("necklace") || txt.includes("choker")) routeCategoryClick(el, "necklaces");
      else {
        const parentItem = el.closest(".hx-vmenu__item");
        const pTitle = parentItem ? ((parentItem.querySelector(".hx-vmenu__btn span") || {}).textContent || "").trim().toLowerCase() : "";
        if (pTitle === "necklaces") routeCategoryClick(el, "necklaces");
        else if (pTitle === "earrings") routeCategoryClick(el, "earrings");
        else if (pTitle === "bangles") routeCategoryClick(el, "bangles");
        else if (pTitle === "bracelets") routeCategoryClick(el, "bracelets");
        else if (pTitle === "pendants") routeCategoryClick(el, "pendants");
        else if (pTitle === "sets") routeCategoryClick(el, "sets");
        else if (pTitle === "nose pins") routeCategoryClick(el, "nose-pins");
        else if (pTitle === "bridal collection") routeCategoryClick(el, "bridal");
      }
    });

    // Also route footer category links cleanly to the overlay
    document.querySelectorAll("#site-footer .footer-links a, #site-footer .footer-links button").forEach((el) => {
      const txt = (el.textContent || "").trim().toLowerCase();
      const map = {
        necklaces: "necklaces",
        earrings: "earrings",
        bracelets: "bracelets",
        bangles: "bangles",
        pendants: "pendants",
        sets: "sets",
        "bridal collection": "bridal",
        "nose pins": "nose-pins",
      };
      if (map[txt]) routeCategoryClick(el, map[txt]);
    });

    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modalBack) modalBack.addEventListener("click", closeModal);
    if (lbClose) lbClose.addEventListener("click", closeLb);
    if (lbBack) lbBack.addEventListener("click", closeLb);
    if (lbPrev) lbPrev.addEventListener("click", () => showLb(activeIdx - 1));
    if (lbNext) lbNext.addEventListener("click", () => showLb(activeIdx + 1));

    window.addEventListener("keydown", (e) => {
      if (!lb.hidden) {
        if (e.key === "Escape") closeLb();
        if (e.key === "ArrowLeft") showLb(activeIdx - 1);
        if (e.key === "ArrowRight") showLb(activeIdx + 1);
      } else if (!modal.hidden && e.key === "Escape") {
        closeModal();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();

// ==========================================================================
// ?v=242: Live Gold Rate Bar (reads admin-managed /api/gold-rates, no-store)
// Auto-refreshes every 30s while tab is visible + on focus/visibilitychange
// ==========================================================================
(function initGoldRateBar() {
  const POLL_INTERVAL_MS = 30000;
  let pollTimer = 0;

  const formatINR = (num) => {
    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) return "\u2014";
    return `\u20B9${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/g`;
  };

  const loadRate = () => {
    const bar = document.getElementById("hx-gold-rate-bar");
    const el24 = document.getElementById("hx-rate-24k");
    const el22 = document.getElementById("hx-rate-22k");
    const el18 = document.getElementById("hx-rate-18k");
    if (!bar || !el24 || !el22 || !el18) return;

    const setUnavailable = () => {
      bar.classList.add("is-unavailable");
      el24.textContent = "\u2014";
      el22.textContent = "\u2014";
      el18.textContent = "\u2014";
    };

    const apiBase = (window.HIDAYA_API_BASE || "").replace(/\/+$/, "");
    fetch(`${apiBase}/api/gold-rates`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data || !data.rates || data.status === "unavailable") {
          setUnavailable();
          return;
        }
        const r24 = data.rates.gold24k;
        const r22 = data.rates.gold22k;
        const r18 = data.rates.gold18k;
        if (!Number.isFinite(Number(r24)) || !Number.isFinite(Number(r22)) || !Number.isFinite(Number(r18))) {
          setUnavailable();
          return;
        }
        bar.classList.remove("is-unavailable");
        el24.textContent = formatINR(r24);
        el22.textContent = formatINR(r22);
        el18.textContent = formatINR(r18);
      })
      .catch(setUnavailable);
  };

  const startPolling = () => {
    loadRate();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadRate();
      }
    }, POLL_INTERVAL_MS);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") loadRate();
    });
    window.addEventListener("focus", loadRate);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startPolling);
  } else {
    startPolling();
  }
})();

// ==========================================================================
// ?v=171: Horizontal Mega-Dropdown Navigation Controller
// Hover on desktop, click toggle on touch/desktop, Escape/outside-click close
// ==========================================================================
(function initTopNavDropdowns() {
  const setup = () => {
    const nav = document.getElementById("hx-topnav");
    if (!nav) return;
    const items = Array.from(nav.querySelectorAll("[data-hx-dd]"));
    let closeTimer = 0;

    const closeAll = (except) => {
      items.forEach((it) => {
        if (it === except) return;
        it.classList.remove("is-open");
        const trig = it.querySelector(".hx-topnav__trigger");
        if (trig) trig.setAttribute("aria-expanded", "false");
      });
    };

    const openItem = (it) => {
      clearTimeout(closeTimer);
      closeAll(it);
      it.classList.add("is-open");
      const trig = it.querySelector(".hx-topnav__trigger");
      if (trig) trig.setAttribute("aria-expanded", "true");
    };

    const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    items.forEach((it) => {
      const trig = it.querySelector(".hx-topnav__trigger");
      if (trig) {
        trig.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (it.classList.contains("is-open")) {
            closeAll();
          } else {
            openItem(it);
          }
        });
      }

      it.addEventListener("mouseenter", () => {
        if (canHover()) openItem(it);
      });
      it.addEventListener("mouseleave", () => {
        if (canHover()) {
          closeTimer = setTimeout(() => closeAll(), 160);
        }
      });
    });

    // Wire actions inside mega dropdown panels
    nav.querySelectorAll("[data-hx-open-necklaces]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAll();
        if (typeof window.hxOpenNecklaceExhibition === "function") {
          window.hxOpenNecklaceExhibition();
        } else if (typeof window.hxOpenCatalogueCategory === "function") {
          window.hxOpenCatalogueCategory("necklaces");
        }
      });
    });

    nav.querySelectorAll("[data-hx-open-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-hx-open-cat");
        closeAll();
        if (slug && typeof window.hxOpenCatalogueCategory === "function") {
          window.hxOpenCatalogueCategory(slug);
        }
      });
    });

    nav.querySelectorAll("[data-hx-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-hx-nav");
        closeAll();
        const el =
          document.getElementById(`row-${target}`) ||
          document.getElementById(`exp-${target}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    nav.querySelectorAll("[data-hx-open-appt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAll();
        const appt = document.getElementById("hx-appt-modal");
        if (appt) appt.hidden = false;
      });
    });

    nav.querySelectorAll("[data-hx-open-store]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAll();
        const store = document.getElementById("hx-store-modal");
        if (store) store.hidden = false;
      });
    });

    // Top wine strip "Visit Our Showroom" + nav "Gold Rate" pulse focus (?v=192)
    document.querySelectorAll("[data-hx-open-store]").forEach((btn) => {
      if (nav.contains(btn)) return;
      btn.addEventListener("click", () => {
        closeAll();
        const store = document.getElementById("hx-store-modal");
        if (store) store.hidden = false;
      });
    });
    nav.querySelectorAll("[data-hx-focus-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeAll();
        const bar = document.getElementById("hx-gold-rate-bar");
        if (bar) {
          bar.scrollIntoView({ behavior: "smooth", block: "start" });
          bar.classList.remove("hx-rate-pulse");
          void bar.offsetWidth;
          bar.classList.add("hx-rate-pulse");
        }
      });
    });

    nav.querySelectorAll("[data-hx-info]").forEach((btn) => {
      btn.addEventListener("click", () => closeAll());
    });

    document.addEventListener("click", (e) => {
      if (!nav.contains(e.target)) closeAll();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
