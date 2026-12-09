/* PetCare · Solicitar servicio (P06, P07, E03, E05, E10 · RF7, RF13 · HU-05, HU-09).
   Es el corazón del MVP: el dueño elige servicio, mascota, día y hora con cupo, y la solicitud queda pendiente con un código.
   Lo que escribe se guarda como borrador mientras llena el formulario, así no lo pierde si la sesión vence. */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const u = PC.iniciar({ rol: "dueno", activa: "buscar" });
  if (!u) return;
  const cont = $("#solicitar");
  const prov = PC.db.obtener("proveedores", PC.param("id"));
  if (!prov || !prov.activo || !prov.servicios.length) {
    cont.innerHTML = PC.comp.vacio({ titulo: "No se puede solicitar este servicio", texto: "El proveedor no está disponible en este momento.", accion: '<a class="btn btn--primario" href="buscar.html">Buscar otras opciones</a>' });
    return;
  }
  const CLAVE_BORRADOR = "borrador:" + prov.id;
  const borrador = PC.db.get(CLAVE_BORRADOR, {});
  let mascotas = PC.mascotas.delDueno(u.id);
  const st = {
    servicioId: PC.param("servicio") || borrador.servicioId || prov.servicios[0].id,
    mascotaId: PC.param("mascota") || borrador.mascotaId || (mascotas[0] && mascotas[0].id),
    dia: null, hora: borrador.hora || null,
    notas: borrador.notas || "", contactoNombre: borrador.contactoNombre || u.nombre, contactoTelefono: borrador.contactoTelefono || u.telefono,
    horaOcupada: null, enviando: false,
  };
  if (!prov.servicios.find((s) => s.id === st.servicioId)) st.servicioId = prov.servicios[0].id;
  if (!mascotas.find((m) => m.id === st.mascotaId)) st.mascotaId = mascotas[0] && mascotas[0].id;

  const servicio = () => prov.servicios.find((s) => s.id === st.servicioId);
  const mascota = () => mascotas.find((m) => m.id === st.mascotaId) || null;
  const guardarBorrador = () => PC.db.set(CLAVE_BORRADOR, { servicioId: st.servicioId, mascotaId: st.mascotaId, hora: st.hora, notas: st.notas, contactoNombre: st.contactoNombre, contactoTelefono: st.contactoTelefono });

  function elegirDiaInicial() {
    const dias = PC.cupos.proximosDias(prov, servicio().duracion);
    if (st.hora && PC.cupos.estaDisponible(prov, st.hora, servicio().duracion)) { st.dia = PC.claveDia(st.hora); return; }
    st.hora = null;
    const d = dias.find((x) => x.cupos > 0);
    st.dia = d ? PC.claveDia(d.fecha) : null;
  }

  function render() {
    const s = servicio(), m = mascota();
    const dias = PC.cupos.proximosDias(prov, s.duracion);
    const horas = st.dia ? PC.cupos.horasDisponibles(prov, new Date(st.dia + "T00:00"), s.duracion) : [];
    const precio = m ? s.precios[m.tamano] : null;
    const listo = !!(m && st.hora);
    const cal = PC.proveedores.calificacion(prov), cat = PC.proveedores.categoria(prov.categoria);
    cont.innerHTML = `<a class="volver" href="proveedor.html?id=${prov.id}">${PC.ico("i-arrow-left", 18)}${esc(prov.nombre)}</a>
      <h1>Solicitar servicio</h1><p class="muted" style="margin:6px 0 24px">Completa los datos y el proveedor confirmará tu solicitud.</p>
      <div id="alerta-general" role="alert"></div>
      <div class="grid-2 grid-sol">
      <form id="sol-form" class="stack" novalidate>
        <div class="field"><label for="servicio">Servicio</label>
          <select class="input select" id="servicio" name="servicio">${prov.servicios.map((x) => `<option value="${x.id}" ${x.id === st.servicioId ? "selected" : ""}>${esc(x.nombre)} · ${x.duracion} min</option>`).join("")}</select>
          <p class="field-msg field-msg--error" id="servicio-msg" hidden></p></div>
        <div class="field"><span class="label" id="l-mascota">¿Para quién es?</span>
          <div class="mascotas-elegir" role="group" aria-labelledby="l-mascota">${mascotas.map((x) => `<button type="button" class="chip" data-mascota="${x.id}" aria-pressed="${x.id === st.mascotaId}">${esc(x.nombre)} · ${esc(x.especie.toLowerCase())} ${PC.proveedores.TAMANOS[x.tamano]}</button>`).join("")}
            <button type="button" class="btn btn--texto" id="agregar-mascota">${PC.ico("i-plus", 18)}${mascotas.length ? "Agregar otra mascota" : "Agregar mi mascota"}</button></div>
          ${m ? `<p class="field-help">El precio de referencia depende del tamaño: ${esc(m.nombre)} es ${PC.proveedores.TAMANOS[m.tamano]} (${PC.proveedores.TAMANOS_DETALLE[m.tamano]}).</p>` : ""}
          <p class="field-msg field-msg--error" id="mascota-msg" hidden></p></div>
        <div class="field"><span class="label" id="l-fecha">Fecha</span>${PC.comp.tira(dias, { compacta: false, seleccionable: true, seleccionado: st.dia })}${PC.comp.leyenda()}</div>
        <div class="field"><span class="label" id="l-hora">${st.dia ? `Hora con cupo el ${PC.fechaLarga(st.dia + "T00:00")}` : "Hora"}</span>
          <div class="horas" role="group" aria-labelledby="l-hora">${horas.length
            ? horas.map((h) => `<button type="button" class="chip" data-hora="${h.toISOString()}" aria-pressed="${st.hora === h.toISOString()}">${PC.hora(h)}</button>`).join("")
            : `<p class="muted">${st.dia ? "Este día ya no tiene horas con cupo para este servicio. Elige otro día." : "No hay cupos en los próximos 7 días para este servicio. Prueba con otro servicio o escríbele al proveedor."}</p>`}
            ${st.horaOcupada ? `<span class="field-msg field-msg--error">${PC.ico("i-alert", 16)}${PC.hora(st.horaOcupada)} ya no está disponible</span>` : ""}</div>
          <p class="field-msg field-msg--error" id="hora-msg" hidden></p></div>
        <div class="field"><label for="notas">Notas para el proveedor (opcional)</label>
          <textarea class="input" id="notas" name="notas" maxlength="300" placeholder="Ej.: es nervioso con el secador" aria-describedby="notas-cont notas-msg">${esc(st.notas)}</textarea>
          <p class="contador" id="notas-cont">${st.notas.length} / 300</p><p class="field-msg field-msg--error" id="notas-msg" hidden></p></div>
        <h2 style="font-size:16px">Tus datos de contacto</h2>
        <div class="form-2">
          <div class="field"><label for="contactoNombre">Nombre</label><input class="input" id="contactoNombre" name="contactoNombre" value="${esc(st.contactoNombre)}" autocomplete="name" aria-describedby="contactoNombre-msg"><p class="field-msg field-msg--error" id="contactoNombre-msg" hidden></p></div>
          <div class="field"><label for="contactoTelefono">Teléfono</label><input class="input" id="contactoTelefono" name="contactoTelefono" type="tel" value="${esc(st.contactoTelefono)}" autocomplete="tel" aria-describedby="contactoTelefono-msg"><p class="field-msg field-msg--error" id="contactoTelefono-msg" hidden></p></div>
        </div>
      </form>
      <aside class="card card--panel resumen" aria-labelledby="t-resumen">
        <h2 id="t-resumen">Resumen de la solicitud</h2>
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:16px"><div class="prov-card__foto cat-${prov.categoria}" style="width:56px;height:56px;border-radius:8px" aria-hidden="true">${PC.ico(cat.icono, 24)}</div><div><b>${esc(prov.nombre)}</b><br>${PC.comp.estrellas(cal)}</div></div>
        <dl><dt>Servicio</dt><dd>${esc(s.nombre)}</dd><dt>Para</dt><dd>${m ? esc(m.nombre) + " · " + PC.proveedores.TAMANOS[m.tamano] : "—"}</dd>
          <dt>Fecha</dt><dd>${st.dia ? PC.fechaCorta(st.dia + "T00:00") : "—"}</dd><dt>Hora</dt><dd>${st.hora ? PC.hora(st.hora) : "—"}</dd>
          <dt>Precio de referencia</dt><dd>${precio ? PC.precio(precio) : "—"}</dd></dl>
        ${st.horaOcupada ? `<div class="alert alert--error" style="margin-bottom:16px">${PC.ico("i-alert")}<div><strong>Alguien tomó esa hora</strong>Mientras llenabas el formulario se ocupó ${PC.hora(st.horaOcupada)} Elige otra; lo demás sigue igual.</div></div>` : ""}
        <p class="nota-pago">Sin pago en línea: pagas directamente al proveedor. El proveedor tiene hasta 24 horas para responder.</p>
        <button class="btn btn--primario btn--bloque" type="submit" form="sol-form" ${st.enviando ? "disabled" : ""}>${!m ? "Agrega tu mascota para enviar" : !st.hora ? "Elige una hora para enviar" : st.enviando ? "Enviando…" : "Enviar solicitud"}</button>
      </aside></div>
      <div class="cta-movil"><div class="small"><b>${st.hora ? `${PC.fechaCorta(st.hora)} · ${PC.hora(st.hora)}` : "Elige hora"}</b><br><span class="muted">${m ? esc(m.nombre) : ""}${precio ? " · " + PC.precio(precio) : ""}</span></div><button class="btn btn--primario" type="submit" form="sol-form" style="flex:0 0 auto">${listo ? "Enviar solicitud" : "Elige una hora"}</button></div>`;
    enlazar();
  }

  function enlazar() {
    const form = $("#sol-form");
    form.servicio.addEventListener("change", (e) => { st.servicioId = e.target.value; st.hora = null; st.horaOcupada = null; elegirDiaInicial(); guardarBorrador(); render(); });
    $$("[data-mascota]").forEach((b) => b.addEventListener("click", () => { st.mascotaId = b.dataset.mascota; guardarBorrador(); render(); }));
    $$("button.day").forEach((b) => b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; st.dia = b.dataset.dia; st.hora = null; guardarBorrador(); render(); $(`button.day[data-dia="${st.dia}"]`).focus(); }));
    $$("[data-hora]").forEach((b) => b.addEventListener("click", () => { st.hora = b.dataset.hora; st.horaOcupada = null; guardarBorrador(); render(); $(`[data-hora="${st.hora}"]`).focus(); }));
    form.notas.addEventListener("input", (e) => { st.notas = e.target.value; $("#notas-cont").textContent = `${st.notas.length} / 300`; guardarBorrador(); });
    form.contactoNombre.addEventListener("input", (e) => { st.contactoNombre = e.target.value; guardarBorrador(); });
    form.contactoTelefono.addEventListener("input", (e) => { st.contactoTelefono = e.target.value; guardarBorrador(); });
    $("#agregar-mascota").addEventListener("click", dialogoMascota);
    form.addEventListener("submit", enviar);
  }

  function dialogoMascota() {
    PC.ui.dialogo({
      titulo: "Agregar mascota", confirmar: "Guardar mascota",
      html: `<div class="field"><label for="dm-nombre">Nombre</label><input class="input" id="dm-nombre" name="nombre"></div>
        <div class="form-2"><div class="field"><label for="dm-especie">Especie</label><select class="input select" id="dm-especie" name="especie"><option>Perro</option><option>Gato</option><option>Otro</option></select></div>
        <div class="field"><label for="dm-tamano">Tamaño</label><select class="input select" id="dm-tamano" name="tamano"><option value="">Elige</option><option value="pequeno">Pequeño (hasta 10 kg)</option><option value="mediano">Mediano (10 a 25 kg)</option><option value="grande">Grande (más de 25 kg)</option></select></div></div>`,
      alAbrir: (f) => f.nombre.focus(),
      onConfirmar: (f) => {
        const r = PC.mascotas.guardar(u.id, { nombre: f.nombre.value, especie: f.especie.value, tamano: f.tamano.value, edad: "", raza: "", observaciones: "" });
        if (!r.ok) return Object.values(r.errores)[0];
        mascotas = PC.mascotas.delDueno(u.id); st.mascotaId = r.mascota.id; guardarBorrador(); render();
        PC.ui.toast(`Agregamos a ${esc(r.mascota.nombre)} a tu cuenta.`);
        return true;
      },
    });
  }

  function enviar(e) {
    e.preventDefault();
    if (st.enviando) return;
    // E10: si la sesión venció mientras llenaba, se guarda todo y se pide ingresar de nuevo
    if (!PC.auth.sesion()) { guardarBorrador(); location.href = "login.html?volver=" + encodeURIComponent(`solicitar.html?id=${prov.id}`); return; }
    const form = $("#sol-form");
    const r = PC.solicitudes.crear(u, { proveedorId: prov.id, servicioId: st.servicioId, mascotaId: st.mascotaId, inicio: st.hora, notas: st.notas, contactoNombre: st.contactoNombre, contactoTelefono: st.contactoTelefono });
    if (!r.ok) {
      if (r.horaOcupada) { st.horaOcupada = st.hora; st.hora = null; render(); $("#t-resumen").scrollIntoView({ block: "nearest" }); return; }
      if (r.errores.general) { $("#alerta-general").innerHTML = `<div class="alert alert--error" style="margin-bottom:16px">${PC.ico("i-alert")}<div><strong>No pudimos enviar la solicitud</strong>${esc(r.errores.general)} Lo que escribiste sigue guardado.</div></div>`; return; }
      PC.ui.mostrarErrores(form, r.errores);
      return;
    }
    PC.db.quitar(CLAVE_BORRADOR);
    confirmar(r.solicitud);
  }

  function confirmar(s) {   // P07
    const { servicio: sv, mascota: m } = PC.solicitudes.enriquecer(s);
    const vence = PC.solicitudes.venceEl(s);
    cont.innerHTML = `<div class="card confirmacion" style="max-width:640px;margin:0 auto">
      <div class="circulo">${PC.ico("i-check", 32)}</div>
      <h1>¡Solicitud enviada!</h1>
      <p class="muted">Tu código de solicitud es</p><p class="codigo">${esc(s.codigo)}</p>
      <p>${PC.comp.badge("pendiente")}</p>
      <p style="max-width:46ch">${esc(prov.nombre)} recibió tu solicitud de <b>${esc(sv.nombre)}</b> para <b>${esc(m.nombre)}</b> el <b>${PC.fechaLarga(s.inicio)} a las ${PC.hora(s.inicio)}</b> Precio de referencia: <b>${PC.precio(s.precio)}</b>.</p>
      <div class="alert alert--pendiente" style="text-align:left">${PC.ico("i-clock")}<div><strong>¿Y ahora qué?</strong>El proveedor tiene hasta el ${PC.fechaLarga(vence)} a las ${PC.hora(vence)} para responder. Te avisamos en la campana apenas lo haga. Si no responde, la solicitud vence sola y el cupo queda libre.</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px"><a class="btn btn--primario" href="mis-solicitudes.html">Ver mis solicitudes</a><a class="btn btn--secundario" href="buscar.html">Buscar otro servicio</a></div>
    </div>`;
    $("h1", cont).setAttribute("tabindex", "-1"); $("h1", cont).focus();
  }

  elegirDiaInicial();
  render();
})(window.PC);
