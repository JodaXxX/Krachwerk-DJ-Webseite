const reveals = document.querySelectorAll(".reveal");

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

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, { threshold: 0.12 });

reveals.forEach((element) => observer.observe(element));

document.querySelectorAll(".knob").forEach((knob) => {
  knob.addEventListener("click", () => {
    knob.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(270deg)" }],
      { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
  });
});