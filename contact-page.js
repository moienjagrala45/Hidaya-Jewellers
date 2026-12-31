/* ==========================================================================
   HIDAYA JEWELLERS — CONTACT US PAGE LOGIC (contact-page.js, ?v=221)
   Handles #contact hash routing, open/close, and pre-filled WhatsApp form.
   ========================================================================== */
(function () {
  "use strict";

  const WA_NUMBER = "919920354777";

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.getElementById("hx-contact-page");
    const closeBtn = document.getElementById("hx-contact-close");
    const form = document.getElementById("hx-contact-form");
    if (!page) return;

    const closeContact = () => {
      page.hidden = true;
      const cat = document.getElementById("hx-cat-modal");
      const abt = document.getElementById("hx-about-page");
      if ((!cat || cat.hidden) && (!abt || abt.hidden)) {
        document.body.style.overflow = "";
      }
      if (window.location.hash === "#contact") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };

    window.hxOpenContactPage = () => {
      const cat = document.getElementById("hx-cat-modal");
      const abt = document.getElementById("hx-about-page");
      const mega = document.getElementById("hx-mega-menu");
      const store = document.getElementById("hx-store-modal");
      if (cat) cat.hidden = true;
      if (abt) abt.hidden = true;
      if (mega) mega.hidden = true;
      if (store) store.hidden = true;
      page.hidden = false;
      page.scrollTop = 0;
      document.body.style.overflow = "hidden";
      if (window.location.hash !== "#contact") {
        history.pushState({ hxView: "contact" }, "", "#contact");
      }
    };

    if (closeBtn) closeBtn.addEventListener("click", closeContact);

    // Wire all Contact Us / Store Locator triggers cleanly
    document.querySelectorAll("[data-hx-open-contact], [data-hx-info='contact']").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.hxOpenContactPage();
      }, true);
    });

    // Support direct #contact URL, refresh, and browser back/forward
    const syncHash = () => {
      if (window.location.hash === "#contact") {
        page.hidden = false;
        page.scrollTop = 0;
        document.body.style.overflow = "hidden";
      } else if (!page.hidden) {
        page.hidden = true;
      }
    };

    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    if (window.location.hash === "#contact") {
      setTimeout(syncHash, 60);
    }

    // Contact form -> opens pre-filled WhatsApp message to +91 99203 54777
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = (document.getElementById("hx-c-name")?.value || "").trim();
        const phone = (document.getElementById("hx-c-phone")?.value || "").trim();
        const topic = (document.getElementById("hx-c-topic")?.value || "General Enquiry").trim();
        const msg = (document.getElementById("hx-c-msg")?.value || "").trim();

        const lines = [
          "Hello Hidaya Jewellers,",
          name ? `Name: ${name}` : "",
          phone ? `Phone: ${phone}` : "",
          `Enquiry: ${topic}`,
          msg ? `Message: ${msg}` : "",
        ].filter(Boolean);

        const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
        window.open(url, "_blank", "noopener");
      });
    }
  });
})();
