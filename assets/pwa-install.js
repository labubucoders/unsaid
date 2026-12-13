(() => {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .catch(error => console.error("Unsaid app setup failed:", error));
    });
  }

  if (window.matchMedia("(display-mode: standalone)").matches || !document.body) return;

  let deferredPrompt;
  const installButton = document.createElement("button");
  installButton.className = "pwa-install-button";
  installButton.type = "button";
  installButton.textContent = "Install Unsaid";
  installButton.setAttribute("aria-label", "Install Unsaid as an app");
  installButton.hidden = true;
  document.body.append(installButton);

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    installButton.disabled = true;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice.outcome === "accepted") {
        installButton.hidden = true;
      } else {
        installButton.disabled = false;
      }
    } catch (error) {
      installButton.disabled = false;
      console.error("Unsaid app installation could not be opened:", error);
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installButton.hidden = true;
  });
})();
