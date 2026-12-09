/* PetCare · Seguimiento de solicitudes del dueño (P08, P17, P19, P20, E07, E08, E11 · RF8, RF14, RF15, RF17). */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const u = PC.iniciar({ rol: "dueno", activa: "solicitudes" });
  if (!u) return;
  const S = PC.solicitudes;
  const FILTROS = [["todas", "Todas", null], ["activas", "Activas", ["pendiente", "propuesta", "aceptada"]], ["pendiente", "Pendientes", ["pendiente", "propuesta"]], ["aceptada", "Aceptadas", ["aceptada"]], ["finalizadas", "Finalizadas", ["completada", "rechazada", "cancelada", "expirada"]]];
  let filtro = PC.param("filtro") || "activas";

  function pintarFiltros(todas) {
    $("#filtros").innerHTML = FILTROS.map(([k, t, est]) => {
      const n = est ? todas.filter((s) => est.includes(S.estadoVisible(s, "dueno"))).length : todas.length;
      return `<button type="button" class="chip" data-filtro="${k}" aria-pressed="${k === filtro}">${t} (${n})</button>`;
    }).join("");
    $$("[data-filtro]").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.filtro; pintar(); }));
  }

  function tarjeta(s) {
    const { prov, servicio, mascota } = S.enriquecer(s);
    const est = S.estadoVisible(s, "dueno");
    const vence = est === "pendiente" ? S.venceEl(s.deshacerHasta ? { ...s, estado: "pendiente" } : s) : est === "propuesta" ? S.venceEl(s) : null;
    let extra = "", acciones = "";
    const otra = `solicitar.html?id=${prov.id}&servicio=${s.servicioId}${mascota ? "&mascota=" + mascota.id : ""}`;
    if (est === "pendiente") {
      extra = `${S.ESTADOS.pendiente.dueno} <b>Vence: ${PC.fechaCorta(vence)}, ${PC.hora(vence)}</b>`;
      acciones = `<button type="button" class="btn btn--peligro" data-accion="cancelar" data-id="${s.id}">Cancelar solicitud</button>`;
    } else if (est === "propuesta") {
      extra = `<b>${esc(prov.nombre)} no puede a las ${PC.hora(s.inicio)}</b> (${esc(s.motivo)}) y te propone <b>${PC.fechaLarga(s.propuesta.inicio)} a las ${PC.hora(s.propuesta.inicio)}</b> Responde antes del ${PC.fechaCorta(vence)}, ${PC.hora(vence)}`;
      acciones = `<button type="button" class="btn btn--texto" data-accion="descartar" data-id="${s.id}">Descartar</button><a class="btn btn--secundario" href="${otra}" data-accion="otra" data-id="${s.id}">Elegir otra hora</a><button type="button" class="btn btn--primario" data-accion="aceptar-propuesta" data-id="${s.id}">Aceptar nueva hora</button>`;
    } else if (est === "aceptada") {
      extra = S.ESTADOS.aceptada.dueno + (s.inicioOriginal ? ` Aceptaste la nueva hora propuesta.` : "");
      const wa = prov.whatsapp ? `https://wa.me/57${prov.whatsapp.replace(/\D/g, "")}` : "";
      acciones = `${wa ? `<a class="btn btn--texto" href="${wa}" target="_blank" rel="noopener">${PC.ico("i-message", 18)}WhatsApp</a>` : ""}<button type="button" class="btn btn--peligro" data-accion="cancelar" data-id="${s.id}">Cancelar cita</button>`;
    } else if (est === "rechazada") {
      extra = `${S.ESTADOS.rechazada.dueno} <b>Motivo: ${esc(s.motivo)}.</b>`;
      acciones = `<a class="btn btn--secundario" href="buscar.html?categoria=${prov.categoria}">Buscar otra opción</a>`;
    } else if (est === "expirada") {
      extra = S.ESTADOS.expirada.dueno;
      acciones = `<a class="btn btn--secundario" href="${otra}">Solicitar de nuevo</a>`;
    } else if (est === "cancelada") {
      extra = s.canceladaPor === "proveedor" ? `<b>${esc(prov.nombre)} canceló la cita.</b> Motivo: ${esc(s.motivo)}. Puedes pedir otra hora.` : `Cancelaste esta solicitud${s.motivo ? ` (motivo: ${esc(s.motivo)})` : ""}. El cupo quedó libre.`;
      acciones = s.canceladaPor === "proveedor" ? `<a class="btn btn--secundario" href="${otra}">Pedir otra hora</a>` : "";
    } else if (est === "completada") {
      extra = s.resena ? `Calificaste este servicio con ${"★".repeat(s.resena.estrellas)} <span class="sr-only">${s.resena.estrellas} de 5</span>. ¡Gracias!` : S.ESTADOS.completada.dueno;
      acciones = `${s.resena ? "" : `<button type="button" class="btn btn--primario" data-accion="calificar" data-id="${s.id}">${PC.ico("i-star", 18)}Calificar</button>`}<a class="btn btn--secundario" href="${otra}">Solicitar de nuevo</a>`;
    }
    const inicio = est === "propuesta" ? s.inicio : s.inicio;
    return `<li class="sol" id="${s.id}">
      <div><div class="sol__titulo"><h3>${esc(prov.nombre)}</h3>${PC.comp.badge(est)}</div>
        <p class="sol__meta"><span>${esc(servicio.nombre)} · ${esc(mascota ? mascota.nombre : "—")}</span><span>${PC.ico("i-calendar", 14)}${PC.fechaHora(inicio)}</span><span class="small">Código ${esc(s.codigo)}</span></p></div>
      <div class="sol__precio">${PC.precio(s.precio)}<br><span class="small muted" style="font-weight:400">referencia</span></div>
      <p class="sol__explica">${extra}</p>
      ${acciones ? `<div class="sol__acciones">${acciones}</div>` : ""}</li>`;
  }

  function pintar() {
    const todas = S.delDueno(u.id);
    pintarFiltros(todas);
    const est = FILTROS.find((f) => f[0] === filtro)[2];
    const lista = todas.filter((s) => !est || est.includes(S.estadoVisible(s, "dueno")))
      .sort((a, b) => (est && est.includes("pendiente") ? new Date(a.inicio) - new Date(b.inicio) : new Date(b.creada) - new Date(a.creada)));
    $("#lista").innerHTML = lista.length ? lista.map(tarjeta).join("") : `<li>${PC.comp.vacio({ icono: "i-inbox", titulo: todas.length ? "No hay solicitudes en este filtro" : "Aún no tienes solicitudes", texto: todas.length ? "Prueba con otro filtro." : "Busca un servicio con cupo y envía tu primera solicitud.", accion: '<a class="btn btn--primario" href="buscar.html">Buscar un servicio</a>' })}</li>`;
  }

  $("#lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-accion]"); if (!b) return;
    const s = PC.db.obtener("solicitudes", b.dataset.id); const { prov } = S.enriquecer(s);
    const accion = b.dataset.accion;
    try {
      if (accion === "cancelar") {
        const aceptada = S.estadoVisible(s, "dueno") === "aceptada";
        const tarde = aceptada && new Date(s.inicio) - Date.now() < 2 * 36e5;
        PC.ui.dialogo({
          titulo: aceptada ? "¿Cancelar la cita?" : "¿Cancelar la solicitud?", confirmar: aceptada ? "Cancelar cita" : "Cancelar solicitud", cancelar: "No, volver", peligro: true,
          html: aceptada
            ? `<p>${esc(prov.nombre)} ya te reservó ${PC.fechaHora(s.inicio)} Cuéntale por qué cancelas.</p>${tarde ? `<div class="alert alert--pendiente">${PC.ico("i-alert")}<div><strong>Faltan menos de 2 horas</strong>La cancelación queda registrada en tu historial.</div></div>` : `<p class="small muted">Si cancelas con menos de 2 horas de anticipación, queda registrado en tu historial.</p>`}<div class="field"><label for="dc-motivo">Motivo</label><textarea class="input" id="dc-motivo" name="motivo" maxlength="200"></textarea></div>`
            : `<p>El proveedor dejará de ver tu solicitud y el cupo queda libre para otra persona.</p>`,
          onConfirmar: (f) => { const r = S.cancelarPorDueno(s.id, u.id, f.motivo ? f.motivo.value : ""); if (!r.ok) return r.error; PC.ui.toast("Listo, cancelamos tu solicitud y liberamos el cupo."); pintar(); return true; },
        });
      } else if (accion === "descartar") {
        PC.ui.dialogo({ titulo: "¿Descartar la propuesta?", confirmar: "Descartar", cancelar: "Volver", peligro: true, html: "<p>La solicitud quedará cancelada. Puedes buscar otro proveedor cuando quieras.</p>",
          onConfirmar: () => { const r = S.cancelarPorDueno(s.id, u.id, "Descartó la nueva hora propuesta"); if (!r.ok) return r.error; pintar(); return true; } });
      } else if (accion === "otra") {
        S.cancelarPorDueno(s.id, u.id, "Prefirió elegir otra hora");   // libera la propuesta y abre el formulario con lo mismo
      } else if (accion === "aceptar-propuesta") {
        const r = S.aceptarPropuesta(s.id, u.id);
        if (!r.ok) PC.ui.toast(esc(r.error)); else { PC.ui.toast(`¡Listo! Tu cita quedó para el ${PC.fechaLarga(s.propuesta.inicio)} a las ${PC.hora(s.propuesta.inicio)}`); filtro = "aceptada"; pintar(); }
      } else if (accion === "calificar") {
        PC.ui.dialogo({
          titulo: `Califica a ${prov.nombre}`, confirmar: "Publicar reseña",
          html: `<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label">¿Cómo te fue? (obligatorio)</legend><div class="estrellas-input">${[1, 2, 3, 4, 5].map((n) => `<label title="${n} de 5"><input type="radio" name="estrellas" value="${n}"><svg aria-hidden="true"><use href="#i-star"/></svg><span class="sr-only">${n} de 5 estrellas</span></label>`).join("")}</div></fieldset>
            <div class="field"><label for="dr-com">Comentario (opcional)</label><textarea class="input" id="dr-com" name="comentario" maxlength="300" placeholder="¿Qué le dirías a otro dueño?"></textarea></div>`,
          alAbrir: (f) => $$(".estrellas-input input", f).forEach((i) => i.addEventListener("change", () => $$(".estrellas-input label", f).forEach((l, k) => l.classList.toggle("on", k < Number(i.value))))),
          onConfirmar: (f) => { const v = f.querySelector("input[name=estrellas]:checked"); const r = S.calificar(s.id, u.id, v ? v.value : 0, f.comentario.value); if (!r.ok) return r.error; PC.ui.toast("¡Gracias! Tu reseña ya aparece en el perfil del proveedor."); pintar(); return true; },
        });
      }
    } catch (err) { PC.ui.toast(esc(err.message)); }
  });

  pintar();
  setInterval(() => { PC.solicitudes.mantenimiento(); if (!document.querySelector("dialog[open]")) pintar(); }, 30000);
})(window.PC);
