/* PetCare · Visita guiada del primer ingreso (RF20, HU-14) con Driver.js 1.3.1 (licencia MIT, copia local).
   Se adaptó la de la maquetación de la Actividad 2 para usarla con los dos roles:
   bienvenida + 3 pasos, se puede saltar y se repite con el botón de ayuda (?). */
(function (PC) {
  "use strict";
  PC.tour = function (u, pasosFn) {
    const btn = document.getElementById("tour-btn");
    if (!window.driver || !window.driver.js) { btn && (btn.hidden = true); return; }
    const visible = (el) => !!el && el.getClientRects().length > 0;
    let tour = null;
    function alPintar(pop, { state }) {
      const i = state.activeIndex || 0, total = state.config?.steps?.length - 1 || 3;
      pop.closeButton.textContent = "Saltar recorrido";
      pop.progress.textContent = i > 0 ? `Paso ${i} de ${total}` : "";
      pop.progress.style.display = i > 0 ? "block" : "none";
      pop.wrapper.setAttribute("role", "dialog");
      requestAnimationFrame(() => pop.nextButton.focus({ preventScroll: true }));
    }
    function iniciar() {
      if (tour && tour.isActive()) return;
      const pasos = pasosFn().filter((p, i) => i === 0 || visible(p.element));
      tour = window.driver.js.driver({
        steps: pasos, overlayColor: "#1F2937", overlayOpacity: 0.65, stagePadding: 8, stageRadius: 12, popoverOffset: 12,
        showButtons: ["next", "previous", "close"], nextBtnText: "Siguiente", prevBtnText: "Anterior", doneBtnText: "Listo",
        popoverClass: "petcare-tour", onPopoverRender: alPintar,
        onDestroyed: () => { PC.db.actualizar("usuarios", u.id, { tourVisto: true }); btn && btn.focus(); },
      });
      tour.drive();
    }
    btn && btn.addEventListener("click", iniciar);
    if (!u.tourVisto && !navigator.webdriver) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(iniciar, 400));
  };
})(window.PC);
