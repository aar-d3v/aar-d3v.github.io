// js/utils/glitch.js
// Terminal Character-Scramble Boot & Hover Effect

(function initGlitch() {
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_//";

    function scramble(element) {
        if (!element || element.dataset.isScrambling === "true") return;

        const originalText = element.dataset.value || element.textContent.trim();
        element.dataset.value = originalText;
        element.dataset.isScrambling = "true";

        let iteration = 0;
        const totalDuration = 28;
        const step = 1 / 3;

        const interval = setInterval(() => {
            element.textContent = originalText
                .split("")
                .map((letter, index) => {
                    if (letter === " " || letter === "\n") return letter;
                    if (index < iteration) {
                        return originalText[index];
                    }
                    return glyphs[Math.floor(Math.random() * glyphs.length)];
                })
                .join("");

            if (iteration >= originalText.length) {
                element.textContent = originalText;
                element.dataset.isScrambling = "false";
                clearInterval(interval);
            }

            iteration += step;
        }, totalDuration);
    }

    window.scramble = scramble;

    document.addEventListener("DOMContentLoaded", () => {
        const targets = document.querySelectorAll(".glitch-title, .section-header");

        targets.forEach((el, index) => {
            setTimeout(() => scramble(el), 200 + index * 120);
            el.addEventListener("mouseenter", () => scramble(el));
        });
    });
})();
