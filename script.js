document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const observeStaggeredGrid = (gridSelector, cardSelector) => {
    const grid = document.querySelector(gridSelector);
    const cards = document.querySelectorAll(cardSelector);

    if (prefersReducedMotion || !("IntersectionObserver" in window) || !grid || cards.length === 0) {
      return;
    }

    const revealCards = () => {
      cards.forEach((card) => {
        card.classList.remove("reveal-pending");
        card.classList.add("reveal-visible");
      });
    };

    cards.forEach((card, index) => {
      card.style.setProperty("--reveal-delay", `${index * 80}ms`);
      card.classList.add("reveal-pending");
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            revealCards();
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    observer.observe(grid);
  };

  observeStaggeredGrid(".arenas-grid", ".arena-card");
  observeStaggeredGrid(".features-grid", ".feature-card");

  // Preserve incoming attribution query parameters (gclid, fbclid, utm_*, etc.) across all CTA links
  const incomingParams = new URLSearchParams(window.location.search);
  const ctaButtons = document.querySelectorAll("[data-cta]");

  ctaButtons.forEach((btn) => {
    if (incomingParams.size > 0) {
      try {
        const targetUrl = new URL(btn.href, window.location.origin);
        incomingParams.forEach((value, key) => {
          if (!targetUrl.searchParams.has(key)) {
            targetUrl.searchParams.set(key, value);
          }
        });
        btn.href = targetUrl.toString();
      } catch {
        // Leave original href intact if URL parsing fails
      }
    }

    btn.addEventListener("click", (event) => {
      const location = btn.getAttribute("data-cta") || "unknown";
      const destination = btn.href;

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "cta_click",
        cta_location: location,
        cta_url: destination,
      });

      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", { content_name: location });
      }

      const isPlainSameTabClick =
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        btn.target !== "_blank";

      if (isPlainSameTabClick && typeof window.gtag === "function") {
        event.preventDefault();
        let navigated = false;
        const navigate = () => {
          if (navigated) return;
          navigated = true;
          window.location.assign(destination);
        };

        window.gtag("event", "cta_click", {
          event_category: "engagement",
          cta_location: location,
          transport_type: "beacon",
          event_callback: navigate,
        });

        window.setTimeout(navigate, 180);
      }
    });
  });
});
