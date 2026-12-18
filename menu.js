// Menus du haut : un seul ouvert à la fois, fermeture au clic ailleurs et avec Échap.
const menus = [...document.querySelectorAll('details.menu')];
menus.forEach((m) => m.addEventListener('toggle', () => {
  if (m.open) menus.forEach((x) => { if (x !== m) x.open = false; });
}));
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('details.menu')) menus.forEach((m) => { m.open = false; });
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') menus.forEach((m) => { m.open = false; });
});
