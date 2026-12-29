(function () {
  var el = document.querySelector('[data-opening]');
  if (!el) return;
  // Le bouton invite au geste ; toucher ailleurs embarque aussi.
  el.addEventListener('click', function () {
    if (window.openInvitation) window.openInvitation();
  });
  // Clavier et lecteur d'écran partent de la fenêtre, sans cadre sur le bouton.
  try { el.focus({ preventScroll: true }); } catch (e) {}
})();
