/* ==========================================================================
   HIDAYA JEWELLERS — PBR-ANIMATED FAQ PAGE (faq-page.js, ?v=1)
   Uses ONLY verified showroom details — never invents policies or prices.
   ========================================================================== */
(function () {
  "use strict";

  const WA_URL = "https://wa.me/919920354777?text=Hello%20Hidaya%20Jewellers%2C%20I%20have%20a%20question.";

  const CATEGORIES = [
    { id: "all", label: "All" },
    { id: "rates", label: "Gold & Rates" },
    { id: "visits", label: "Orders & Visits" },
    { id: "care", label: "Sizing & Care" },
    { id: "bridal", label: "Bridal & Support" },
  ];

  const FAQS = [
    {
      cat: "rates",
      q: "How are today’s 24K, 22K, and 18K gold rates shown on the website set?",
      a: "The live rate bar at the top of our website displays the latest 24K, 22K, and 18K per-gram rates updated directly by our showroom. Because gold prices move regularly, please confirm the final rate at the counter or on WhatsApp before confirming an order.",
    },
    {
      cat: "rates",
      q: "Does the gold rate include making charges or taxes?",
      a: "The rate bar shows the gold rate per gram only. Making charges, stone value (where applicable), and applicable taxes depend on the individual piece and design. Ask in store or message us with the design photo for a complete quote.",
    },
    {
      cat: "rates",
      q: "Why don’t all jewellery pieces display a fixed price online?",
      a: "Fine jewellery prices vary with piece weight, purity, craftsmanship, and the day’s gold rate. To keep pricing accurate and transparent, we share exact quotes directly in our showroom or on WhatsApp.",
    },
    {
      cat: "visits",
      q: "Where is Hidaya Jewellers located and what are your opening hours?",
      a: "You can visit us at Shop No. 6 & 7, Asmita Orchid-I CHS Ltd, Asmita Enclave Phase-IV, Near N.H. School, Mira Road (East), Thane-401107. We are open Monday to Saturday from 10:30 AM to 8:30 PM. For Sunday visits, please enquire beforehand.",
    },
    {
      cat: "visits",
      q: "How do I book an appointment or private viewing?",
      a: "Tap “Book an Appointment” in the top menu or visit our Contact Us page. Share your preferred date, time, and the pieces you’d like to see — we’ll confirm your visit directly on WhatsApp.",
    },
    {
      cat: "visits",
      q: "How can I enquire about a specific necklace, ring, bangle, or earring?",
      a: "Take a screenshot or note the collection name and reach us directly on WhatsApp at +91 99203 54777. Our team will gladly share availability, details, and showroom guidance.",
    },
    {
      cat: "bridal",
      q: "Can I consult with you for bridal sets or family occasions?",
      a: "Yes. We welcome unhurried bridal and occasion consultations in our Mira Road showroom so you can compare necklaces, chokers, haar sets, bangles, and earrings calmly in natural light.",
    },
    {
      cat: "bridal",
      q: "Can a design be customised or made in a different size or metal tone?",
      a: "Many pieces can be adjusted for size or discussed as custom orders depending on the design. Ask in store or message our team with the style you love and we’ll explain what is possible and the timeline.",
    },
    {
      cat: "care",
      q: "How do I find my correct ring or bangle size?",
      a: "For the most accurate fit, we recommend a quick in-store sizing at our showroom. If you are enquiring remotely, you can share the inner diameter of a well-fitting ring or bangle on WhatsApp for initial guidance.",
    },
    {
      cat: "care",
      q: "How should I care for and store my gold, rose-gold, and diamond jewellery?",
      a: "Store each piece separately in a soft pouch or lined box to prevent scratches. Put jewellery on after perfumes, hairspray, or lotions, and wipe gently with a soft dry cloth after wearing. For deeper cleaning or clasp checks, visit our showroom.",
    },
    {
      cat: "bridal",
      q: "How do exchanges, repairs, or resizing work?",
      a: "Terms depend on the piece type, condition, and work required. Please bring your piece along with your purchase details to our showroom — or reach us on WhatsApp first — for clear, transparent guidance.",
    },
    {
      cat: "visits",
      q: "What is the fastest way to reach the Hidaya Jewellers team?",
      a: "Call or WhatsApp us on +91 99203 54777, or email hidayajewellers@gmail.com. You can also use the Contact Us page for directions and a pre-filled WhatsApp enquiry form.",
    },
  ];

  let overlay = null;
  let listEl = null;
  let activeCat = "all";

  function attachSpecular(card) {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      card.style.setProperty("--mx", `${x.toFixed(1)}%`);
      card.style.setProperty("--my", `${y.toFixed(1)}%`);
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "20%");
    }, { passive: true });
  }

  function renderFaqs() {
    if (!listEl) return;
    listEl.innerHTML = "";
    const filtered = activeCat === "all" ? FAQS : FAQS.filter((f) => f.cat === activeCat);

    filtered.forEach((item, idx) => {
      const card = document.createElement("article");
      card.className = idx === 0 ? "hx-faq-item is-open" : "hx-faq-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hx-faq-q";
      btn.setAttribute("aria-expanded", idx === 0 ? "true" : "false");

      const qText = document.createElement("span");
      qText.className = "hx-faq-q__text";
      qText.textContent = item.q;

      const gem = document.createElement("span");
      gem.className = "hx-faq-gem";
      gem.setAttribute("aria-hidden", "true");

      btn.appendChild(qText);
      btn.appendChild(gem);

      const aWrap = document.createElement("div");
      aWrap.className = "hx-faq-a-wrap";
      const aInner = document.createElement("div");
      aInner.className = "hx-faq-a-inner";
      const aP = document.createElement("p");
      aP.className = "hx-faq-a";
      aP.textContent = item.a;
      aInner.appendChild(aP);
      aWrap.appendChild(aInner);

      btn.addEventListener("click", () => {
        const willOpen = !card.classList.contains("is-open");
        listEl.querySelectorAll(".hx-faq-item.is-open").forEach((other) => {
          if (other !== card) {
            other.classList.remove("is-open");
            const ob = other.querySelector(".hx-faq-q");
            if (ob) ob.setAttribute("aria-expanded", "false");
          }
        });
        card.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });

      attachSpecular(card);
      card.appendChild(btn);
      card.appendChild(aWrap);
      listEl.appendChild(card);
    });
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.id = "hx-faq-overlay";
    overlay.className = "hx-faq-overlay";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Frequently Asked Questions");

    overlay.innerHTML = `
      <div class="hx-faq-topbar">
        <button type="button" class="hx-faq-back" id="hx-faq-back-btn">&larr; Back</button>
        <span class="hx-faq-brand-tag">FAQ</span>
      </div>
      <div class="hx-faq-wrap">
        <header class="hx-faq-hero">
          <span class="hx-faq-eyebrow">Customer Support</span>
          <h1 class="hx-faq-title">Frequently Asked Questions</h1>
          <p class="hx-faq-lead">Clear, honest answers about today’s gold rates, showroom visits, bridal consultations, sizing, and jewellery care.</p>
        </header>

        <div class="hx-faq-filters" id="hx-faq-filters" role="tablist" aria-label="FAQ categories"></div>
        <div class="hx-faq-list" id="hx-faq-list"></div>

        <section class="hx-faq-cta">
          <h2>Still Have a Question?</h2>
          <p>Our Mira Road showroom team is happy to guide you directly.</p>
          <div class="hx-faq-cta__btns">
            <a href="${WA_URL}" target="_blank" rel="noopener" class="hx-faq-btn hx-faq-btn--gold">Chat on WhatsApp</a>
            <a href="#contact" class="hx-faq-btn hx-faq-btn--rose" id="hx-faq-contact-link">Contact Us</a>
          </div>
        </section>
      </div>
    `;
    document.body.appendChild(overlay);
    listEl = document.getElementById("hx-faq-list");
    const filtersEl = document.getElementById("hx-faq-filters");

    CATEGORIES.forEach((cat) => {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `hx-faq-pill${cat.id === activeCat ? " is-active" : ""}`;
      pill.textContent = cat.label;
      pill.setAttribute("role", "tab");
      pill.setAttribute("aria-selected", cat.id === activeCat ? "true" : "false");
      pill.addEventListener("click", () => {
        activeCat = cat.id;
        filtersEl.querySelectorAll(".hx-faq-pill").forEach((p) => {
          const on = p === pill;
          p.classList.toggle("is-active", on);
          p.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderFaqs();
      });
      filtersEl.appendChild(pill);
    });

    document.getElementById("hx-faq-back-btn").addEventListener("click", closeFaq);
    document.getElementById("hx-faq-contact-link").addEventListener("click", (e) => {
      e.preventDefault();
      closeFaq(true);
      if (typeof window.hxOpenContactPage === "function") {
        window.hxOpenContactPage();
      } else {
        window.location.hash = "#contact";
      }
    });

    renderFaqs();
  }

  function openFaq() {
    ensureOverlay();
    overlay.hidden = false;
    overlay.scrollTop = 0;
    document.body.style.overflow = "hidden";
    if (window.location.hash !== "#faq") {
      history.pushState({ hxView: "faq" }, "", "#faq");
    }
  }

  function closeFaq(skipHash) {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (!skipHash && window.location.hash === "#faq") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  window.hxOpenFaqPage = openFaq;

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-hx-info='faq']").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        openFaq();
      }, true);
    });

    const syncHash = () => {
      if (window.location.hash === "#faq") {
        openFaq();
      } else if (overlay && !overlay.hidden) {
        overlay.hidden = true;
        document.body.style.overflow = "";
      }
    };
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    if (window.location.hash === "#faq") {
      setTimeout(openFaq, 60);
    }
  });
})();
