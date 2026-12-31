import { gsap } from "gsap";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = document.querySelector(".portrait");
const work = document.querySelector("#projects");
const views = document.querySelectorAll("[data-view]");

for (const view of views) {
  view.onclick = () => {
    if (view.ariaPressed === "true") return;
    for (const button of views) button.ariaPressed = String(button === view);
    work.classList.toggle("all", view.dataset.view === "all");
    if (!reduced.matches)
      gsap.fromTo(
        ".covers,.rows",
        { y: 10, opacity: 0.4 },
        { y: 0, opacity: 1, duration: 0.3 },
      );
  };
}
for (const button of document.querySelectorAll("[data-open]")) {
  button.onclick = () => {
    const modal = document.getElementById(button.dataset.open);
    modal.showModal();
    modal.scrollTop = 0;
    if (!reduced.matches)
      gsap.fromTo(
        modal,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.25 },
      );
  };
}
for (const modal of document.querySelectorAll("dialog")) {
  modal.querySelector(".close").onclick = () => modal.close();
  modal.onclick = (e) => {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  };
}

if (!reduced.matches) {
  // Load the 3D detail only on interaction. The SVG works even without WebGL.
  let bloom;
  const tilt = gsap.quickTo(portrait, "rotation", { duration: 0.35 });
  const scale = gsap.quickTo(portrait, "scale", { duration: 0.35 });
  const angle = gsap.getProperty(portrait, "rotation");
  async function lift() {
    if (reduced.matches) return;
    scale(1.12);
    tilt(0);
    bloom ??= import("./flower.js")
      .then((m) => m.createFlower(portrait.querySelector(".flower")))
      .catch(() => null);
    (await bloom)?.spin();
  }
  function reset() {
    scale(1);
    tilt(angle);
    bloom?.then((f) => f?.turn(0, 0));
  }
  portrait.addEventListener("pointerenter", lift);
  portrait.addEventListener("pointerleave", reset);
  portrait.addEventListener("focus", lift);
  portrait.addEventListener("blur", reset);
  portrait.addEventListener("pointermove", (e) => {
    const box = portrait.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    tilt(12 * x);
    bloom?.then((f) => f?.turn(x, y));
  });
}
