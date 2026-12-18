(() => {
  const box = document.getElementById("cookieConsent");
  if (!box) return;

  const settings = document.getElementById("cookieSettings");
  let saved = null;
  try {
    saved = localStorage.getItem("unsaid-cookie-consent");
  } catch {}

  if (!saved) {
    window.setTimeout(() => {
      box.classList.add("visible");
      box.setAttribute("aria-hidden", "false");
    }, 900);
  }

  const close = choice => {
    try {
      localStorage.setItem("unsaid-cookie-consent", JSON.stringify(choice));
    } catch {}
    box.classList.add("leaving");
    box.classList.remove("visible");
    box.setAttribute("aria-hidden", "true");
    window.setTimeout(() => box.remove(), 230);
  };

  document.getElementById("cookieSettingsButton")?.addEventListener("click", () => {
    if (settings) settings.hidden = !settings.hidden;
  });

  box.querySelectorAll("[data-cookie-choice]").forEach(button => {
    button.addEventListener("click", () => {
      const kind = button.dataset.cookieChoice;
      close({
        choice: kind,
        analytics: kind === "all" ||
          (kind === "settings" && Boolean(document.getElementById("analyticsConsent")?.checked)),
      });
    });
  });
})();
