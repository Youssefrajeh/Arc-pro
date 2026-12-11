// Animated ARC logo: the A's peak draws in, R and C drop and squash,
// the swing arc sweeps across and the letters flinch as it lands.
// After that intro it keeps moving without ever hiding a letter, so it always reads "ARC".
// Same approach as the campus-hub wordmark (Web Animations API).
(function () {
  const logo = document.querySelector(".logo");
  if (!logo) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const mark = logo.querySelector(".logo-mark");
  const peak = logo.querySelector(".lm-peak");
  const swing = logo.querySelector(".lm-swing");
  const letters = Array.from(logo.querySelectorAll(".logo-letter"));
  if (!mark || !peak || !swing || letters.length !== 2 || typeof mark.animate !== "function") return;

  // The intro plays once; then a short idle performance repeats back to back
  const INTRO_MS = 4800;
  const CYCLE_MS = 4200;
  let anims = [];
  let timer = null;

  function draw(el, delay, duration) {
    return el.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration, delay, easing: "cubic-bezier(.65,0,.35,1)", fill: "backwards" }
    );
  }

  // Each letter falls and squashes on landing
  function drop(el, delay) {
    return el.animate(
      [
        { transform: "translateY(-1.4em) scale(.88,1.18)", opacity: 0, easing: "cubic-bezier(.55,0,1,.45)" },
        { offset: 0.5, transform: "translateY(0) scale(1.26,.7)", opacity: 1, easing: "cubic-bezier(.2,.7,.4,1)" },
        { offset: 0.7, transform: "translateY(-.18em) scale(.94,1.08)", easing: "cubic-bezier(.55,0,1,.45)" },
        { offset: 0.85, transform: "translateY(0) scale(1.08,.93)", easing: "ease-out" },
        { transform: "none", opacity: 1 }
      ],
      { duration: 950, delay, fill: "backwards" }
    );
  }

  // The A lands: a squash at the base, then settles
  function settle(el, delay) {
    return el.animate(
      [
        { transform: "none" },
        { offset: 0.3, transform: "scale(1.14,.84)" },
        { offset: 0.6, transform: "translateY(-12%) scale(.95,1.07)" },
        { offset: 0.82, transform: "scale(1.04,.96)" },
        { transform: "none" }
      ],
      { duration: 700, delay, easing: "ease-out" }
    );
  }

  // Letters flinch away as the swing lands next to them
  function startle(el, delay, strength) {
    return el.animate(
      [
        { transform: "none" },
        { offset: 0.25, transform: `translate(${0.05 * strength}em,-.14em) rotate(${7 * strength}deg) scale(.95,1.07)` },
        { offset: 0.55, transform: "scale(1.06,.94)" },
        { transform: "none" }
      ],
      { duration: 540, delay, easing: "ease-out" }
    );
  }

  // A small hop with a squash on landing; the letter never leaves view
  function hop(el, delay) {
    return el.animate(
      [
        { transform: "none" },
        { offset: 0.18, transform: "scale(1.1,.9)" },
        { offset: 0.45, transform: "translateY(-28%) scale(.94,1.07)" },
        { offset: 0.72, transform: "scale(1.08,.92)" },
        { transform: "none" }
      ],
      { duration: 650, delay, easing: "ease-in-out" }
    );
  }

  // The swing arc kicks up like a step, then settles back
  function kick(el, delay) {
    return el.animate(
      [
        { transform: "none" },
        { offset: 0.4, transform: "rotate(-14deg)" },
        { offset: 0.7, transform: "rotate(4deg)" },
        { transform: "none" }
      ],
      { duration: 800, delay, easing: "ease-in-out" }
    );
  }

  function glow(el, delay) {
    return el.animate(
      [
        { filter: "drop-shadow(0 0 0 rgba(47,139,230,0))" },
        { offset: 0.5, filter: "drop-shadow(0 0 6px rgba(47,139,230,.9))" },
        { filter: "drop-shadow(0 0 0 rgba(47,139,230,0))" }
      ],
      { duration: 1400, delay, easing: "ease-in-out" }
    );
  }

  function intro() {
    anims.forEach((a) => a.cancel());
    const [r, c] = letters;
    const swingLands = 1500 + 650;
    anims = [
      draw(peak, 150, 900),
      settle(mark, 1000),
      drop(r, 600),
      drop(c, 740),
      draw(swing, 1500, 650),
      startle(r, swingLands - 40, 1),
      startle(c, swingLands + 60, 1.4),
      glow(mark, swingLands + 900)
    ];
    timer = setTimeout(idle, INTRO_MS);
  }

  function idle() {
    anims.forEach((a) => a.cancel());
    const [r, c] = letters;
    anims = [
      kick(swing, 0),
      settle(mark, 250),
      hop(r, 450),
      hop(c, 580),
      startle(c, 1250, 1),
      glow(mark, 1500)
    ];
    timer = setTimeout(idle, CYCLE_MS);
  }

  // Do not keep replaying while the tab is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { clearTimeout(timer); timer = null; }
    else if (!timer) idle();
  });

  intro();
})();
