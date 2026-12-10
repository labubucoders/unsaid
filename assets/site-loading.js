(() => {
  const images = [...document.querySelectorAll(".resource-image img[data-src], .video-thumb img[data-src]")];
  if (!images.length) return;

  const minimumSkeletonTime = 420;

  const startLoading = () => {
    images.forEach(image => {
      const frame = image.closest(".resource-image, .video-thumb");
      if (!frame) return;

      const startedAt = performance.now();
      const finish = loaded => {
        const remaining = Math.max(0, minimumSkeletonTime - (performance.now() - startedAt));
        window.setTimeout(() => {
          frame.classList.remove("is-loading");
          frame.setAttribute("aria-busy", "false");
          if (loaded) frame.classList.add("is-loaded");
        }, remaining);
      };

      image.addEventListener("load", () => finish(true), { once: true });
      image.addEventListener("error", () => finish(false), { once: true });
      image.src = image.dataset.src;
      delete image.dataset.src;
    });
  };

  window.setTimeout(startLoading, 700);
})();
