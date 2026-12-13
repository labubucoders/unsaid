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
      let node;

      while ((node = walker.nextNode())) {
        textNodes.push({ node, characters: node.nodeValue.split(""), sentenceIndexes: [], wordIndexes: [] });
      }

      if (textNodes.some(({ characters }) => characters.some(character => !/\s/.test(character)))) {
        const duration = 650;
        const scrambleInterval = 50;
        const wordRevealInterval = 12.65;
        const sentenceRevealInterval = 88.55;
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        const originalText = textNodes.map(({ characters }) => characters.join("")).join("");
        const sentenceEnds = [];
        const sentenceEndPattern = /[.!?]+["'’”)\]]*(?=\s|$)/g;
        let sentenceMatch;
        while ((sentenceMatch = sentenceEndPattern.exec(originalText))) {
          const end = sentenceMatch.index + sentenceMatch[0].length;
          if (end < originalText.length) sentenceEnds.push(end);
        }
        if (sentenceEnds[sentenceEnds.length - 1] !== originalText.length) {
          sentenceEnds.push(originalText.length);
        }

        let characterOffset = 0;
        let sentenceIndex = 0;
        textNodes.forEach(textNode => {
          textNode.characters.forEach(() => {
            textNode.sentenceIndexes.push(sentenceIndex);
            characterOffset++;
            if (characterOffset >= sentenceEnds[sentenceIndex] && sentenceIndex < sentenceEnds.length - 1) {
              sentenceIndex++;
            }
          });
        });

        const sentenceWordCounts = Array(sentenceEnds.length).fill(0);
        let currentWordIndex = -1;
        let currentWordSentence = -1;
        textNodes.forEach(textNode => {
          textNode.characters.forEach((character, index) => {
            if (/\s/.test(character)) {
              textNode.wordIndexes.push(-1);
              currentWordIndex = -1;
              currentWordSentence = -1;
              return;
            }

            const currentSentence = textNode.sentenceIndexes[index];
            if (currentWordIndex === -1 || currentWordSentence !== currentSentence) {
              currentWordSentence = currentSentence;
              currentWordIndex = sentenceWordCounts[currentSentence]++;
            }
            textNode.wordIndexes.push(currentWordIndex);
          });
        });

        let startedAt;
        let scrambleFinishedAt;
        let lastScramble = -Infinity;
        let activeSentence = 0;
        let revealedWords = 0;
        let nextRevealAt;
        let scrambledTextNodes;
        const renderRevealedWords = () => {
          textNodes.forEach(({ node: textNode, characters, sentenceIndexes, wordIndexes }, nodeIndex) => {
            textNode.nodeValue = characters.map((character, index) => {
              const sentence = sentenceIndexes[index];
              const word = wordIndexes[index];
              const isRevealed = sentence < activeSentence
                || (sentence === activeSentence && word >= 0 && word < revealedWords);
              return isRevealed ? character : scrambledTextNodes[nodeIndex][index];
            }).join("");
          });
        };
        const scrambleText = timestamp => {
          if (startedAt === undefined) startedAt = timestamp;

          if (scrambleFinishedAt !== undefined) {
            if (timestamp >= nextRevealAt) {
              if (revealedWords < sentenceWordCounts[activeSentence]) {
                revealedWords++;
                nextRevealAt = timestamp + wordRevealInterval;
                renderRevealedWords();
              } else if (activeSentence < sentenceEnds.length - 1) {
                activeSentence++;
                revealedWords = 0;
                nextRevealAt = timestamp + sentenceRevealInterval;
              } else {
                return;
              }
            }
            window.requestAnimationFrame(scrambleText);
            return;
          }

          if (timestamp - startedAt >= duration) {
            scrambledTextNodes = textNodes.map(({ node: textNode }) => textNode.nodeValue.split(""));
            scrambleFinishedAt = timestamp;
            revealedWords = 1;
            nextRevealAt = timestamp + wordRevealInterval;
            renderRevealedWords();
            window.requestAnimationFrame(scrambleText);
            return;
          }

          if (timestamp - lastScramble >= scrambleInterval) {
            textNodes.forEach(({ node: textNode, characters }) => {
              textNode.nodeValue = characters.map(character => (
                /\s/.test(character) ? character : alphabet[Math.floor(Math.random() * alphabet.length)]
              )).join("");
            });
            lastScramble = timestamp;
          }

          window.requestAnimationFrame(scrambleText);
        };

        window.requestAnimationFrame(scrambleText);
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
