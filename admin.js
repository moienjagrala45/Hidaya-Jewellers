/* ==========================================================================
   HIDAYA JEWELLERS — MOBILE-FIRST ADMIN CLIENT (admin.js, ?v=2)
   Gold Rates Management + New Arrivals Blog Management
   Zero hardcoded credentials. Uses HttpOnly session cookie + X-CSRF-Token.
   ========================================================================== */
(function () {
  "use strict";

  let csrfToken = "";
  let savingRates = false;
  let loggingIn = false;
  let changingPw = false;
  let savingPost = false;
  let blogLoaded = false;

  let currentCoverId = "";
  let currentCoverUrl = "";
  let currentGallery = []; // [{id, url}]
  let cachedPosts = [];
  let cachedMarketRates = null;

  const EXISTING_PHOTOS = [
    { label: "Gold Set", path: "/assets/images/hj-collections/7.webp" },
    { label: "Diamond", path: "/assets/images/hj-collections/Main.webp" },
    { label: "Necklaces", path: "/assets/images/hj-collections/1.webp" },
    { label: "Bridal", path: "/assets/images/hj-collections/12.webp" },
    { label: "Rings", path: "/assets/images/hj-collections/11.webp" },
    { label: "Earrings", path: "/assets/images/hj-collections/10.webp" },
    { label: "Bangles", path: "/assets/images/collection-bangles.jpg" },
    { label: "Bracelets", path: "/assets/images/catalogue/bracelets/br_64_rosegold_stand.jpg" },
    { label: "Pendant", path: "/assets/images/hj-collections/17.webp" },
    { label: "Complete Set", path: "/assets/images/hj-collections/5.webp" },
  ];

  const $ = (id) => document.getElementById(id);

  function showView(viewId) {
    ["ha-view-loading", "ha-view-login", "ha-view-dashboard"].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = id !== viewId;
    });
    const shell = document.querySelector(".ha-shell");
    if (shell) shell.classList.toggle("is-authed", viewId === "ha-view-dashboard");
  }

  const bannerTimers = {};

  function showBanner(elId, message, type) {
    const el = $(elId);
    if (!el) return;
    if (bannerTimers[elId]) {
      clearTimeout(bannerTimers[elId]);
      delete bannerTimers[elId];
    }
    el.classList.remove("is-fading");
    if (!message) {
      el.hidden = true;
      el.innerHTML = "";
      el.className = "ha-banner";
      return;
    }
    el.innerHTML = "";
    const msgSpan = document.createElement("span");
    msgSpan.textContent = message;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ha-banner__close";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.textContent = "\u00D7";
    closeBtn.addEventListener("click", () => showBanner(elId, ""));
    el.appendChild(msgSpan);
    el.appendChild(closeBtn);
    el.className = `ha-banner ha-banner--${type}`;
    el.hidden = false;

    // Auto-dismiss success & warning/info toast notifications after 4.5s
    if (type === "success" || type === "warn") {
      bannerTimers[elId] = setTimeout(() => {
        el.classList.add("is-fading");
        bannerTimers[elId] = setTimeout(() => {
          showBanner(elId, "");
        }, 280);
      }, 4500);
    }
  }

  function formatINR(num) {
    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) return "\u2014";
    return `\u20B9${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}/g`;
  }

  function formatTimestamp(iso) {
    if (!iso) return "";
    try {
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) return iso;
      return dt.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return iso;
    }
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function cleanNumericInput(raw) {
    return String(raw || "").replace(/[^0-9.]/g, "");
  }

  function parsePositiveNumber(raw) {
    const cleaned = String(raw || "").replace(/,/g, "").replace(/\u20B9/g, "").trim();
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n < 1 || n > 500000) return null;
    return Math.round(n * 100) / 100;
  }

  function setButtonLoading(btn, loading, busyText, idleText) {
    if (!btn) return;
    btn.disabled = loading;
    const label = btn.querySelector(".ha-btn__text");
    if (label) label.textContent = loading ? busyText : idleText;
  }

  function renderSafeInline(container, text) {
    // Supports **bold** without innerHTML XSS risk
    const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
    parts.forEach((part) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        const strong = document.createElement("strong");
        strong.textContent = part.slice(2, -2);
        container.appendChild(strong);
      } else {
        container.appendChild(document.createTextNode(part));
      }
    });
  }

  function renderArticleBody(container, rawText) {
    container.innerHTML = "";
    const lines = String(rawText || "").split(/\r?\n/);
    let listEl = null;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        listEl = null;
        return;
      }
      if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
        listEl = null;
        const h = document.createElement("h3");
        h.textContent = trimmed.replace(/^#+\s+/, "");
        container.appendChild(h);
        return;
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        if (!listEl) {
          listEl = document.createElement("ul");
          container.appendChild(listEl);
        }
        const li = document.createElement("li");
        renderSafeInline(li, trimmed.slice(2));
        listEl.appendChild(li);
        return;
      }
      listEl = null;
      const p = document.createElement("p");
      renderSafeInline(p, trimmed);
      container.appendChild(p);
    });
  }

  function populateRates(data) {
    const rates = data && data.rates;
    const meta = $("ha-rate-meta");
    const homeMeta = $("ha-home-rate-meta");
    if (rates) {
      $("ha-rate-24k").value = rates.gold24k != null ? String(rates.gold24k) : "";
      $("ha-rate-22k").value = rates.gold22k != null ? String(rates.gold22k) : "";
      $("ha-rate-18k").value = rates.gold18k != null ? String(rates.gold18k) : "";
      $("ha-live-24k").textContent = formatINR(rates.gold24k);
      $("ha-live-22k").textContent = formatINR(rates.gold22k);
      $("ha-live-18k").textContent = formatINR(rates.gold18k);
      if ($("ha-home-24k")) $("ha-home-24k").textContent = formatINR(rates.gold24k);
      if ($("ha-home-22k")) $("ha-home-22k").textContent = formatINR(rates.gold22k);
      if ($("ha-home-18k")) $("ha-home-18k").textContent = formatINR(rates.gold18k);
    }
    const text = (data && data.source === "manual" && data.updated_at)
      ? `Last updated on ${formatTimestamp(data.updated_at)}`
      : (data && data.source === "market_api")
        ? "Showing reference market rates until you save your showroom rates."
        : "Enter your 24K, 22K, and 18K prices and tap Save.";
    if (meta) meta.textContent = text;
    if (homeMeta) homeMeta.textContent = text;

    // Always keep Market Reference Rate card visible (never auto-overwrites saved rates)
    const mktCard = $("ha-market-card");
    const mktBtn = $("ha-use-market-btn");
    if (mktCard) {
      mktCard.hidden = false;
      if (data && data.market_rates) {
        cachedMarketRates = data.market_rates;
        $("ha-mkt-24k").textContent = formatINR(data.market_rates.gold24k);
        $("ha-mkt-22k").textContent = formatINR(data.market_rates.gold22k);
        $("ha-mkt-18k").textContent = formatINR(data.market_rates.gold18k);
        if ($("ha-market-city")) $("ha-market-city").textContent = `(${data.market_city || "Greater Mumbai"})`;
        if ($("ha-market-date")) {
          $("ha-market-date").textContent = data.market_date
            ? `Market date: ${data.market_date} — reference only`
            : "Reference only — your saved rates stay primary";
        }
        if (mktBtn) mktBtn.disabled = false;
      } else {
        cachedMarketRates = null;
        $("ha-mkt-24k").textContent = "\u2014";
        $("ha-mkt-22k").textContent = "\u2014";
        $("ha-mkt-18k").textContent = "\u2014";
        if ($("ha-market-date")) {
          $("ha-market-date").textContent = "Live market rate unavailable right now — enter your showroom rates below.";
        }
        if (mktBtn) mktBtn.disabled = true;
      }
    }
  }

  async function apiFetch(url, options) {
    const opts = Object.assign(
      {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      },
      options || {}
    );
    if (opts.body && !opts.headers["Content-Type"]) {
      opts.headers["Content-Type"] = "application/json";
    }
    if (csrfToken && opts.method && opts.method !== "GET") {
      opts.headers["X-CSRF-Token"] = csrfToken;
    }
    const resp = await fetch(url, opts);
    let data = {};
    try {
      data = await resp.json();
    } catch {
      data = {};
    }
    return { ok: resp.ok, status: resp.status, data };
  }

  function handleUnauthorized() {
    csrfToken = "";
    showView("ha-view-login");
    showBanner("ha-login-alert", "Your session expired. Please sign in again.", "error");
  }

  async function loadDashboardRates() {
    const res = await apiFetch("/api/admin/gold-rates", { method: "GET" });
    if (res.status === 401) return handleUnauthorized();
    if (!res.ok) {
      showBanner("ha-rates-alert", res.data.error || "Could not load current rates.", "error");
      return;
    }
    const warnEl = $("ha-storage-warn");
    if (warnEl) warnEl.hidden = !res.data.persistent_warning;
    populateRates(res.data);
  }

  // ---------- Blog Image Upload Helpers ----------
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Only JPG, PNG, and WebP images are supported.");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Each image must be 5 MB or smaller.");
    }
    const dataUrl = await fileToDataUrl(file);
    const res = await apiFetch("/api/admin/blog-images", {
      method: "POST",
      body: JSON.stringify({ data: dataUrl }),
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new Error("Session expired.");
    }
    if (!res.ok || !res.data.image) {
      throw new Error(res.data.error || "Image upload failed.");
    }
    return res.data.image;
  }

  function renderCoverPreview() {
    const box = $("ha-cover-preview");
    if (!box) return;
    box.innerHTML = "";
    if (!currentCoverUrl) {
      box.hidden = true;
      return;
    }
    const img = document.createElement("img");
    img.src = currentCoverUrl;
    img.alt = "Cover preview";
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "ha-img-remove";
    rm.setAttribute("aria-label", "Remove cover image");
    rm.textContent = "\u00D7";
    rm.addEventListener("click", () => {
      currentCoverId = "";
      currentCoverUrl = "";
      renderCoverPreview();
    });
    box.appendChild(img);
    box.appendChild(rm);
    box.hidden = false;
  }

  function renderGalleryPreview() {
    const grid = $("ha-gallery-preview");
    if (!grid) return;
    grid.innerHTML = "";
    if (!currentGallery.length) {
      grid.hidden = true;
      return;
    }
    currentGallery.forEach((item, idx) => {
      const wrap = document.createElement("div");
      wrap.className = "ha-gallery-item";
      const img = document.createElement("img");
      img.src = item.url;
      img.alt = `Gallery image ${idx + 1}`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "ha-img-remove";
      rm.setAttribute("aria-label", "Remove image");
      rm.textContent = "\u00D7";
      rm.addEventListener("click", () => {
        currentGallery.splice(idx, 1);
        renderGalleryPreview();
      });
      wrap.appendChild(img);
      wrap.appendChild(rm);
      grid.appendChild(wrap);
    });
    grid.hidden = false;
  }

  // ---------- Blog Management ----------
  function openBlogEditor(post) {
    showBanner("ha-blog-form-alert", "");
    $("ha-live-blog-preview").hidden = true;
    $("ha-preview-toggle").textContent = "Preview";

    if (post) {
      $("ha-blog-editor-title").textContent = "Edit Blog Post";
      $("ha-post-id").value = post.id;
      $("ha-post-title").value = post.title || "";
      $("ha-post-desc").value = post.short_description || "";
      $("ha-post-product").value = post.product_name || "";
      $("ha-post-date").value = post.published_date || todayISO();
      $("ha-post-content").value = post.content || "";
      currentCoverId = post.cover_image_id || "";
      currentCoverUrl = post.cover_image_url || "";
      currentGallery = (post.gallery_image_ids || []).map((id, i) => ({
        id,
        url: (post.gallery_image_urls && post.gallery_image_urls[i]) || `/api/blog-images/${id}`,
      }));
    } else {
      $("ha-blog-editor-title").textContent = "Create New Blog Post";
      $("ha-blog-form").reset();
      $("ha-post-id").value = "";
      $("ha-post-date").value = todayISO();
      currentCoverId = "";
      currentCoverUrl = "";
      currentGallery = [];
    }
    renderCoverPreview();
    renderGalleryPreview();
    if ($("ha-blog-editor-card")) {
      $("ha-blog-editor-card").hidden = false;
      if (post) $("ha-blog-editor-card").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderPostList() {
    const list = $("ha-blog-list");
    if (!list) return;
    list.innerHTML = "";
    if (!cachedPosts.length) {
      const p = document.createElement("p");
      p.className = "ha-muted";
      p.textContent = "No stories yet. Tap '+ New Story' to publish your first arrival.";
      list.appendChild(p);
      return;
    }

    cachedPosts.forEach((post) => {
      const item = document.createElement("div");
      item.className = "ha-post-item";

      if (post.cover_image_url) {
        const img = document.createElement("img");
        img.className = "ha-post-thumb";
        img.src = post.cover_image_url;
        img.alt = post.title;
        item.appendChild(img);
      } else {
        const empty = document.createElement("div");
        empty.className = "ha-post-thumb ha-post-thumb--empty";
        empty.textContent = "No Cover";
        item.appendChild(empty);
      }

      const body = document.createElement("div");
      body.className = "ha-post-body";

      const h = document.createElement("h3");
      h.className = "ha-post-title";
      h.textContent = post.title;
      body.appendChild(h);

      const meta = document.createElement("div");
      meta.className = "ha-post-meta";
      const badge = document.createElement("span");
      badge.className = `ha-badge ha-badge--${post.status === "published" ? "published" : "draft"}`;
      badge.textContent = post.status === "published" ? "Published" : "Draft";
      const dt = document.createElement("span");
      dt.textContent = post.published_date || "";
      meta.appendChild(badge);
      meta.appendChild(dt);
      body.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "ha-post-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "ha-mini-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openBlogEditor(post));

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "ha-mini-btn";
      const nextStatus = post.status === "published" ? "draft" : "published";
      toggleBtn.textContent = post.status === "published" ? "Unpublish" : "Publish";
      toggleBtn.addEventListener("click", async () => {
        showBanner("ha-blog-list-alert", "");
        const res = await apiFetch(`/api/admin/blog-posts/${post.id}/status`, {
          method: "POST",
          body: JSON.stringify({ status: nextStatus }),
        });
        if (res.status === 401) return handleUnauthorized();
        if (!res.ok) {
          showBanner("ha-blog-list-alert", res.data.error || "Could not update status.", "error");
          return;
        }
        await loadAdminPosts();
        showBanner(
          "ha-blog-list-alert",
          nextStatus === "published" ? "Post published and live on the website." : "Post moved back to Draft.",
          "success"
        );
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "ha-mini-btn ha-mini-btn--danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
        showBanner("ha-blog-list-alert", "");
        const res = await apiFetch(`/api/admin/blog-posts/${post.id}`, { method: "DELETE" });
        if (res.status === 401) return handleUnauthorized();
        if (!res.ok) {
          showBanner("ha-blog-list-alert", res.data.error || "Could not delete post.", "error");
          return;
        }
        await loadAdminPosts();
        showBanner("ha-blog-list-alert", "Post deleted.", "success");
      });

      actions.appendChild(editBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);
      body.appendChild(actions);
      item.appendChild(body);
      list.appendChild(item);
    });
  }

  function updateHomeCounts() {
    const pubCount = cachedPosts.filter((p) => p.status === "published").length;
    const draftCount = cachedPosts.filter((p) => p.status !== "published").length;
    if ($("ha-stat-published")) $("ha-stat-published").textContent = String(pubCount);
    if ($("ha-stat-drafts")) $("ha-stat-drafts").textContent = String(draftCount);
  }

  async function loadAdminPosts() {
    const res = await apiFetch("/api/admin/blog-posts", { method: "GET" });
    if (res.status === 401) return handleUnauthorized();
    if (!res.ok) {
      showBanner("ha-blog-list-alert", res.data.error || "Could not load blog posts.", "error");
      return;
    }
    blogLoaded = true;
    cachedPosts = res.data.posts || [];
    updateHomeCounts();
    renderPostList();
  }

  async function submitBlogPost(targetStatus) {
    if (savingPost) return;
    showBanner("ha-blog-form-alert", "");

    const id = ($("ha-post-id").value || "").trim();
    const payload = {
      title: ($("ha-post-title").value || "").trim(),
      short_description: ($("ha-post-desc").value || "").trim(),
      product_name: ($("ha-post-product").value || "").trim(),
      published_date: ($("ha-post-date").value || "").trim() || todayISO(),
      cover_image_id: currentCoverId,
      gallery_image_ids: currentGallery.map((g) => g.id),
      content: ($("ha-post-content").value || "").trim(),
      status: targetStatus,
    };

    if (!payload.title || !payload.short_description || !payload.content) {
      showBanner("ha-blog-form-alert", "Please fill in Title, Short Description, and Blog Content.", "error");
      return;
    }

    savingPost = true;
    const draftBtn = $("ha-save-draft-btn");
    const pubBtn = $("ha-publish-btn");
    setButtonLoading(draftBtn, targetStatus === "draft", "Saving\u2026", "Save as Draft");
    setButtonLoading(pubBtn, targetStatus === "published", "Publishing\u2026", "Publish Post");
    draftBtn.disabled = true;
    pubBtn.disabled = true;

    try {
      const url = id ? `/api/admin/blog-posts/${id}` : "/api/admin/blog-posts";
      const method = id ? "PUT" : "POST";
      const res = await apiFetch(url, { method, body: JSON.stringify(payload) });
      if (res.status === 401) return handleUnauthorized();
      if (!res.ok) {
        showBanner("ha-blog-form-alert", res.data.error || "Could not save blog post.", "error");
        return;
      }
      openBlogEditor(null);
      await loadAdminPosts();
      showBanner(
        "ha-blog-form-alert",
        targetStatus === "published" ? "Story published and live on the website!" : "Draft saved privately.",
        "success"
      );
    } catch {
      showBanner("ha-blog-form-alert", "Network error while saving post.", "error");
    } finally {
      savingPost = false;
      setButtonLoading(draftBtn, false, "Saving\u2026", "Save as Draft");
      setButtonLoading(pubBtn, false, "Publishing\u2026", "Publish Post");
      draftBtn.disabled = false;
      pubBtn.disabled = false;
    }
  }

  async function checkSession() {
    try {
      const res = await apiFetch("/api/admin/session", { method: "GET" });
      if (res.ok && res.data.authenticated) {
        csrfToken = res.data.csrf_token || "";
        $("ha-session-user").textContent = res.data.username || "Owner";
        const warnEl = $("ha-storage-warn");
        if (warnEl) warnEl.hidden = !res.data.persistent_warning;
        showView("ha-view-dashboard");
        await Promise.all([loadDashboardRates(), loadAdminPosts()]);
      } else {
        csrfToken = "";
        showView("ha-view-login");
        if (res.data && res.data.configured === false) {
          showBanner(
            "ha-login-alert",
            "Admin credentials are not configured yet on this server. Set ADMIN_USERNAME and ADMIN_PASSWORD environment variables in your .env file (local) or Render Environment tab.",
            "error"
          );
        }
      }
    } catch {
      showView("ha-view-login");
      showBanner("ha-login-alert", "Unable to reach the server. Please check your connection.", "error");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Point public website preview links to the Render Static Site when running on Render backend
    if (location.hostname === "hidaya-jewellers.onrender.com") {
      const publicOrigin = "https://hidaya-jewellers-1.onrender.com";
      document.querySelectorAll('a[href="/"]').forEach((a) => { a.href = `${publicOrigin}/`; });
      document.querySelectorAll('a[href="/#new-arrivals"]').forEach((a) => { a.href = `${publicOrigin}/#new-arrivals`; });
    }

    // Friendly today label
    if ($("ha-today-label")) {
      const hr = new Date().getHours();
      const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
      if ($("ha-time-greeting")) $("ha-time-greeting").textContent = greet;
      $("ha-today-label").textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
      });
    }

    // One-tap "Use Market Rates" helper (still requires tapping Save)
    const useMktBtn = $("ha-use-market-btn");
    if (useMktBtn) {
      useMktBtn.addEventListener("click", () => {
        if (!cachedMarketRates) return;
        $("ha-rate-24k").value = String(cachedMarketRates.gold24k);
        $("ha-rate-22k").value = String(cachedMarketRates.gold22k);
        $("ha-rate-18k").value = String(cachedMarketRates.gold18k);
        showBanner("ha-rates-alert", "Market rates copied into the fields. Adjust if needed, then tap Save & Update Website.", "warn");
      });
    }

    // Existing Website Photo Picker (always visible at top of New Arrivals!)
    const existGrid = $("ha-existing-grid");
    if (existGrid) {
      EXISTING_PHOTOS.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ha-existing-item";
        btn.innerHTML = `<img src="${p.path}" alt="${p.label}" loading="lazy"><span>${p.label}</span>`;
        btn.addEventListener("click", () => {
          if (!currentCoverId) {
            currentCoverId = p.path;
            currentCoverUrl = p.path;
            renderCoverPreview();
            showBanner("ha-blog-form-alert", `Selected "${p.label}" as Main Photo.`, "success");
          } else if (!currentGallery.some((g) => g.id === p.path)) {
            currentGallery.push({ id: p.path, url: p.path });
            renderGalleryPreview();
            showBanner("ha-blog-form-alert", `Added "${p.label}" to Extra Photos.`, "success");
          }
          const ed = $("ha-blog-editor-card");
          if (ed) ed.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        existGrid.appendChild(btn);
      });
    }

    // Auto-fill product tag into jewellery name if empty
    const catSel = $("ha-post-category");
    if (catSel) {
      catSel.addEventListener("change", () => {
        const prod = $("ha-post-product");
        if (prod && !prod.value.trim()) {
          prod.value = catSel.value;
        }
      });
    }

    // Password Show/Hide toggle on login
    const pwToggle = $("ha-toggle-login-pw");
    if (pwToggle) {
      pwToggle.addEventListener("click", () => {
        const inp = $("ha-login-pass");
        const showing = inp.type === "text";
        inp.type = showing ? "password" : "text";
        pwToggle.textContent = showing ? "Show" : "Hide";
      });
    }

    // 3-Tab switching (Home · Gold Rates · New Arrivals)
    const tabs = {
      home: { tab: $("ha-tab-home"), panel: $("ha-panel-home") },
      rates: { tab: $("ha-tab-rates"), panel: $("ha-panel-rates") },
      blog: { tab: $("ha-tab-blog"), panel: $("ha-panel-blog") },
    };

    const switchTab = (target) => {
      Object.keys(tabs).forEach((k) => {
        const active = k === target;
        if (tabs[k].tab) {
          tabs[k].tab.classList.toggle("is-active", active);
          tabs[k].tab.setAttribute("aria-selected", active ? "true" : "false");
        }
        if (tabs[k].panel) tabs[k].panel.hidden = !active;
      });
      if (target === "blog" && !blogLoaded) loadAdminPosts();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    tabs.home.tab.addEventListener("click", () => switchTab("home"));
    tabs.rates.tab.addEventListener("click", () => switchTab("rates"));
    tabs.blog.tab.addEventListener("click", () => switchTab("blog"));

    // Home quick action cards
    if ($("ha-go-rates")) $("ha-go-rates").addEventListener("click", () => switchTab("rates"));
    if ($("ha-go-new-post")) {
      $("ha-go-new-post").addEventListener("click", () => {
        switchTab("blog");
        openBlogEditor(null);
      });
    }

    // Allow only numeric chars + single dot on rate inputs
    ["ha-rate-24k", "ha-rate-22k", "ha-rate-18k"].forEach((id) => {
      const input = $(id);
      if (!input) return;
      input.addEventListener("input", () => {
        const cleaned = cleanNumericInput(input.value);
        const parts = cleaned.split(".");
        input.value = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
      });
    });

    // Login Form
    $("ha-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (loggingIn) return;
      showBanner("ha-login-alert", "");
      const username = ($("ha-login-user").value || "").trim();
      const password = $("ha-login-pass").value || "";
      if (!username || !password) {
        showBanner("ha-login-alert", "Please enter both your username and password.", "error");
        return;
      }
      loggingIn = true;
      const btn = $("ha-login-submit");
      setButtonLoading(btn, true, "Signing In\u2026", "Sign In");
      try {
        const res = await apiFetch("/api/admin/login", {
          method: "POST",
          body: JSON.stringify({ username, password }),
        });
        if (!res.ok) {
          showBanner("ha-login-alert", res.data.error || "Sign in failed.", "error");
          return;
        }
        csrfToken = res.data.csrf_token || "";
        $("ha-session-user").textContent = res.data.username || username;
        $("ha-login-pass").value = "";
        blogLoaded = false;
        showView("ha-view-dashboard");
        await Promise.all([loadDashboardRates(), loadAdminPosts()]);
      } catch {
        showBanner("ha-login-alert", "Network error while signing in.", "error");
      } finally {
        loggingIn = false;
        setButtonLoading(btn, false, "Signing In\u2026", "Sign In");
      }
    });

    // Save Gold Rates
    $("ha-rates-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (savingRates) return;
      showBanner("ha-rates-alert", "");
      const g24 = parsePositiveNumber($("ha-rate-24k").value);
      const g22 = parsePositiveNumber($("ha-rate-22k").value);
      const g18 = parsePositiveNumber($("ha-rate-18k").value);
      if (g24 === null || g22 === null || g18 === null) {
        showBanner("ha-rates-alert", "Please enter valid numeric rates between \u20B91 and \u20B95,00,000/g.", "error");
        return;
      }
      savingRates = true;
      const btn = $("ha-save-btn");
      setButtonLoading(btn, true, "Saving\u2026", "Save Gold Rates");
      try {
        const res = await apiFetch("/api/admin/gold-rates", {
          method: "POST",
          body: JSON.stringify({ gold24k: g24, gold22k: g22, gold18k: g18 }),
        });
        if (res.status === 401) return handleUnauthorized();
        if (!res.ok) {
          showBanner("ha-rates-alert", res.data.error || "Could not save rates.", "error");
          return;
        }
        populateRates(res.data);
        showBanner("ha-rates-alert", "Gold rates saved and live on the website.", "success");
      } catch {
        showBanner("ha-rates-alert", "Network error while saving rates.", "error");
      } finally {
        savingRates = false;
        setButtonLoading(btn, false, "Saving\u2026", "Save Gold Rates");
      }
    });

    // Logout (both desktop sidebar & mobile bar buttons)
    const doLogout = async () => {
      try {
        await apiFetch("/api/admin/logout", { method: "POST" });
      } catch {}
      csrfToken = "";
      blogLoaded = false;
      showBanner("ha-login-alert", "");
      showBanner("ha-rates-alert", "");
      showBanner("ha-blog-list-alert", "");
      showView("ha-view-login");
    };
    $("ha-logout-btn").addEventListener("click", doLogout);
    if ($("ha-logout-btn-mobile")) $("ha-logout-btn-mobile").addEventListener("click", doLogout);

    // Change Password
    $("ha-pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (changingPw) return;
      showBanner("ha-pw-alert", "");
      const currentPassword = $("ha-pw-current").value || "";
      const newPassword = $("ha-pw-new").value || "";
      const confirmPassword = $("ha-pw-confirm").value || "";
      if (!currentPassword || !newPassword || !confirmPassword) {
        showBanner("ha-pw-alert", "Please fill in all three password fields.", "error");
        return;
      }
      if (newPassword.length < 10) {
        showBanner("ha-pw-alert", "New password must be at least 10 characters long.", "error");
        return;
      }
      if (newPassword !== confirmPassword) {
        showBanner("ha-pw-alert", "New password and confirmation do not match.", "error");
        return;
      }
      changingPw = true;
      const btn = $("ha-pw-submit");
      setButtonLoading(btn, true, "Updating\u2026", "Update Password");
      try {
        const res = await apiFetch("/api/admin/change-password", {
          method: "POST",
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        });
        if (res.status === 401) return handleUnauthorized();
        if (!res.ok) {
          showBanner("ha-pw-alert", res.data.error || "Could not update password.", "error");
          return;
        }
        if (res.data.csrf_token) csrfToken = res.data.csrf_token;
        $("ha-pw-form").reset();
        showBanner("ha-pw-alert", "Password updated. Other logged-in devices have been signed out.", "success");
      } catch {
        showBanner("ha-pw-alert", "Network error while updating password.", "error");
      } finally {
        changingPw = false;
        setButtonLoading(btn, false, "Updating\u2026", "Update Password");
      }
    });

    // Blog Editor Controls (editor stays open — Reset Form clears it)
    if ($("ha-blog-new-btn")) $("ha-blog-new-btn").addEventListener("click", () => openBlogEditor(null));
    if ($("ha-blog-cancel-btn")) $("ha-blog-cancel-btn").addEventListener("click", () => openBlogEditor(null));
    if ($("ha-post-date") && !$("ha-post-date").value) $("ha-post-date").value = todayISO();
    $("ha-save-draft-btn").addEventListener("click", () => submitBlogPost("draft"));
    $("ha-publish-btn").addEventListener("click", () => submitBlogPost("published"));

    // Cover Image Upload
    $("ha-cover-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      showBanner("ha-blog-form-alert", "Uploading cover photo\u2026", "warn");
      try {
        const img = await uploadImageFile(file);
        currentCoverId = img.id;
        currentCoverUrl = img.url;
        renderCoverPreview();
        showBanner("ha-blog-form-alert", "Cover photo uploaded.", "success");
      } catch (err) {
        showBanner("ha-blog-form-alert", err.message || "Cover upload failed.", "error");
      } finally {
        e.target.value = "";
      }
    });

    // Additional Jewellery Images Upload
    $("ha-gallery-input").addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      showBanner("ha-blog-form-alert", `Uploading ${files.length} image(s)\u2026`, "warn");
      try {
        for (const f of files) {
          const img = await uploadImageFile(f);
          currentGallery.push({ id: img.id, url: img.url });
        }
        renderGalleryPreview();
        showBanner("ha-blog-form-alert", "Additional images uploaded.", "success");
      } catch (err) {
        showBanner("ha-blog-form-alert", err.message || "Upload failed.", "error");
      } finally {
        e.target.value = "";
      }
    });

    // Simple Content Toolbar
    document.querySelectorAll(".ha-tool-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ta = $("ha-post-content");
        const mode = btn.getAttribute("data-insert");
        const insertMap = {
          heading: "\n## Section Heading\n",
          list: "\n- Detail one\n- Detail two\n",
          bold: "**highlighted text**",
          para: "\nWrite a short paragraph here.\n",
        };
        const snippet = insertMap[mode] || "";
        const start = ta.selectionStart || ta.value.length;
        const end = ta.selectionEnd || start;
        ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
        ta.focus();
      });
    });

    // Live Content Preview Toggle
    $("ha-preview-toggle").addEventListener("click", () => {
      const ta = $("ha-post-content");
      const prev = $("ha-live-blog-preview");
      const btn = $("ha-preview-toggle");
      const showing = !prev.hidden;
      if (showing) {
        prev.hidden = true;
        ta.hidden = false;
        btn.textContent = "Preview";
      } else {
        renderArticleBody(prev, ta.value);
        ta.hidden = true;
        prev.hidden = false;
        btn.textContent = "Edit";
      }
    });

    checkSession();
  });
})();
