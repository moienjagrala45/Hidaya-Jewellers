/* ==========================================================================
   HIDAYA JEWELLERS — PUBLIC NEW ARRIVALS BLOG (new-arrivals-blog.js, ?v=1)
   Reads ONLY published posts from /api/blog-posts (cache: no-store).
   Draft posts are never displayed publicly.
   ========================================================================== */
(function () {
  "use strict";

  let overlay = null;
  let listView = null;
  let articleView = null;
  let gridEl = null;

  const apiBase = () => (window.HIDAYA_API_BASE || "").replace(/\/+$/, "");
  const resolveApiUrl = (path) => {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (path.startsWith("/api/")) return `${apiBase()}${path}`;
    return path;
  };

  function formatDate(isoDate) {
    if (!isoDate) return "";
    try {
      const dt = new Date(`${isoDate}T00:00:00`);
      if (Number.isNaN(dt.getTime())) return isoDate;
      return dt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    } catch {
      return isoDate;
    }
  }

  function renderSafeInline(container, text) {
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

  function renderArticleContent(container, rawText) {
    container.innerHTML = "";
    const lines = String(rawText || "").split(/\r?\n/);
    let listEl = null;
    lines.forEach((line) => {
      const t = line.trim();
      if (!t) {
        listEl = null;
        return;
      }
      if (t.startsWith("## ") || t.startsWith("# ")) {
        listEl = null;
        const h = document.createElement("h3");
        h.textContent = t.replace(/^#+\s+/, "");
        container.appendChild(h);
        return;
      }
      if (t.startsWith("- ") || t.startsWith("* ")) {
        if (!listEl) {
          listEl = document.createElement("ul");
          container.appendChild(listEl);
        }
        const li = document.createElement("li");
        renderSafeInline(li, t.slice(2));
        listEl.appendChild(li);
        return;
      }
      listEl = null;
      const p = document.createElement("p");
      renderSafeInline(p, t);
      container.appendChild(p);
    });
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.id = "hx-blog-overlay";
    overlay.className = "hx-blog-overlay";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "New Arrivals Blog");

    overlay.innerHTML = `
      <div class="hx-blog-topbar">
        <button type="button" class="hx-blog-back" id="hx-blog-back-btn">&larr; Back</button>
        <span class="hx-blog-brand-label">New Arrivals</span>
      </div>
      <div class="hx-blog-container">
        <div id="hx-blog-list-view">
          <div class="hx-blog-hero">
            <span class="hx-blog-eyebrow">New Arrivals</span>
            <h1 class="hx-blog-heading">Latest Jewellery Stories</h1>
            <p class="hx-blog-sub">Discover newly crafted designs, bridal suites, and showroom highlights from Hidaya Jewellers.</p>
          </div>
          <div id="hx-blog-public-grid" class="hx-blog-grid"></div>
        </div>
        <div id="hx-blog-article-view" hidden></div>
      </div>
    `;
    document.body.appendChild(overlay);
    listView = document.getElementById("hx-blog-list-view");
    articleView = document.getElementById("hx-blog-article-view");
    gridEl = document.getElementById("hx-blog-public-grid");

    document.getElementById("hx-blog-back-btn").addEventListener("click", () => {
      if (!articleView.hidden) {
        articleView.hidden = true;
        listView.hidden = false;
        overlay.scrollTop = 0;
      } else {
        closeBlog();
      }
    });
  }

  function openArticle(post) {
    ensureOverlay();
    articleView.innerHTML = "";
    const art = document.createElement("article");
    art.className = "hx-article";

    if (post.cover_image_url) {
      const img = document.createElement("img");
      img.className = "hx-article__cover";
      img.src = resolveApiUrl(post.cover_image_url);
      img.alt = post.title;
      art.appendChild(img);
    }

    const inner = document.createElement("div");
    inner.className = "hx-article__inner";

    const meta = document.createElement("div");
    meta.className = "hx-article__meta";
    const dt = document.createElement("span");
    dt.className = "hx-article__date";
    dt.textContent = formatDate(post.published_date);
    meta.appendChild(dt);

    if (post.product_name) {
      const prod = document.createElement("span");
      prod.className = "hx-article__product";
      prod.textContent = post.product_name;
      meta.appendChild(prod);
    }
    inner.appendChild(meta);

    const h1 = document.createElement("h1");
    h1.className = "hx-article__title";
    h1.textContent = post.title;
    inner.appendChild(h1);

    const lead = document.createElement("p");
    lead.className = "hx-article__lead";
    lead.textContent = post.short_description;
    inner.appendChild(lead);

    const content = document.createElement("div");
    content.className = "hx-article__content";
    renderArticleContent(content, post.content);
    inner.appendChild(content);

    const gallery = post.gallery_image_urls || [];
    if (gallery.length) {
      const gWrap = document.createElement("div");
      gWrap.className = "hx-article__gallery";
      gallery.forEach((url, i) => {
        const gImg = document.createElement("img");
        gImg.src = resolveApiUrl(url);
        gImg.alt = `${post.title} — image ${i + 1}`;
        gImg.loading = "lazy";
        gWrap.appendChild(gImg);
      });
      inner.appendChild(gWrap);
    }

    art.appendChild(inner);
    articleView.appendChild(art);
    listView.hidden = true;
    articleView.hidden = false;
    overlay.scrollTop = 0;
  }

  async function loadPublicPosts() {
    ensureOverlay();
    gridEl.innerHTML = "";
    try {
      const resp = await fetch(`${apiBase()}/api/blog-posts`, { cache: "no-store", headers: { Accept: "application/json" } });
      const data = await resp.json();
      const posts = (data && data.posts) || [];
      if (!posts.length) {
        const empty = document.createElement("div");
        empty.className = "hx-blog-empty";
        empty.style.gridColumn = "1 / -1";
        empty.textContent = "New jewellery arrival stories are coming soon. Please check back shortly.";
        gridEl.appendChild(empty);
        return;
      }
      posts.forEach((post) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "hx-blog-card";

        if (post.cover_image_url) {
          const media = document.createElement("div");
          media.className = "hx-blog-card__media";
          const img = document.createElement("img");
          img.className = "hx-blog-card__img";
          img.src = resolveApiUrl(post.cover_image_url);
          img.alt = post.title;
          img.loading = "lazy";
          media.appendChild(img);
          card.appendChild(media);
        }

        const body = document.createElement("div");
        body.className = "hx-blog-card__body";

        const dt = document.createElement("span");
        dt.className = "hx-blog-card__date";
        dt.textContent = formatDate(post.published_date);

        const title = document.createElement("h2");
        title.className = "hx-blog-card__title";
        title.textContent = post.title;

        const desc = document.createElement("p");
        desc.className = "hx-blog-card__desc";
        desc.textContent = post.short_description;

        const read = document.createElement("span");
        read.className = "hx-blog-card__read";
        read.textContent = "Read Story \u2192";

        body.appendChild(dt);
        body.appendChild(title);
        body.appendChild(desc);
        body.appendChild(read);
        card.appendChild(body);
        card.addEventListener("click", () => openArticle(post));
        gridEl.appendChild(card);
      });
    } catch {
      const err = document.createElement("div");
      err.className = "hx-blog-empty";
      err.style.gridColumn = "1 / -1";
      err.textContent = "Unable to load New Arrivals right now. Please try again.";
      gridEl.appendChild(err);
    }
  }

  function openBlog() {
    ensureOverlay();
    articleView.hidden = true;
    listView.hidden = false;
    overlay.hidden = false;
    overlay.scrollTop = 0;
    document.body.style.overflow = "hidden";
    if (window.location.hash !== "#new-arrivals") {
      history.pushState({ hxView: "new-arrivals" }, "", "#new-arrivals");
    }
    loadPublicPosts();
  }

  function closeBlog() {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (window.location.hash === "#new-arrivals") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  window.hxOpenNewArrivalsBlog = openBlog;

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-hx-open-blog]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        openBlog();
      }, true);
    });

    const syncHash = () => {
      if (window.location.hash === "#new-arrivals") {
        openBlog();
      } else if (overlay && !overlay.hidden) {
        overlay.hidden = true;
        document.body.style.overflow = "";
      }
    };
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    if (window.location.hash === "#new-arrivals") {
      setTimeout(openBlog, 60);
    }
  });
})();
