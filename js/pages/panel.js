/* PetCare · Panel del proveedor (P10, P11, P15, P16, P27, E06, E12 · RF8, RF9, RF16 · HU-06, HU-15).
   Abre con las solicitudes por responder, porque responder rápido es lo que más le sirve al proveedor. */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const u = PC.iniciar({ rol: "proveedor", activa: "panel", titulo: "Panel" });
  if (!u) return;
  const S = PC.solicitudes;
  let prov = PC.proveedores.delUsuario(u.id);
  const TABS = [["pendiente", "Por responder"], ["aceptada", "Próximas citas"], ["propuesta", "Propuestas enviadas"], ["historial", "Historial"]];
  let tab = PC.param("tab") || "pendiente";
  const enVentana = (s) => s.deshacerHasta && new Date(s.deshacerHasta).getTime() > Date.now();

  function grupos() {
    const todas = S.delProveedor(prov.id);
    return {
      pendiente: todas.filter((s) => s.estado === "pendiente" || enVentana(s)).sort((a, b) => new Date(a.creada) - new Date(b.creada)),
      aceptada: todas.filter((s) => s.estado === "aceptada" && !enVentana(s)).sort((a, b) => new Date(a.inicio) - new Date(b.inicio)),
      propuesta: todas.filter((s) => s.estado === "propuesta" && !enVentana(s)),
      historial: todas.filter((s) => ["rechazada", "cancelada", "expirada", "completada"].includes(s.estado) && !enVentana(s)).sort((a, b) => new Date(b.inicio) - new Date(a.inicio)).slice(0, 30),
      todas,
    };
  }

  function kpis(g) {
    const mes = PC.inicioDelDia(new Date()); mes.setDate(1);
    const delMes = g.todas.filter((s) => new Date(s.creada) >= mes);
    const resp = g.todas.filter((s) => s.respondidaEn);
    const prom = resp.length ? resp.reduce((a, s) => a + (new Date(s.respondidaEn) - new Date(s.creada)), 0) / resp.length / 60000 : 0;
    const k = (t, v, sub) => `<div class="kpi"><small>${t}</small><b>${v}</b><span>${sub}</span></div>`;
    $("#kpis").innerHTML = k("Por responder", g.pendiente.filter((s) => !enVentana(s)).length, "solicitudes pendientes") + k("Próximas citas", g.aceptada.length, "aceptadas") +
      k("Rechazadas este mes", delMes.filter((s) => s.estado === "rechazada").length, `de ${delMes.length} recibidas`) + k("Tiempo medio de respuesta", prom ? (prom < 60 ? Math.round(prom) + " min" : (prom / 60).toFixed(1).replace(".", ",") + " h") : "—", "desde que llega la solicitud");
  }

  function tarjeta(s) {
    const { servicio, mascota, dueno } = S.enriquecer(s);
    const quien = s.contactoNombre || (dueno && dueno.nombre) || "Cliente";
    const cabeza = `<span class="avatar">${esc(PC.iniciales(quien))}</span>
      <div><div class="sol__titulo"><h3>${esc(quien)}</h3>${tab === "historial" ? PC.comp.badge(s.estado) : ""}</div>
      <p class="sol__meta"><span>${esc(servicio.nombre)} · ${esc(mascota ? `${mascota.nombre} (${PC.proveedores.TAMANOS[mascota.tamano]})` : "—")}</span><span>${PC.ico("i-clock", 14)}<b>${PC.fechaHora(s.inicio)}</b></span><span class="small">Llegó ${PC.hace(s.creada)}</span></p></div>
      <div class="sol__precio">${PC.precio(s.precio)}</div>`;
    const nota = s.notas ? `<p class="sol__nota">“${esc(s.notas)}”</p>` : "";
    let cuerpo = "";
    if (enVentana(s)) {
      const seg = Math.max(0, Math.round((new Date(s.deshacerHasta) - Date.now()) / 1000));
      const txt = s.estado === "aceptada" ? "Aceptaste esta solicitud." : s.estado === "propuesta" ? `Propusiste ${PC.fechaHora(s.propuesta.inicio)}` : `La rechazaste (${esc(s.motivo)}).`;
      cuerpo = `<p class="sol__explica">${PC.ico("i-check", 14)} ${txt} El dueño recibe el aviso en <b data-cuenta="${s.deshacerHasta}">${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}</b>; hasta entonces puedes deshacer.</p>
        <div class="sol__acciones"><button type="button" class="btn btn--secundario" data-accion="deshacer" data-id="${s.id}">${PC.ico("i-refresh", 18)}Deshacer</button></div>`;
    } else if (s.estado === "pendiente") {
      const v = S.venceEl(s);
      cuerpo = `${nota}<p class="sol__explica">Responde antes del ${PC.fechaCorta(v)}, ${PC.hora(v)}; si no, la solicitud vence y se libera el cupo.${s.contactoTelefono ? ` Teléfono: <a href="tel:${esc(s.contactoTelefono.replace(/\s/g, ""))}">${esc(s.contactoTelefono)}</a>` : ""}</p>
        <div class="sol__acciones"><button type="button" class="btn btn--secundario" data-accion="rechazar" data-id="${s.id}">Rechazar…</button><button type="button" class="btn btn--primario" data-accion="aceptar" data-id="${s.id}">Aceptar · ${PC.precio(s.precio)}</button></div>`;
    } else if (s.estado === "aceptada") {
      const empezo = new Date(s.inicio) <= Date.now();
      cuerpo = `${nota}<div class="sol__acciones">${s.contactoTelefono ? `<a class="btn btn--texto" href="tel:${esc(s.contactoTelefono.replace(/\s/g, ""))}">${PC.ico("i-phone", 18)}${esc(s.contactoTelefono)}</a>` : ""}<button type="button" class="btn btn--peligro" data-accion="cancelar" data-id="${s.id}">Cancelar cita…</button>${empezo ? `<button type="button" class="btn btn--primario" data-accion="atendida" data-id="${s.id}">Marcar como atendida</button>` : ""}</div>`;
    } else if (s.estado === "propuesta") {
      cuerpo = `<p class="sol__explica">Propusiste <b>${PC.fechaHora(s.propuesta.inicio)}</b>. Esperando que el dueño responda.</p>`;
    } else {
      cuerpo = s.motivo ? `<p class="sol__explica">Motivo: ${esc(s.motivo)}${s.canceladaPor ? ` · canceló ${s.canceladaPor === "dueno" ? "el dueño" : "tu negocio"}${s.cancelacionTardia ? " con menos de 2 h" : ""}` : ""}</p>` : s.resena ? `<p class="sol__explica">Calificación: ${"★".repeat(s.resena.estrellas)} ${esc(s.resena.texto || "")}</p>` : "";
    }
    return `<li class="sol sol--quien">${cabeza}${cuerpo}</li>`;
  }

  function pintar() {
    prov = PC.db.obtener("proveedores", prov.id);
    const g = grupos();
    const pend = g.pendiente.filter((s) => !enVentana(s)).length;
    $("#saludo").textContent = `Hola, ${prov.nombre}`;
    $("#saludo-sub").textContent = pend ? `Tienes ${pend} ${pend === 1 ? "solicitud" : "solicitudes"} por responder. Responder rápido te sube en los resultados.` : "Estás al día con tus solicitudes.";
    kpis(g);
    $("#tabs").innerHTML = TABS.map(([k, t]) => `<button type="button" class="tab" role="tab" aria-selected="${k === tab}" data-tab="${k}">${t} (${g[k].length})</button>`).join("");
    const lista = g[tab];
    $("#req-list").innerHTML = lista.length ? lista.map(tarjeta).join("") : `<li>${PC.comp.vacio({ icono: "i-check", titulo: tab === "pendiente" ? "Estás al día" : "Nada por aquí", texto: tab === "pendiente" ? "Te avisaremos en la campana cuando llegue una solicitud nueva." : "Cuando haya solicitudes en este estado, aparecerán aquí." })}</li>`;
    semana(g); perfil();
  }

  function semana(g) {
    const dias = PC.cupos.proximosDias(prov, PC.cupos.duracionMinima(prov));
    $("#semana").innerHTML = PC.comp.tira(dias) + `<ul class="semana">${dias.map((d) => {
      const n = g.aceptada.filter((s) => PC.mismaFecha(s.inicio, d.fecha)).length;
      return `<li><span>${PC.DIAS[d.fecha.getDay()].slice(0, 3)} ${d.fecha.getDate()}</span><span>${d.estado === "cerrado" ? '<span class="muted">Cerrado</span>' : d.estado === "sin" ? "<b>Sin cupo</b>" : `${n} ${n === 1 ? "cita" : "citas"}`}</span></li>`;
    }).join("")}</ul>`;
  }

  function perfil() {
    const checks = [["Descripción", !!prov.descripcion], ["Dirección", !!prov.direccion], ["WhatsApp", !!prov.whatsapp], ["Al menos un servicio", prov.servicios.length > 0], ["Horario", prov.horario.some(Boolean)]];
    const pct = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);
    const falta = checks.filter((c) => !c[1]).map((c) => c[0]);
    const cal = PC.proveedores.calificacion(prov);
    $("#perfil-card").innerHTML = `<div style="display:flex;justify-content:space-between"><h2 style="font-size:16px">Tu perfil</h2><b>${pct} %</b></div>
      <div class="barra" style="margin:8px 0"><i style="width:${pct}%"></i></div>
      <p class="small muted">${prov.activo ? "Publicado: los dueños te encuentran en la búsqueda." : "<b style='color:var(--color-rechazada-texto)'>Sin publicar.</b> Agrega un servicio y tu dirección para aparecer."}${falta.length ? " Falta: " + falta.join(", ").toLowerCase() + "." : ""}</p>
      <a class="btn btn--secundario btn--bloque" href="perfil-negocio.html" style="margin-top:12px">${pct < 100 || !prov.activo ? "Completar perfil" : "Editar perfil"}</a>
      <p style="margin-top:16px">${PC.comp.estrellas(cal)}</p><a href="reportes.html" class="small">Ver en Reportes ›</a>`;
  }

  function dialogoRechazo(s) {
    const { mascota } = S.enriquecer(s);
    const opciones = () => {
      const out = [];
      PC.cupos.proximosDias(prov, s.duracion).forEach((d) => PC.cupos.horasDisponibles(prov, d.fecha, s.duracion, s.id).forEach((h) => { if (h.getTime() !== new Date(s.inicio).getTime()) out.push(h); }));
      return out.slice(0, 40);
    };
    const horas = opciones();
    PC.ui.dialogo({
      titulo: "Rechazar solicitud", confirmar: "Enviar respuesta", peligro: true,
      html: `<p class="small muted">${esc(s.contactoNombre)} · ${PC.fechaHora(s.inicio)} · ${esc(mascota ? mascota.nombre : "")}</p>
        <fieldset class="radio-list"><legend>Motivo *</legend>${S.MOTIVOS_RECHAZO.map((m) => `<label class="check"><input type="radio" name="motivo" value="${esc(m)}"><span>${esc(m)}</span></label>`).join("")}</fieldset>
        <div id="bloque-propuesta"><label class="check"><input type="checkbox" name="proponer" ${horas.length ? "checked" : "disabled"}><span>Proponer otra hora con cupo ${horas.length ? "" : "(no tienes cupos libres en 7 días)"}</span></label>
        <div class="field" style="margin-top:8px"><label for="dr-hora">Hora que propones</label><select class="input select" id="dr-hora" name="hora">${horas.map((h) => `<option value="${h.toISOString()}">${PC.fechaCorta(h)} · ${PC.hora(h)}</option>`).join("")}</select></div>
        <p class="small muted">Proponer otra hora evita perder al cliente: muchas veces solo cambia el horario.</p></div>`,
      alAbrir: (f) => {
        const act = () => { const sinProp = f.motivo.value === S.MOTIVO_SIN_PROPUESTA; $("#bloque-propuesta", f).hidden = sinProp; f.hora.disabled = !f.proponer.checked; };
        f.addEventListener("change", act); act();
      },
      onConfirmar: (f) => {
        if (!f.motivo.value) return "Elige el motivo del rechazo.";
        const proponer = f.motivo.value !== S.MOTIVO_SIN_PROPUESTA && f.proponer.checked && f.hora.value;
        const r = S.rechazar(s.id, u.id, f.motivo.value, proponer ? f.hora.value : null);
        if (!r.ok) return r.error;
        PC.ui.toast(proponer ? `Propusiste ${PC.fechaHora(f.hora.value)}` : "Rechazaste la solicitud.", { sub: "El dueño recibe el aviso en 5 minutos.", accion: "Deshacer", onAccion: () => deshacer(s.id), ms: 8000 });
        pintar(); return true;
      },
    });
  }

  function deshacer(id) { const r = S.deshacer(id, u.id); PC.ui.toast(r.ok ? "Listo, la solicitud volvió a «Por responder»." : esc(r.error)); pintar(); }

  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; pintar(); } });
  $("#req-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-accion]"); if (!b) return;
    const s = PC.db.obtener("solicitudes", b.dataset.id);
    try {
      if (b.dataset.accion === "aceptar") {
        const r = S.aceptar(s.id, u.id, s.precio);
        if (!r.ok) { PC.ui.toast(esc(r.error)); pintar(); return; }
        PC.ui.toast(`Aceptaste la cita de ${esc(s.contactoNombre)} · ${PC.fechaHora(s.inicio)}`, { sub: "El dueño recibe el aviso en 5 minutos.", accion: "Deshacer", onAccion: () => deshacer(s.id), ms: 8000 });
        pintar();
      } else if (b.dataset.accion === "rechazar") dialogoRechazo(s);
      else if (b.dataset.accion === "deshacer") deshacer(s.id);
      else if (b.dataset.accion === "atendida") { const r = S.marcarAtendida(s.id, u.id); PC.ui.toast(r.ok ? "Marcada como atendida. Le pedimos al dueño que califique el servicio." : esc(r.error)); pintar(); }
      else if (b.dataset.accion === "cancelar") {
        PC.ui.dialogo({ titulo: "Cancelar cita aceptada", confirmar: "Cancelar cita", cancelar: "Volver", peligro: true,
          html: `<div class="alert alert--pendiente">${PC.ico("i-alert")}<div><strong>Esto afecta tu tasa de cumplimiento</strong>${esc(s.contactoNombre)} ya contaba con esta cita (${PC.fechaHora(s.inicio)}).</div></div><div class="field"><label for="pc-motivo">Motivo (obligatorio)</label><textarea class="input" id="pc-motivo" name="motivo" maxlength="200"></textarea></div>`,
          onConfirmar: (f) => { const r = S.cancelarPorProveedor(s.id, u.id, f.motivo.value); if (!r.ok) return r.error; PC.ui.toast("Cancelaste la cita y le avisamos al dueño."); pintar(); return true; } });
      }
    } catch (err) { PC.ui.toast(esc(err.message)); }
  });

  pintar();
  // Cuenta regresiva de «deshacer» y revisión de vencimientos
  setInterval(() => {
    let vencio = false;
    $$("[data-cuenta]").forEach((el) => { const seg = Math.round((new Date(el.dataset.cuenta) - Date.now()) / 1000); if (seg <= 0) vencio = true; else el.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`; });
    if (vencio) { S.mantenimiento(); if (!document.querySelector("dialog[open]")) pintar(); }
  }, 1000);

  PC.tour(u, () => [
    { popover: { title: `¡Bienvenido, ${prov.nombre}!`, description: "En 3 pasos te mostramos cómo responder solicitudes y mantener tus cupos al día. Puedes saltarlo y repetirlo con el botón de ayuda (?).", popoverClass: "petcare-tour petcare-tour--bienvenida", showButtons: ["next", "close"], nextBtnText: "Empezar" } },
    { element: $("#req-list > li"), popover: { title: "Responde las solicitudes", description: "«Aceptar» confirma la cita. «Rechazar…» te pide un motivo y te deja proponer otra hora. El dueño recibe el aviso a los 5 minutos, así que puedes deshacer." } },
    { element: $("#semana-card"), popover: { title: "Tus próximos 7 días", description: "Así ven tus cupos los dueños. En «Horario y cupos» cambias horas, capacidad y días cerrados." } },
    { element: $('.sidebar a[href="reportes.html"]') || $('.bottom-nav a[href="reportes.html"]'), popover: { title: "Mide cómo te va", description: "En «Reportes» ves solicitudes, motivos de rechazo y reseñas, y los descargas en CSV.", doneBtnText: "Listo" } },
  ]);
})(window.PC);
