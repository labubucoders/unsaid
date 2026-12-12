(() => {
  const title = document.querySelector("main h1") || document.querySelector("h1");
  const description = title?.nextElementSibling;
  if (description && (description.matches("p") || description.classList.contains("modal-heading-sub"))) {
    const reducedMotion = (typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      || document.documentElement.dataset.reducedMotion === "true";
    if (!reducedMotion && typeof window.requestAnimationFrame === "function") {
      const walker = document.createTreeWalker(description, 4);
      const textNodes = [];
      let totalCharacters = 0;
      let node;

      while ((node = walker.nextNode())) {
        const characters = Array.from(node.nodeValue);
        if (characters.some(character => !/\s/.test(character))) {
          textNodes.push({ node, characters });
          totalCharacters += characters.filter(character => !/\s/.test(character)).length;
        }
      }

      if (totalCharacters) {
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        const duration = 900;
        let start;
        const scramble = timestamp => {
          if (start === undefined) start = timestamp;
          const progress = Math.min((timestamp - start) / duration, 1);
          const revealedCharacters = Math.floor(progress * totalCharacters);
          let characterIndex = 0;

          textNodes.forEach(({ node: textNode, characters }) => {
            textNode.nodeValue = characters.map(character => {
              if (/\s/.test(character)) return character;
              const index = characterIndex++;
              if (index < revealedCharacters) return character;
              return alphabet[Math.floor(Math.random() * alphabet.length)];
            }).join("");
          });

          if (progress < 1) window.requestAnimationFrame(scramble);
        };

        window.requestAnimationFrame(scramble);
      }
    }
  }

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
