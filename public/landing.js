const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

function closeMenu() {
  siteNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Buka menu");
}

menuToggle.addEventListener("click", () => {
  const open = siteNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
});
siteNav.addEventListener("click", event => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && siteNav.classList.contains("open")) {
    closeMenu();
    menuToggle.focus();
  }
});

const featureTabs = Array.from(document.querySelectorAll(".feature-tab"));
const featurePanels = Array.from(document.querySelectorAll(".feature-panel"));

function activateTab(tab, focus = false) {
  for (const item of featureTabs) {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
  }
  for (const panel of featurePanels) {
    panel.hidden = panel.id !== tab.getAttribute("aria-controls");
  }
  if (focus) tab.focus();
}

for (const tab of featureTabs) {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", event => {
    const current = featureTabs.indexOf(tab);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % featureTabs.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + featureTabs.length) % featureTabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = featureTabs.length - 1;
    else return;
    event.preventDefault();
    activateTab(featureTabs[next], true);
  });
}
