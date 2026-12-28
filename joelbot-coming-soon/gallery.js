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
  const toggle = document.getElementById("motion-toggle");
  if (!videos.length || !toggle) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = !reduced.matches;
  const visible = new Set();
  const sync = () => {
    toggle.textContent = enabled ? "Pause animations" : "Play animations";
    for (const video of videos) {
      if (enabled && !document.hidden && visible.has(video)) {
        video.muted = true;
        video.play().catch(() => { video.controls = true; });
      } else video.pause();
    }
  };
  toggle.hidden = false;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if(entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, {threshold: .15});
  videos.forEach(video => observer.observe(video));
  toggle.addEventListener("click", () => { enabled = !enabled; sync(); });
  reduced.addEventListener("change", event => { enabled = !event.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  sync();
})();
