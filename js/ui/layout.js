/* PetCare · Layouts genéricos de la Actividad 2:
   L2 (dueño): barra superior con «Buscar» y «Mis solicitudes»; en el celular, barra inferior.
   L3 (proveedor): menú lateral; en el celular, barra inferior.
   También tiene la campana de notificaciones, avisos (toast), diálogos y ayudas para errores de formulario. */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const ico = (id, t = 20) => `<svg width="${t}" height="${t}" aria-hidden="true"><use href="#${id}"/></svg>`;
  PC.ico = ico;
  const LOGO = '<svg viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="#0F766E"/><g fill="#fff"><ellipse cx="14" cy="17.5" rx="6.2" ry="5"/><circle cx="7.8" cy="11.5" r="2.2"/><circle cx="11.8" cy="8" r="2.2"/><circle cx="16.2" cy="8" r="2.2"/><circle cx="20.2" cy="11.5" r="2.2"/></g></svg>';
  PC.LOGO = LOGO;

  function campana(u) {
    const n = PC.notificaciones.noLeidas(u.id);
    return `<div class="notif">
      <button type="button" class="icon-btn" id="btn-notif" aria-expanded="false" aria-controls="notif-panel" aria-label="Notificaciones${n ? `, ${n} sin leer` : ""}">${ico("i-bell", 22)}${n ? '<span class="dot"></span>' : ""}</button>
      <div class="notif-panel" id="notif-panel" hidden role="region" aria-label="Notificaciones"></div></div>`;
  }
  function pintarNotificaciones(u) {
    const lista = PC.notificaciones.deUsuario(u.id).slice(0, 12);
    $("#notif-panel").innerHTML = `<header><h2>Notificaciones</h2></header>` + (lista.length
      ? `<ul>${lista.map((n) => `<li class="${n.leida ? "" : "nueva"}"><a href="${esc(n.link || "#")}">${esc(n.texto)}</a><small>${PC.hace(n.fecha)}</small></li>`).join("")}</ul>`
      : `<p class="muted notif-vacio">No tienes notificaciones todavía. Aquí te avisamos cada cambio en tus solicitudes.</p>`);
  }
  function activarCampana(u) {
    const b = $("#btn-notif"), panel = $("#notif-panel");
    if (!b) return;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const abrir = panel.hidden;
      if (abrir) pintarNotificaciones(u);
      panel.hidden = !abrir; b.setAttribute("aria-expanded", String(abrir));
      if (abrir) { PC.notificaciones.marcarLeidas(u.id); b.querySelector(".dot")?.remove(); b.setAttribute("aria-label", "Notificaciones"); }
    });
    document.addEventListener("click", (e) => { if (!panel.hidden && !panel.contains(e.target)) { panel.hidden = true; b.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; b.setAttribute("aria-expanded", "false"); b.focus(); } });
  }

  function layoutDueno(u, activa) {
    const main = $("main");
    const nav = [["buscar", "buscar.html", "Buscar", "i-search"], ["solicitudes", "mis-solicitudes.html", "Mis solicitudes", "i-inbox"]];
    const pend = PC.solicitudes.delDueno(u.id).filter((s) => PC.solicitudes.estadoVisible(s, "dueno") === "propuesta").length;
    document.body.classList.add("l2");
    main.insertAdjacentHTML("beforebegin", `<a class="skip" href="#main">Saltar al contenido</a>
      <header class="topnav"><div class="topnav__in">
        <a class="logo" href="buscar.html">${LOGO}PetCare</a>
        <nav aria-label="Principal"><ul class="topnav__links">${nav.map(([k, h, t]) => `<li><a href="${h}" ${k === activa ? 'aria-current="page"' : ""}>${t}${k === "solicitudes" && pend ? ` <span class="count-pill" title="Propuestas por responder">${pend}</span>` : ""}</a></li>`).join("")}</ul></nav>
        <div class="topnav__acc">
          <button type="button" class="icon-btn" id="tour-btn" aria-label="Ayuda: repetir la visita guiada">${ico("i-help", 22)}</button>
          ${campana(u)}
          <a class="cuenta-link" href="mi-cuenta.html" ${activa === "cuenta" ? 'aria-current="page"' : ""}><span class="avatar">${esc(PC.iniciales(u.nombre))}</span><span class="cuenta-link__txt">Mi cuenta</span></a>
        </div></div></header>`);
    main.id = "main";
    main.insertAdjacentHTML("afterend", `<nav class="bottom-nav bottom-nav--3" aria-label="Principal (móvil)">
        <a href="buscar.html" ${activa === "buscar" ? 'aria-current="page"' : ""}>${ico("i-search")}Buscar</a>
        <a href="mis-solicitudes.html" ${activa === "solicitudes" ? 'aria-current="page"' : ""}>${ico("i-inbox")}Solicitudes</a>
        <a href="mi-cuenta.html" ${activa === "cuenta" ? 'aria-current="page"' : ""}>${ico("i-user")}Cuenta</a></nav>
      ${pieDemo()}`);
    activarCampana(u);
  }

  function layoutProveedor(u, activa, titulo) {
    const main = $("main");
    const prov = PC.proveedores.delUsuario(u.id);
    const pend = prov ? PC.solicitudes.delProveedor(prov.id).filter((s) => s.estado === "pendiente").length : 0;
    const nav = [["panel", "panel.html", "Panel", "i-grid"], ["perfil", "perfil-negocio.html", "Perfil y servicios", "i-store"], ["horario", "horario.html", "Horario y cupos", "i-calendar"], ["reportes", "reportes.html", "Reportes", "i-chart"]];
    const wrap = document.createElement("div"); wrap.className = "app";
    wrap.innerHTML = `<aside class="sidebar" aria-label="Menú del proveedor">
        <a class="logo" href="panel.html">${LOGO}PetCare</a>
        <div class="cuenta"><strong>${esc(prov ? prov.nombre : u.nombre)}</strong><small>Cuenta de proveedor</small></div>
        <nav aria-label="Secciones"><ul class="nav">${nav.map(([k, h, t, i]) => `<li><a href="${h}" ${k === activa ? 'aria-current="page"' : ""}>${ico(i)}${t}${k === "panel" && pend ? `<span class="count" aria-label="${pend} por responder">${pend}</span>` : ""}</a></li>`).join("")}</ul></nav>
        <button type="button" class="btn btn--texto salir" data-salir>${ico("i-logout")}Cerrar sesión</button>
      </aside><div><header class="topbar"><h1 class="topbar__titulo">${esc(titulo || "")}</h1><div class="acciones">
        <button type="button" class="icon-btn" id="tour-btn" aria-label="Ayuda: repetir la visita guiada">${ico("i-help", 22)}</button>
        ${campana(u)}<button type="button" class="icon-btn salir-movil" data-salir aria-label="Cerrar sesión">${ico("i-logout", 22)}</button><span class="avatar" title="${esc(u.nombre)}">${esc(PC.iniciales(prov ? prov.nombre : u.nombre))}</span></div></header></div>`;
    main.replaceWith(wrap);
    main.classList.add("content"); main.id = "main";
    wrap.lastElementChild.appendChild(main);
    main.insertAdjacentHTML("afterend", pieDemo());
    document.body.insertAdjacentHTML("beforeend", `<nav class="bottom-nav" aria-label="Menú del proveedor (móvil)">${nav.map(([k, h, t, i]) => `<a href="${h}" ${k === activa ? 'aria-current="page"' : ""}>${ico(i)}${t.split(" ")[0]}</a>`).join("")}</nav>`);
    $$("[data-salir]").forEach((b) => b.addEventListener("click", PC.auth.salir));
    activarCampana(u);
  }

  function pieDemo() {
    return `<footer class="pie-demo"><p>PetCare · MVP académico · Análisis y Diseño de Sistemas · Corporación Universitaria Iberoamericana. Los negocios, personas y reseñas son datos ficticios de demostración.</p>
      <button type="button" class="btn btn--texto" data-reiniciar>Restablecer datos de demostración</button></footer>`;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-reiniciar]")) {
      PC.ui.dialogo({ titulo: "¿Restablecer los datos de demostración?", html: "<p>Se borran las cuentas, mascotas y solicitudes creadas en este navegador y se cargan otra vez los datos de ejemplo. Tendrás que iniciar sesión de nuevo.</p>", confirmar: "Restablecer", peligro: true,
        onConfirmar: () => { PC.db.reiniciar(); location.href = "login.html"; return true; } });
    }
  });

  /* ---------- Avisos y diálogos ---------- */
  let toastTimer;
  function toast(texto, opciones = {}) {
    let t = $("#toast");
    if (!t) { document.body.insertAdjacentHTML("beforeend", '<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>'); t = $("#toast"); }
    clearTimeout(toastTimer);
    t.innerHTML = `<p>${texto}${opciones.sub ? `<small>${opciones.sub}</small>` : ""}</p>${opciones.accion ? `<button type="button">${esc(opciones.accion)}</button>` : ""}`;
    t.hidden = false;
    if (opciones.accion) t.querySelector("button").addEventListener("click", () => { t.hidden = true; opciones.onAccion && opciones.onAccion(); });
    toastTimer = setTimeout(() => { t.hidden = true; }, opciones.ms || 5000);
  }

  function dialogo({ titulo, html, confirmar = "Confirmar", cancelar = "Volver", peligro = false, onConfirmar, alAbrir }) {
    const d = document.createElement("dialog");
    d.className = "dialogo";
    d.innerHTML = `<form method="dialog" novalidate><h2>${esc(titulo)}</h2><div class="dialogo__cuerpo">${html}</div>
      <p class="field-msg field-msg--error dialogo__error" role="alert" hidden></p>
      <div class="dialogo__acciones"><button type="button" class="btn btn--secundario" value="cancelar">${esc(cancelar)}</button>
      <button type="submit" class="btn ${peligro ? "btn--peligro" : "btn--primario"}" value="ok">${esc(confirmar)}</button></div></form>`;
    document.body.appendChild(d);
    const form = d.querySelector("form");
    d.querySelector('[value="cancelar"]').addEventListener("click", () => d.close());
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const r = onConfirmar ? onConfirmar(form) : true;
      if (r === true || r === undefined) d.close();
      else { const er = d.querySelector(".dialogo__error"); er.hidden = false; er.textContent = r; }
    });
    d.addEventListener("close", () => d.remove());
    d.showModal();
    alAbrir && alAbrir(form);
    return d;
  }

  /* ---------- Errores de formulario (mensaje debajo del campo, como en el UI Kit) ---------- */
  function limpiarErrores(form) {
    $$(".field.is-error", form).forEach((f) => f.classList.remove("is-error"));
    $$(".field-msg--error", form).forEach((m) => { if (!m.classList.contains("keep")) { m.hidden = true; m.textContent = ""; } });
    $$("[aria-invalid]", form).forEach((i) => i.removeAttribute("aria-invalid"));
  }
  function mostrarErrores(form, errores) {
    limpiarErrores(form);
    let primero = null;
    Object.entries(errores).forEach(([campo, msg]) => {
      const msgEl = $(`#${campo}-msg`, form);
      const input = form.elements[campo] instanceof RadioNodeList ? form.elements[campo][0] : form.elements[campo];
      if (msgEl) { msgEl.hidden = false; msgEl.innerHTML = `${ico("i-alert", 16)}<span>${msg}</span>`; }
      const field = (input && input.closest && input.closest(".field")) || (msgEl && msgEl.closest(".field"));
      field && field.classList.add("is-error");
      if (input && input.setAttribute) input.setAttribute("aria-invalid", "true");
      if (!primero) primero = input && input.focus ? input : msgEl;
    });
    primero && primero.focus && primero.focus();
  }

  PC.ui = { layoutDueno, layoutProveedor, toast, dialogo, limpiarErrores, mostrarErrores, ico };
})(window.PC);
/* «Volver»: si se llegó desde la búsqueda, regresa con los filtros que tenía */
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-volver]");
  if (a && document.referrer.includes("buscar.html")) { e.preventDefault(); history.back(); }
});
