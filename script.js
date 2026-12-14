const reveals = document.querySelectorAll(".reveal");
document.documentElement.classList.add("motion-ready");

const scrollProgress = document.querySelector(".scroll-progress");
let progressFrame = 0;

const updateScrollProgress = () => {
  if (!scrollProgress || progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    progressFrame = 0;
  });
};

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
updateScrollProgress();

const themeToggle = document.querySelector(".theme-toggle");
const themeLabel = themeToggle?.querySelector(".theme-toggle-label");

const savedTheme = localStorage.getItem("krachwerk-theme");
if (savedTheme === "light") {
  document.body.classList.add("light-mode");
  if (themeLabel) themeLabel.textContent = "Light";
  themeToggle?.setAttribute("aria-label", "Darkmodus einschalten");
}

themeToggle?.addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light-mode");
  localStorage.setItem("krachwerk-theme", isLight ? "light" : "dark");
  if (themeLabel) themeLabel.textContent = isLight ? "Light" : "Dark";
  themeToggle.setAttribute(
    "aria-label",
    isLight ? "Darkmodus einschalten" : "Hellmodus einschalten"
  );
});

const revealThreshold = 0.18;
const intersectingReveals = new Set();
let scrollDirection = "down";
let previousScrollY = window.scrollY;
let directionFrame = 0;

const updateRevealDirection = () => {
  if (directionFrame) return;
  directionFrame = requestAnimationFrame(() => {
    const currentScrollY = window.scrollY;
    const scrollDelta = currentScrollY - previousScrollY;
    if (Math.abs(scrollDelta) >= 3) {
      scrollDirection = scrollDelta > 0 ? "down" : "up";
      previousScrollY = currentScrollY;
      intersectingReveals.forEach((element) => {
        element.classList.toggle("visible", scrollDirection === "down");
      });
    }
    directionFrame = 0;
  });
};

window.addEventListener("scroll", updateRevealDirection, { passive: true });

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const isVisible = entry.isIntersecting && entry.intersectionRatio >= revealThreshold;
    if (isVisible) {
      intersectingReveals.add(entry.target);
      entry.target.classList.toggle("visible", scrollDirection === "down");
    } else {
      intersectingReveals.delete(entry.target);
      entry.target.classList.remove("visible");
    }
  });
}, { threshold: revealThreshold, rootMargin: "0px 0px -8% 0px" });

reveals.forEach((element) => observer.observe(element));

document.querySelectorAll(".knob").forEach((knob) => {
  knob.addEventListener("click", () => {
    const adjusted = knob.classList.toggle("adjusted");
    knob.setAttribute("aria-pressed", String(adjusted));
  });
});

document.querySelectorAll(".platter").forEach((platter, index) => {
  platter.addEventListener("click", () => {
    const isPlaying = platter.getAttribute("aria-pressed") === "true";
    platter.setAttribute("aria-pressed", String(!isPlaying));
    platter.setAttribute(
      "aria-label",
      `${index === 0 ? "Linken" : "Rechten"} Plattenteller ${isPlaying ? "abspielen" : "pausieren"}`
    );
  });
});