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
