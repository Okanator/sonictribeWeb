// Prva stran: meni na telefonu in videospoti (YouTube se naloži šele ob kliku)
(() => {
  const bar = document.querySelector(".topbar");
  const burger = document.querySelector(".burger");
  const toggle = (open) => {
    bar.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.textContent = open ? "Zapri" : "Meni";
  };
  burger.addEventListener("click", () => toggle(!bar.classList.contains("open")));
  document.getElementById("meni").addEventListener("click", (e) => e.target.closest("a") && toggle(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.classList.contains("open")) { toggle(false); burger.focus(); }
  });

  document.querySelectorAll(".yt").forEach((b) => {
    const img = b.querySelector("img");
    const alt = () => { if (img.dataset.altSrc) { img.src = img.dataset.altSrc; delete img.dataset.altSrc; } };
    // YouTube za manjkajočo veliko sličico vrne sivo nadomestno sliko širine 120 px
    const check = () => { if (img.naturalWidth <= 120) alt(); };
    img.addEventListener("error", alt);
    img.addEventListener("load", check);
    if (img.complete && img.currentSrc) check();
    b.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute("aria-label").replace("Predvajaj videospot ", "");
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.className = "yt";
      b.replaceWith(f);
      f.focus();
    });
  });
})();
