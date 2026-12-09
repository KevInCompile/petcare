/* PetCare · Horario semanal, capacidad por franja y días cerrados (P13, E14 · RF3 · HU-02 criterios 4 y 5). */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const u = PC.iniciar({ rol: "proveedor", activa: "horario", titulo: "Horario y cupos" });
  if (!u) return;
  let prov = PC.proveedores.delUsuario(u.id);
  let cerrados = [...(prov.diasCerrados || [])];
  const f = $("#horario-form");
  const ORDEN = [1, 2, 3, 4, 5, 6, 0];
  $("#dias").innerHTML = ORDEN.map((d) => {
    const h = prov.horario[d];
    return `<tr><td><b>${PC.DIAS[d]}</b></td><td><label class="check"><input type="checkbox" data-abre-dia="${d}" ${h ? "checked" : ""}><span>Atiende</span></label></td>
      <td><label class="sr-only" for="a${d}">Abre el ${PC.DIAS[d]}</label><input class="input" type="time" step="1800" id="a${d}" data-a="${d}" value="${h ? h.abre : "08:00"}" ${h ? "" : "disabled"}></td>
      <td><label class="sr-only" for="c${d}">Cierra el ${PC.DIAS[d]}</label><input class="input" type="time" step="1800" id="c${d}" data-c="${d}" value="${h ? h.cierra : "17:00"}" ${h ? "" : "disabled"}></td></tr>`;
  }).join("");
  f.capacidad.value = prov.capacidad;

  const leer = () => {
    const horario = [0, 1, 2, 3, 4, 5, 6].map((d) => ($(`[data-abre-dia="${d}"]`).checked ? { abre: $(`[data-a="${d}"]`).value, cierra: $(`[data-c="${d}"]`).value } : null));
    return { horario, capacidad: f.capacidad.value };
  };
  function preview() {
    const { horario, capacidad } = leer();
    const temp = { ...prov, horario, capacidad: Number(capacidad) || 1, diasCerrados: cerrados };
    $("#preview").innerHTML = PC.comp.tira(PC.cupos.proximosDias(temp, PC.cupos.duracionMinima(temp)), { compacta: false }) + PC.comp.leyenda();
  }
  function pintarCerrados() {
    $("#cerrados").innerHTML = cerrados.length ? cerrados.sort().map((c) => `<li><button type="button" class="chip" data-quitar="${c}" aria-label="Quitar ${PC.fechaLarga(c + "T00:00")}">${PC.fechaCorta(c + "T00:00")} ✕</button></li>`).join("") : '<li class="small muted">No tienes días especiales cerrados.</li>';
  }
  f.addEventListener("change", (e) => {
    const d = e.target.dataset.abreDia;
    if (d !== undefined) { $(`[data-a="${d}"]`).disabled = !e.target.checked; $(`[data-c="${d}"]`).disabled = !e.target.checked; }
    preview();
  });
  f.capacidad.addEventListener("input", preview);
  $("#cerrados").addEventListener("click", (e) => { const b = e.target.closest("[data-quitar]"); if (b) { cerrados = cerrados.filter((c) => c !== b.dataset.quitar); pintarCerrados(); preview(); } });

  // Citas aceptadas que quedarían por fuera si se cierra un día (RN9)
  const citasEn = (clave) => PC.solicitudes.delProveedor(prov.id).filter((s) => ["aceptada", "pendiente"].includes(s.estado) && PC.claveDia(s.inicio) === clave);
  $("#agregar-cerrado").addEventListener("click", () => {
    const v = $("#cerrado-fecha").value;
    if (!v) return PC.ui.toast("Elige una fecha.");
    if (v < PC.claveDia(new Date())) return PC.ui.toast("Elige una fecha de hoy en adelante.");
    if (cerrados.includes(v)) return;
    const citas = citasEn(v);
    if (citas.length) {   // E14
      PC.ui.dialogo({ titulo: `El ${PC.fechaLarga(v + "T00:00")} tienes ${citas.length} ${citas.length === 1 ? "cita o solicitud" : "citas o solicitudes"}`, confirmar: "Cerrar el día igual", cancelar: "No cerrar",
        html: `<p>Si cierras el día, estas citas se mantienen y tendrás que atenderlas o cancelarlas una por una desde el panel:</p><ul>${citas.map((s) => `<li>${PC.hora(s.inicio)} · ${esc(s.contactoNombre)} (${s.estado})</li>`).join("")}</ul><p class="small muted">Solo dejarás de recibir solicitudes nuevas para ese día.</p>`,
        onConfirmar: () => { cerrados.push(v); pintarCerrados(); preview(); return true; } });
      return;
    }
    cerrados.push(v); pintarCerrados(); preview();
  });

  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const { horario, capacidad } = leer();
    const r = PC.proveedores.guardarHorario(prov.id, u.id, horario, capacidad, cerrados);
    const msg = $("#horario-msg");
    if (!r.ok) { msg.hidden = false; msg.innerHTML = PC.ico("i-alert", 16) + esc(r.error); $("#horario-status").textContent = ""; return; }
    msg.hidden = true; prov = PC.db.obtener("proveedores", prov.id);
    $("#horario-status").innerHTML = `<span style="color:var(--color-aceptada-texto);font-weight:600">✓ Horario guardado</span>`;
  });
  pintarCerrados(); preview();
})(window.PC);
