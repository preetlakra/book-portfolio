// A little robot that walks the bottom edge. One click: hi. Two clicks: WhatsApp.
(() => {
  const bot = document.getElementById("bot");
  const button = document.getElementById("botButton");
  const bubble = document.getElementById("bubble");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const SIZE = 60, SPEED = 45; // px, px per second
  const DOUBLE = 320;          // ms allowed between the two clicks

  let x = 16, then = performance.now(), held = false, clickTimer = 0, hideTimer = 0;

  function place() {
    bot.style.transform = `translateX(${x}px)`;
    // Keep the speech bubble on screen when the robot is near an edge.
    if (!bubble.firstChild) return; // measuring forces layout, so only when needed
    const half = bubble.offsetWidth / 2, centre = x + SIZE / 2;
    const nudge = Math.max(half + 8 - centre, 0) || Math.min(innerWidth - 8 - half - centre, 0);
    bubble.style.setProperty("--nudge", `${nudge}px`);
  }

  function walk(now) {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    const paused = held || !!bubble.firstChild || still.matches;
    bot.classList.toggle("walking", !paused);
    if (still.matches) x = innerWidth - SIZE - 16;
    else if (!paused) x = x > innerWidth ? -SIZE : x + SPEED * dt;
    place();
    requestAnimationFrame(walk);
  }

  function say(text, link, ms) {
    bubble.textContent = text;
    if (link) bubble.append(link);
    x = Math.min(Math.max(x, 8), innerWidth - SIZE - 8); // step fully into view
    place();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => (bubble.textContent = ""), ms);
  }

  function offerChat() {
    const url = bot.dataset.whatsapp.trim();
    if (!/^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//.test(url)) {
      return say("My WhatsApp link isn't set up yet.", null, 3500);
    }
    const a = Object.assign(document.createElement("a"), {
      href: url, target: "_blank", rel: "noopener noreferrer", textContent: "Open WhatsApp",
    });
    say("Connect over WhatsApp", a, 9000);
  }

  button.addEventListener("click", () => {
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = 0;
      return offerChat();
    }
    say("Hi! 👋", null, 2600);
    clickTimer = setTimeout(() => (clickTimer = 0), DOUBLE);
  });

  bot.addEventListener("pointerenter", () => (held = true));
  bot.addEventListener("pointerleave", () => (held = false));
  button.addEventListener("focus", () => (held = button.matches(":focus-visible")));
  button.addEventListener("blur", () => (held = false));
  requestAnimationFrame(walk);
})();
