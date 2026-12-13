(() => {
  const passwordInput = document.querySelector("#accountAuthForm #accountPassword");
  const passwordWrap = passwordInput?.closest(".pw-wrap");
  if (!passwordInput || !passwordWrap) return;

  const controls = document.createElement("div");
  controls.className = "password-suggestion-controls";
  controls.hidden = true;

  const suggestButton = document.createElement("button");
  suggestButton.type = "button";
  suggestButton.textContent = "Suggest strong password";

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "Copy password";
  copyButton.disabled = true;

  const status = document.createElement("p");
  status.className = "password-suggestion-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  controls.append(suggestButton, copyButton, status);
  passwordWrap.insertAdjacentElement("afterend", controls);

  const updateVisibility = () => {
    const signingUp = passwordInput.autocomplete === "new-password";
    controls.hidden = !signingUp;
    copyButton.disabled = !passwordInput.value;
    if (!signingUp) status.textContent = "";
  };

  const modeObserver = new MutationObserver(updateVisibility);
  modeObserver.observe(passwordInput, { attributes: true, attributeFilter: ["autocomplete"] });
  passwordInput.addEventListener("input", updateVisibility);

  const secureIndex = maximum => {
    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
      throw new Error("Secure random numbers are unavailable.");
    }

    const limit = 256 - (256 % maximum);
    const value = new Uint8Array(1);
    do {
      window.crypto.getRandomValues(value);
    } while (value[0] >= limit);
    return value[0] % maximum;
  };

  const generatePassword = () => {
    const groups = [
      "abcdefghijklmnopqrstuvwxyz",
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      "0123456789",
      "!@#$%^&*()-_=+[]{}:,.?"
    ];
    const allCharacters = groups.join("");
    const password = groups.map(group => group[secureIndex(group.length)]);
    while (password.length < 18) {
      password.push(allCharacters[secureIndex(allCharacters.length)]);
    }
    for (let index = password.length - 1; index > 0; index--) {
      const swapIndex = secureIndex(index + 1);
      [password[index], password[swapIndex]] = [password[swapIndex], password[index]];
    }
    return password.join("");
  };

  suggestButton.addEventListener("click", () => {
    try {
      passwordInput.value = generatePassword();
      passwordInput.dispatchEvent(new Event("input", { bubbles: true }));
      status.textContent = "Generated an 18-character password with uppercase, lowercase, numbers and symbols.";
      passwordInput.focus();
    } catch (error) {
      status.textContent = "Secure password generation is unavailable in this browser.";
      console.error("Could not generate a secure password:", error);
    }
  });

  copyButton.addEventListener("click", async () => {
    if (!passwordInput.value) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(passwordInput.value);
      status.textContent = "Password copied to clipboard.";
    } catch (error) {
      passwordInput.focus();
      passwordInput.select();
      const copied = typeof document.execCommand === "function" && document.execCommand("copy");
      status.textContent = copied
        ? "Password copied to clipboard."
        : "Copy was blocked. Select the password field and copy it manually.";
      if (!copied) console.error("Could not copy the suggested password:", error);
    }
  });

  updateVisibility();
})();
