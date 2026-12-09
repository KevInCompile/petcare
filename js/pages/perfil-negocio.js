/* PetCare · Perfil del negocio, servicios y tarifas por tamaño (P12, M16 · RF2 · HU-02). */
(function (PC) {
  "use strict";
  const { $, esc } = PC;
  const u = PC.iniciar({ rol: "proveedor", activa: "perfil", titulo: "Perfil y servicios" });
  if (!u) return;
  let prov = PC.proveedores.delUsuario(u.id);
  const f = $("#perfil-form");
  PC.proveedores.categorias().forEach((c) => f.categoria.insertAdjacentHTML("beforeend", `<option value="${c.id}">${esc(c.nombre)}</option>`));
  ["nombre", "categoria", "barrio", "direccion", "telefono", "whatsapp", "descripcion"].forEach((k) => (f[k].value = prov[k] || ""));
  const contar = () => ($("#desc-cont").textContent = `${f.descripcion.value.length} / 400`);
  f.descripcion.addEventListener("input", contar); contar();
  $("#ver-ficha").href = `proveedor.html?id=${prov.id}`;

  function estado() {
    prov = PC.db.obtener("proveedores", prov.id);
    const nuevo = PC.param("nuevo");
    $("#estado-perfil").innerHTML = prov.activo
      ? `<div class="alert alert--ok" style="margin-bottom:24px">${PC.ico("i-check")}<div><strong>Tu perfil está publicado</strong>Los dueños te encuentran en la búsqueda. <button type="button" class="btn btn--texto" data-activo="0" style="min-height:0;padding:0">Pausar perfil</button></div></div>`
      : `<div class="alert alert--pendiente" style="margin-bottom:24px">${PC.ico("i-info")}<div><strong>${nuevo ? "¡Bienvenido! Completa tu perfil para empezar a recibir solicitudes" : "Tu perfil no está publicado"}</strong>${prov.servicios.length && prov.direccion ? `Los dueños no te ven en la búsqueda. <button type="button" class="btn btn--texto" data-activo="1" style="min-height:0;padding:0">Publicar perfil</button>` : "Escribe tu dirección, guarda los datos y agrega al menos un servicio con sus tarifas. Al hacerlo, tu perfil se publica solo."}</div></div>`;
  }
  $("#estado-perfil").addEventListener("click", (e) => {
    const b = e.target.closest("[data-activo]"); if (!b) return;
    const r = PC.proveedores.cambiarActivo(prov.id, u.id, b.dataset.activo === "1");
    PC.ui.toast(r.ok ? (b.dataset.activo === "1" ? "Tu perfil está publicado." : "Pausaste tu perfil: ya no apareces en la búsqueda.") : esc(r.error)); estado();
  });

  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(["nombre", "categoria", "barrio", "direccion", "telefono", "whatsapp", "descripcion"].map((k) => [k, f[k].value]));
    const r = PC.proveedores.guardarPerfil(prov.id, u.id, d);
    if (!r.ok) { PC.ui.mostrarErrores(f, r.errores); $("#perfil-status").textContent = ""; return; }
    PC.ui.limpiarErrores(f);
    if (!r.prov.activo && r.prov.servicios.length) PC.proveedores.cambiarActivo(prov.id, u.id, true);
    $("#perfil-status").innerHTML = `<span style="color:var(--color-aceptada-texto);font-weight:600">✓ Guardado</span>`;
    $(".sidebar .cuenta strong").textContent = r.prov.nombre;
    estado();
  });

  function pintarServicios() {
    prov = PC.db.obtener("proveedores", prov.id);
    $("#servicios").innerHTML = prov.servicios.length ? prov.servicios.map((s) => `<tr>
        <td data-label="Servicio"><b>${esc(s.nombre)}</b></td><td data-label="Duración">${s.duracion} min</td>
        <td data-label="Pequeño" class="num">${PC.precio(s.precios.pequeno)}</td><td data-label="Mediano" class="num">${PC.precio(s.precios.mediano)}</td><td data-label="Grande" class="num">${PC.precio(s.precios.grande)}</td>
        <td class="acciones" style="white-space:nowrap"><button type="button" class="icon-btn" data-editar="${s.id}" aria-label="Editar ${esc(s.nombre)}">${PC.ico("i-edit")}</button><button type="button" class="icon-btn" data-borrar="${s.id}" aria-label="Eliminar ${esc(s.nombre)}">${PC.ico("i-trash")}</button></td></tr>`).join("")
      : `<tr><td colspan="6">${PC.comp.vacio({ icono: "i-store", titulo: "Aún no tienes servicios", texto: "Agrega tu primer servicio con su duración y el precio para cada tamaño de mascota." })}</td></tr>`;
  }

  function dialogoServicio(s) {
    s = s || { nombre: "", duracion: 60, precios: { pequeno: "", mediano: "", grande: "" } };
    const durs = [30, 45, 60, 90, 120, 180, 240, 480].filter((d) => d % 30 === 0);
    if (!durs.includes(s.duracion)) durs.push(s.duracion);
    PC.ui.dialogo({
      titulo: s.id ? "Editar servicio" : "Agregar servicio", confirmar: "Guardar servicio",
      html: `<div class="field"><label for="ds-nombre">Nombre del servicio</label><input class="input" id="ds-nombre" name="nombre" value="${esc(s.nombre)}" placeholder="Ej.: Baño y corte"><p class="field-msg field-msg--error" id="nombre-msg" hidden></p></div>
        <div class="field"><label for="ds-dur">Duración</label><select class="input select" id="ds-dur" name="duracion">${durs.sort((a, b) => a - b).map((d) => `<option value="${d}" ${d === s.duracion ? "selected" : ""}>${d} minutos</option>`).join("")}</select><p class="field-help">Ocupa ${"franjas de 30 min"} seguidas en tu agenda.</p><p class="field-msg field-msg--error" id="duracion-msg" hidden></p></div>
        <p class="label">Precio de referencia por tamaño (COP)</p>
        <div class="form-2" style="grid-template-columns:repeat(3,1fr)">${["pequeno", "mediano", "grande"].map((t) => `<div class="field"><label for="ds-${t}">${PC.proveedores.TAMANOS[t][0].toUpperCase() + PC.proveedores.TAMANOS[t].slice(1)}</label><input class="input" id="ds-${t}" name="precio_${t}" type="number" min="1000" step="500" inputmode="numeric" value="${s.precios[t]}"><p class="field-msg field-msg--error" id="precio_${t}-msg" hidden></p></div>`).join("")}</div>`,
      alAbrir: (fm) => fm.nombre.focus(),
      onConfirmar: (fm) => {
        const r = PC.proveedores.guardarServicio(prov.id, u.id, { id: s.id, nombre: fm.nombre.value, duracion: fm.duracion.value, precios: { pequeno: fm.precio_pequeno.value, mediano: fm.precio_mediano.value, grande: fm.precio_grande.value } });
        if (!r.ok) { PC.ui.mostrarErrores(fm, r.errores); return "Revisa los campos marcados."; }
        pintarServicios(); estado(); PC.ui.toast(s.id ? "Guardamos el servicio." : `Agregamos «${esc(r.servicio.nombre)}».`); return true;
      },
    });
  }
  $("#nuevo-servicio").addEventListener("click", () => dialogoServicio());
  $("#servicios").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-editar]"), del = e.target.closest("[data-borrar]");
    if (ed) dialogoServicio(prov.servicios.find((s) => s.id === ed.dataset.editar));
    if (del) {
      const r = PC.proveedores.eliminarServicio(prov.id, u.id, del.dataset.borrar);
      if (!r.ok) return PC.ui.toast(esc(r.error), { ms: 7000 });
      pintarServicios();
      PC.ui.toast(`Eliminaste «${esc(r.eliminado.nombre)}».`, { accion: "Deshacer", ms: 8000, onAccion: () => { PC.proveedores.restaurarServicio(prov.id, u.id, r.eliminado); pintarServicios(); } });
    }
  });
  estado(); pintarServicios();
})(window.PC);
