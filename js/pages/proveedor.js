/* PetCare · Detalle del proveedor (P05, M05 · RF6 · HU-04). */
(function (PC) {
  "use strict";
  const { $, esc } = PC;
  const u = PC.iniciar({ rol: null, activa: "buscar", activaProveedor: "perfil", tituloProveedor: "Vista previa de tu ficha" });
  if (!u) return;
  const cont = $("#detalle");
  const prov = PC.db.obtener("proveedores", PC.param("id"));
  if (!prov || (!prov.activo && prov.userId !== u.id)) {
    cont.innerHTML = `<a class="volver" href="buscar.html">${PC.ico("i-arrow-left", 18)}Volver a buscar</a>` + PC.comp.vacio({ titulo: "Este proveedor no está disponible", texto: "Puede que haya pausado su perfil. Busca otras opciones con cupo.", accion: '<a class="btn btn--primario" href="buscar.html">Buscar servicios</a>' });
    return;
  }
  document.title = `${prov.nombre} · PetCare`;
  const esProveedor = u.rol === "proveedor";
  const mascotas = esProveedor ? [] : PC.mascotas.delDueno(u.id);
  const mascota = mascotas[0] || null;
  const tam = mascota ? mascota.tamano : null;
  const cat = PC.proveedores.categoria(prov.categoria), cal = PC.proveedores.calificacion(prov);
  const dias = PC.cupos.proximosDias(prov, PC.cupos.duracionMinima(prov));

  function resumenHorario() {
    const h12 = (hhmm) => PC.hora(new Date(`2000-01-01T${hhmm}`));
    const grupos = [];
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
      const h = prov.horario[d]; const clave = h ? `${h.abre}-${h.cierra}` : "cerrado";
      const g = grupos[grupos.length - 1];
      if (g && g.clave === clave) g.dias.push(d); else grupos.push({ clave, dias: [d], h });
    });
    return grupos.filter((g) => g.h).map((g) => `${PC.DIAS_CORTOS[g.dias[0]]}${g.dias.length > 1 ? "–" + PC.DIAS_CORTOS[g.dias[g.dias.length - 1]] : ""} ${h12(g.h.abre)} a ${h12(g.h.cierra)}`).join(" · ");
  }
  const wa = prov.whatsapp ? `https://wa.me/57${prov.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola, vi ${prov.nombre} en PetCare y quiero preguntar por un servicio.`)}` : "";
  const th = (t, k) => `<th class="num" ${k === tam ? 'style="color:var(--color-primario)"' : ""}>${t}${k === tam ? ` <span class="sr-only">(tamaño de ${esc(mascota.nombre)})</span>` : ""}</th>`;
  const ROT = { pequeno: "Pequeño", mediano: "Mediano", grande: "Grande" };
  const td = (s, k) => `<td class="num" data-label="${ROT[k]}${k === tam ? " (" + esc(mascota.nombre) + ")" : ""}" ${k === tam ? 'style="font-weight:700;background:var(--color-primario-suave)"' : ""}>${PC.precio(s.precios[k])}</td>`;

  cont.innerHTML = `${esProveedor ? `<a class="volver" href="perfil-negocio.html">${PC.ico("i-arrow-left", 18)}Volver a mi perfil</a>` : `<a class="volver" href="buscar.html" data-volver>${PC.ico("i-arrow-left", 18)}Resultados</a>`}
    <div class="detalle-head">
      <div class="prov-card__foto cat-${prov.categoria}" aria-hidden="true">${PC.ico(cat.icono, 48)}</div>
      <div><span class="tag">${esc(cat.nombre)}</span><h1>${esc(prov.nombre)}</h1>${PC.comp.estrellas(cal)}
        <p class="muted" style="margin-top:6px">${esc(prov.barrio)}, Bogotá · ${resumenHorario()}</p>
        <p style="margin-top:6px;font-weight:700;font-size:18px">Desde ${PC.precio(PC.proveedores.precioDesde(prov, tam || "pequeno"))}${mascota ? ` <span class="muted" style="font-weight:400;font-size:14px">para ${esc(mascota.nombre)} (${PC.proveedores.TAMANOS[tam]})</span>` : ""}</p></div>
    </div>
    <div class="grid-2">
      <div>
        <section class="card seccion" aria-labelledby="t-serv"><h2 id="t-serv">Servicios y tarifas</h2>
          <div class="table-scroll"><table class="table tarifas-ver"><caption class="sr-only">Precio de referencia por tamaño de mascota</caption><thead><tr><th>Servicio</th><th>Duración</th>${th("Pequeño", "pequeno")}${th("Mediano", "mediano")}${th("Grande", "grande")}</tr></thead>
          <tbody>${prov.servicios.map((s) => `<tr><td>${esc(s.nombre)}</td><td class="num" data-label="Duración">${s.duracion} min</td>${td(s, "pequeno")}${td(s, "mediano")}${td(s, "grande")}</tr>`).join("")}</tbody></table></div>
          <p class="small muted" style="margin-top:8px">Precio de referencia: el proveedor lo confirma al aceptar. Pagas directamente al proveedor.</p></section>
        <section class="card seccion" aria-labelledby="t-disp"><h2 id="t-disp">Disponibilidad en los próximos 7 días</h2>${PC.comp.tira(dias, { compacta: false })}${PC.comp.leyenda()}</section>
        <section class="card seccion" aria-labelledby="t-sobre"><h2 id="t-sobre">Sobre nosotros</h2><p>${esc(prov.descripcion || "Este proveedor aún no escribe su descripción.")}</p></section>
        <section class="card seccion" aria-labelledby="t-res"><h2 id="t-res">Reseñas</h2>${prov.resenas && prov.resenas.length
          ? `<ul class="resenas">${prov.resenas.slice(0, 6).map((r) => `<li><span class="rating">${"★".repeat(r.estrellas)}<span class="sr-only">${r.estrellas} de 5</span></span> <b>${esc(r.autor)}</b> <span class="muted small">· ${PC.hace(r.fecha)}</span>${r.texto ? `<p style="margin-top:4px">${esc(r.texto)}</p>` : ""}</li>`).join("")}</ul>`
          : `<p class="muted">Todavía no tiene reseñas. Las reseñas solo las pueden dejar dueños que recibieron el servicio.</p>`}</section>
      </div>
      <aside class="card resumen">
        <h2>Contacto</h2>
        <ul class="datos-contacto"><li>${PC.ico("i-pin", 18)}<span>${esc(prov.direccion)}<br><span class="muted">${esc(prov.barrio)}, Bogotá</span></span></li>
          <li>${PC.ico("i-phone", 18)}<a href="tel:${prov.telefono.replace(/\s/g, "")}">${esc(prov.telefono)}</a></li>
          <li>${PC.ico("i-clock", 18)}<span>${resumenHorario()}</span></li></ul>
        <div style="display:grid;gap:8px;margin-top:20px">
          ${esProveedor ? `<p class="alert alert--info small">${PC.ico("i-info")}<span>Vista previa: así ven tu ficha los dueños. Ellos ven aquí el botón «Solicitar servicio».</span></p>` : `<a class="btn btn--primario btn--bloque" href="solicitar.html?id=${prov.id}">Solicitar servicio</a>`}
          ${wa ? `<a class="btn btn--secundario btn--bloque" href="${wa}" target="_blank" rel="noopener">${PC.ico("i-message", 18)}Escribir por WhatsApp</a>` : ""}
        </div>
        <p class="nota-pago" style="margin:16px 0 0">Sin pagos en línea: pagas directamente al proveedor.</p>
      </aside>
    </div>
    <div class="cta-movil" ${esProveedor ? "hidden" : ""}>${wa ? `<a class="btn btn--secundario" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}<a class="btn btn--primario" href="solicitar.html?id=${prov.id}">Solicitar</a></div>`;
})(window.PC);
