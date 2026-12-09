/* PetCare · Inicio de sesión (P01, E09, E10). */
(function (PC) {
  "use strict";
  const { $, $$ } = PC;
  PC.preparar();
  $$("[data-logo]").forEach((a) => a.insertAdjacentHTML("afterbegin", PC.LOGO));
  const yaDentro = PC.auth.sesion();
  if (yaDentro) { location.replace(PC.auth.inicioDe(yaDentro)); return; }

  const form = $("#login-form"), alerta = $("#login-alert");
  const aviso = (tipo, titulo, texto) => { alerta.innerHTML = `<div class="alert alert--${tipo}">${PC.ico(tipo === "error" ? "i-alert" : "i-info")}<div><strong>${titulo}</strong>${texto}</div></div>`; };

  if (PC.db.get("sesionExpirada")) {   // E10
    aviso("info", "Tu sesión se cerró por inactividad", "Ingresa de nuevo y te llevamos a donde estabas. Si estabas llenando una solicitud, lo que escribiste sigue guardado.");
    PC.db.quitar("sesionExpirada");
  }

  $$(".toggle-pass").forEach((b) => b.addEventListener("click", () => {
    const i = document.getElementById(b.getAttribute("aria-controls"));
    const ver = i.type === "password"; i.type = ver ? "text" : "password";
    b.setAttribute("aria-pressed", String(ver)); b.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
  }));
  $$("[data-demo]").forEach((b) => b.addEventListener("click", () => { form.email.value = b.dataset.demo; form.clave.value = "petcare123"; form.clave.focus(); }));
  $("#olvide").addEventListener("click", () => PC.ui.dialogo({
    titulo: "Recuperar contraseña", confirmar: "Entendido", cancelar: "Cerrar",
    html: "<p>En la versión final te enviaremos un enlace a tu correo para crear una contraseña nueva (RF1).</p><p class='muted'>Este MVP funciona sin servidor de correo, así que esa parte todavía no está activa. Para la demostración usa las cuentas de prueba o restablece los datos desde el pie de página.</p>",
  }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const errores = {};
    if (!PC.auth.RE_CORREO.test(form.email.value.trim())) errores.email = "Escribe tu correo, por ejemplo nombre@correo.com.";
    if (!form.clave.value) errores.clave = "Escribe tu contraseña.";
    if (Object.keys(errores).length) { PC.ui.mostrarErrores(form, errores); return; }
    PC.ui.limpiarErrores(form);
    const r = PC.auth.login(form.email.value, form.clave.value);
    if (!r.ok) { aviso("error", r.bloqueado ? "Acceso bloqueado temporalmente" : "No pudimos iniciar sesión", r.mensaje); form.clave.value = ""; form.clave.focus(); return; }
    const volver = PC.param("volver");
    location.href = volver && /^[a-z-]+\.html/.test(volver) ? volver : PC.auth.inicioDe(r.usuario);
  });
})(window.PC);
