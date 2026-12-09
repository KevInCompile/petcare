/* PetCare · Registro en dos pasos (P02, E04, P25). */
(function (PC) {
  "use strict";
  const { $, $$ } = PC;
  PC.preparar();
  $$("[data-logo]").forEach((a) => a.insertAdjacentHTML("afterbegin", PC.LOGO));
  const form = $("#registro-form"), fm = $("#mascota-form");
  PC.proveedores.categorias().forEach((c) => form.categoria.insertAdjacentHTML("beforeend", `<option value="${c.id}">${PC.esc(c.nombre)}</option>`));

  function alCambiarRol() {
    const prov = form.rol.value === "proveedor";
    $("#campo-categoria").hidden = !prov;
    $("#nombre-label").textContent = prov ? "Nombre del negocio" : "Nombre completo";
    $(".paso2-txt").textContent = prov ? "Tu negocio" : "Tu mascota";
  }
  $$('input[name="rol"]').forEach((r) => r.addEventListener("change", alCambiarRol));

  const reglas = () => { const ok = PC.auth.reglasClave(form.clave.value); $$("#reglas li").forEach((li) => { li.classList.toggle("ok", ok[li.dataset.r]); li.classList.remove("bad"); }); };
  form.clave.addEventListener("input", reglas);
  $$(".toggle-pass").forEach((b) => b.addEventListener("click", () => {
    const i = document.getElementById(b.getAttribute("aria-controls")); const ver = i.type === "password";
    i.type = ver ? "text" : "password"; b.setAttribute("aria-pressed", String(ver));
  }));
  $("#ver-politica").addEventListener("click", () => PC.ui.dialogo({ titulo: "Política de tratamiento de datos", confirmar: "Entendido", cancelar: "Cerrar",
    html: "<p>PetCare usa tu nombre, correo, teléfono y barrio solo para que puedas solicitar o prestar servicios. Compartimos tu nombre y teléfono únicamente con el proveedor al que le envías una solicitud.</p><p>Puedes conocer, actualizar y pedir que se eliminen tus datos en cualquier momento, como lo indica la Ley 1581 de 2012.</p><p class='muted small'>Texto de demostración para el MVP académico.</p>" }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = { rol: form.rol.value, nombre: form.nombre.value, email: form.email.value, telefono: form.telefono.value, barrio: form.barrio.value, categoria: form.categoria.value, clave: form.clave.value, politica: form.politica.checked };
    const r = PC.auth.registrar(d);
    if (!r.ok) {
      const er = { ...r.errores };
      if (er.email === "duplicado") er.email = 'Ya existe una cuenta con este correo. <a href="login.html">¿Quieres iniciar sesión?</a>';
      if (er.clave) $$("#reglas li").forEach((li) => { if (!li.classList.contains("ok")) li.classList.add("bad"); });
      PC.ui.mostrarErrores(form, er);
      return;
    }
    if (d.rol === "proveedor") { location.href = "perfil-negocio.html?nuevo=1"; return; }
    form.hidden = true; fm.hidden = false; fm.nombre.focus();
  });

  fm.addEventListener("submit", (e) => {
    e.preventDefault();
    const u = PC.auth.sesion();
    const r = PC.mascotas.guardar(u.id, { nombre: fm.nombre.value, especie: fm.especie.value, tamano: fm.tamano.value, edad: fm.edad.value, raza: "", observaciones: "" });
    if (!r.ok) { const m = $("#nombre-msg2"); m.hidden = false; m.textContent = Object.values(r.errores)[0]; fm.nombre.closest(".field").classList.add("is-error"); fm.nombre.focus(); return; }
    location.href = "buscar.html";
  });
})(window.PC);
