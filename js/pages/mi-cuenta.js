/* PetCare · Mi cuenta del dueño: mascotas (RF13, HU-09), datos de contacto y seguridad (P09, P30). */
(function (PC) {
  "use strict";
  const { $, esc } = PC;
  let u = PC.iniciar({ rol: "dueno", activa: "cuenta" });
  if (!u) return;

  function pintarMascotas() {
    const ms = PC.mascotas.delDueno(u.id);
    $("#mascotas").innerHTML = ms.length ? ms.map((m) => `<li class="sol" style="grid-template-columns:auto 1fr auto;align-items:center">
        <span class="avatar" style="width:44px;height:44px">${PC.ico("i-paw", 22)}</span>
        <div><h3 style="font:700 16px/22px var(--fuente-texto)">${esc(m.nombre)}</h3><p class="small muted">${esc(m.especie)} · ${PC.proveedores.TAMANOS[m.tamano]} (${PC.proveedores.TAMANOS_DETALLE[m.tamano]})${m.edad !== "" ? ` · ${m.edad} ${m.edad === 1 ? "año" : "años"}` : ""}${m.raza ? " · " + esc(m.raza) : ""}</p>${m.observaciones ? `<p class="small" style="margin-top:4px">${esc(m.observaciones)}</p>` : ""}</div>
        <div style="display:flex;gap:4px"><button type="button" class="icon-btn" data-editar="${m.id}" aria-label="Editar a ${esc(m.nombre)}">${PC.ico("i-edit")}</button><button type="button" class="icon-btn" data-borrar="${m.id}" aria-label="Eliminar a ${esc(m.nombre)}">${PC.ico("i-trash")}</button></div></li>`).join("")
      : `<li>${PC.comp.vacio({ titulo: "Aún no registras mascotas", texto: "Agrégala para ver el precio exacto según su tamaño y poder solicitar servicios." })}</li>`;
  }

  function dialogoMascota(m) {
    m = m || { nombre: "", especie: "Perro", tamano: "", edad: "", raza: "", observaciones: "" };
    const opt = (v, t, sel) => `<option value="${v}" ${v === sel ? "selected" : ""}>${t}</option>`;
    PC.ui.dialogo({
      titulo: m.id ? `Editar a ${m.nombre}` : "Agregar mascota", confirmar: "Guardar",
      html: `<div class="field"><label for="dm-nombre">Nombre *</label><input class="input" id="dm-nombre" name="nombre" value="${esc(m.nombre)}"></div>
        <div class="form-2"><div class="field"><label for="dm-especie">Especie *</label><select class="input select" id="dm-especie" name="especie">${PC.mascotas.ESPECIES.map((e) => opt(e, e, m.especie)).join("")}</select></div>
        <div class="field"><label for="dm-tamano">Tamaño *</label><select class="input select" id="dm-tamano" name="tamano">${opt("", "Elige", m.tamano)}${opt("pequeno", "Pequeño (hasta 10 kg)", m.tamano)}${opt("mediano", "Mediano (10 a 25 kg)", m.tamano)}${opt("grande", "Grande (más de 25 kg)", m.tamano)}</select></div>
        <div class="field"><label for="dm-edad">Edad en años</label><input class="input" id="dm-edad" name="edad" type="number" min="0" max="30" value="${esc(m.edad)}"></div>
        <div class="field"><label for="dm-raza">Raza</label><input class="input" id="dm-raza" name="raza" value="${esc(m.raza)}"></div></div>
        <div class="field"><label for="dm-obs">Observaciones para los proveedores</label><textarea class="input" id="dm-obs" name="observaciones" maxlength="200">${esc(m.observaciones)}</textarea></div>
        <p class="small muted">* Obligatorio. El tamaño define el precio de referencia.</p>`,
      alAbrir: (f) => f.nombre.focus(),
      onConfirmar: (f) => {
        const r = PC.mascotas.guardar(u.id, { id: m.id, nombre: f.nombre.value, especie: f.especie.value, tamano: f.tamano.value, edad: f.edad.value, raza: f.raza.value, observaciones: f.observaciones.value });
        if (!r.ok) return Object.values(r.errores)[0];
        pintarMascotas(); PC.ui.toast(m.id ? "Guardamos los cambios." : `Agregamos a ${esc(r.mascota.nombre)}.`); return true;
      },
    });
  }

  $("#mascotas").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-editar]"), del = e.target.closest("[data-borrar]");
    if (ed) dialogoMascota(PC.db.obtener("mascotas", ed.dataset.editar));
    if (del) {
      const m = PC.db.obtener("mascotas", del.dataset.borrar);
      PC.ui.dialogo({ titulo: `¿Eliminar a ${m.nombre}?`, confirmar: "Eliminar", peligro: true, html: "<p>Se borra de tu cuenta. Las solicitudes pasadas se conservan.</p>",
        onConfirmar: () => { const r = PC.mascotas.eliminar(u.id, m.id); if (!r.ok) return r.error; pintarMascotas(); return true; } });
    }
  });
  $("#nueva-mascota").addEventListener("click", () => dialogoMascota());
  if (PC.param("nueva")) dialogoMascota();

  const f = $("#datos-form");
  f.nombre.value = u.nombre; f.telefono.value = u.telefono; f.barrio.value = u.barrio || "";
  $("#d-email").textContent = `Correo: ${u.email}`;
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const er = {};
    if (f.nombre.value.trim().length < 3) er.nombre = "Escribe tu nombre completo.";
    if (!PC.auth.telefonoValido(f.telefono.value)) er.telefono = "Escribe un teléfono de 7 a 10 dígitos.";
    if (!f.barrio.value.trim()) er.barrio = "Escribe tu barrio.";
    if (Object.keys(er).length) return PC.ui.mostrarErrores(f, er);
    PC.ui.limpiarErrores(f);
    u = PC.db.actualizar("usuarios", u.id, { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), barrio: f.barrio.value.trim() });
    PC.ui.toast("Guardamos tus datos.");
  });
  $("#salir").addEventListener("click", PC.auth.salir);
  $("#cambiar-clave").addEventListener("click", () => PC.ui.dialogo({
    titulo: "Cambiar contraseña", confirmar: "Cambiar",
    html: `<div class="field"><label for="cc-a">Contraseña actual</label><input class="input" id="cc-a" name="actual" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="cc-n">Contraseña nueva</label><input class="input" id="cc-n" name="nueva" type="password" autocomplete="new-password"><p class="field-help">Mínimo 8 caracteres, con letras y números.</p></div>`,
    onConfirmar: (fm) => { const r = PC.auth.cambiarClave(PC.db.obtener("usuarios", u.id), fm.actual.value, fm.nueva.value); if (!r.ok) return r.error; PC.ui.toast("Cambiamos tu contraseña."); return true; },
  }));
  pintarMascotas();
})(window.PC);
