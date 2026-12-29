(() => {
  const links = [...document.querySelectorAll("[data-gallery]")];
  const viewer = document.getElementById("viewer");
  if (!viewer || typeof viewer.showModal !== "function") return;
  const image = document.getElementById("viewer-image");
  const label = document.getElementById("viewer-label");
  const count = document.getElementById("viewer-count");
  let index = 0;
  function show(i) {
    index = (i + links.length) % links.length;
    const link = links[index];
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    label.textContent = link.dataset.gallery;
    count.textContent = (index + 1) + " / " + links.length;
  }
  links.forEach((link, i) => link.addEventListener("click", e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.querySelectorAll("[data-dir]").forEach(b =>
    b.addEventListener("click", () => show(index + Number(b.dataset.dir))));
  viewer.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); show(index + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  viewer.addEventListener("click", e => { if(e.target === viewer) viewer.close(); });
})();

(() => {
  const videos = [...document.querySelectorAll("video.loop")];
  if (!videos.length) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  const choices = new Map();
  const sync = () => {
    for (const video of videos) {
      const enabled = choices.get(video) ?? !reduced.matches;
      video.setAttribute("aria-pressed", String(enabled));
      if (enabled && !document.hidden && visible.has(video)) {
        video.muted = true;
        video.play().catch(() => { video.controls = true; });
      } else video.pause();
    }
  };
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, {threshold: .15});
  videos.forEach(video => {
    video.tabIndex = 0;
    video.setAttribute("role", "button");
    video.setAttribute("aria-label", "Play or pause: " + video.getAttribute("aria-label"));
    const toggle = () => {
      choices.set(video, !(choices.get(video) ?? !reduced.matches));
      sync();
    };
    video.addEventListener("click", () => { if (!video.controls) toggle(); });
    video.addEventListener("keydown", event => {
      if (!video.controls && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        toggle();
      }
    });
    observer.observe(video);
  });
  reduced.addEventListener("change", () => { choices.clear(); sync(); });
  document.addEventListener("visibilitychange", sync);
  sync();
})();
