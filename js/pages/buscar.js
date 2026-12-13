/* PetCare · Inicio del dueño: buscar y filtrar proveedores (P03, P04, E01, E02 · RF4, RF5 · HU-03). */
(function (PC) {
  "use strict";
  const { $, $$, esc } = PC;
  const u = PC.iniciar({ rol: "dueno", activa: "buscar" });
  if (!u) return;

  const form = $("#buscador");
  const mascotas = PC.mascotas.delDueno(u.id);
  let mascota = mascotas[0] || null;
  const params = new URLSearchParams(location.search);
  let categoria = params.get("categoria") || "";

  // Título personalizado con la mascota, como en P03 V3
  if (mascota) $("#t-hero").textContent = `¿Qué necesita ${mascota.nombre} hoy?`;
  if (mascotas.length > 1) {
    $("#hero-sub").insertAdjacentHTML("afterend", `<div class="field" style="max-width:260px;margin-bottom:16px"><label for="para">Precios para</label><select class="input select" id="para">${mascotas.map((m) => `<option value="${m.id}">${esc(PC.mascotas.etiqueta(m))}</option>`).join("")}</select></div>`);
    $("#para").addEventListener("change", (e) => { mascota = mascotas.find((m) => m.id === e.target.value); buscar(); });
  } else if (!mascota) {
    $("#hero-sub").insertAdjacentHTML("afterend", `<div class="alert alert--info" style="margin-bottom:16px">${PC.ico("i-info")}<div><strong>Agrega a tu mascota para ver el precio exacto</strong>Los precios dependen del tamaño. <a href="mi-cuenta.html?nueva=1">Agregar mascota</a></div></div>`);
  }

  // Categorías como chips dentro del buscador
  $("#cats").innerHTML = `<button type="button" class="chip" data-cat="" aria-pressed="${!categoria}">Todas</button>` +
    PC.proveedores.categorias().map((c) => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${categoria === c.id}">${PC.ico(c.icono, 16)}${esc(c.nombre)}</button>`).join("");
  $$("#cats .chip").forEach((b) => b.addEventListener("click", () => {
    categoria = b.dataset.cat; $$("#cats .chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); buscar();
  }));

  // Fechas: próximos 7 días o un día concreto
  const hoy = PC.inicioDelDia(new Date());
  form.dia.innerHTML = `<option value="7d">Próximos 7 días</option>` + Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoy); d.setDate(hoy.getDate() + i);
    return `<option value="${PC.claveDia(d)}">${i === 0 ? "Hoy" : i === 1 ? "Mañana" : PC.fechaCorta(d)}</option>`;
  }).join("") + `<option value="">Cualquier fecha</option>`;
  $("#barrios").innerHTML = [...new Set(PC.db.todos("proveedores").map((p) => p.barrio))].map((b) => `<option value="${esc(b)}">`).join("");

  ["q", "barrio", "dia", "precioMax"].forEach((k) => { if (params.has(k)) form[k].value = params.get(k); });
  $("#leyenda").innerHTML = PC.comp.leyenda();

  function buscar() {
    const f = { q: form.q.value.trim(), barrio: form.barrio.value.trim(), dia: form.dia.value, precioMax: form.precioMax.value, categoria, tamano: mascota ? mascota.tamano : "pequeno" };
    const qs = new URLSearchParams(Object.entries({ q: f.q, barrio: f.barrio, dia: f.dia, precioMax: f.precioMax, categoria }).filter(([, v]) => v));
    history.replaceState(null, "", "buscar.html" + (qs.toString() ? "?" + qs : ""));
    $("#resultados").innerHTML = `<div class="cargando" aria-hidden="true"><div></div><div></div><div></div></div>`;   // E02
    $("#res-status").textContent = "Buscando proveedores con cupo…";
    setTimeout(() => pintar(f), 250);
  }

  function pintar(f) {
    const r = PC.proveedores.listar(f);
    const cat = categoria ? PC.proveedores.categoria(categoria).nombre : "";
    $("#t-res").textContent = r.length ? `${r.length} ${r.length === 1 ? "opción" : "opciones"}${cat ? " de " + cat.toLowerCase() : ""}${f.barrio ? " cerca de " + f.barrio : ""}` : "Sin resultados";
    $("#res-status").textContent = r.length ? `${r.length} resultados` : "No encontramos proveedores con esos filtros";
    if (!r.length) {   // E01: estado vacío con sugerencias
      const sug = [];
      if (f.barrio) sug.push(`<button type="button" class="btn btn--secundario" data-limpiar="barrio">Buscar en todas las zonas</button>`);
      if (f.dia && f.dia !== "7d") sug.push(`<button type="button" class="btn btn--secundario" data-limpiar="dia">Ver los próximos 7 días</button>`);
      if (f.precioMax) sug.push(`<button type="button" class="btn btn--secundario" data-limpiar="precioMax">Quitar el precio máximo</button>`);
      sug.push(`<button type="button" class="btn btn--primario" data-limpiar="todo">Limpiar filtros</button>`);
      $("#resultados").innerHTML = PC.comp.vacio({ icono: "i-search", titulo: "No encontramos proveedores con cupo para esa búsqueda", texto: "Prueba ampliar la zona o la fecha. Cada día se liberan cupos.", accion: `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${sug.join("")}</div>` });
      $$("[data-limpiar]").forEach((b) => b.addEventListener("click", () => {
        const k = b.dataset.limpiar;
        if (k === "todo") { form.reset(); form.dia.value = "7d"; categoria = ""; $$("#cats .chip").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.cat === ""))); }
        else if (k === "dia") form.dia.value = "7d"; else form[k].value = "";
        buscar();
      }));
      return;
    }
    $("#resultados").innerHTML = `<div class="grid-cards">${r.map((x) => PC.comp.tarjetaProveedor(x, mascota)).join("")}</div>` + repetir();
  }

  // «¿Repetir el último servicio?» (P03 V3)
  function repetir() {
    const ultima = PC.solicitudes.delDueno(u.id).find((s) => s.estado === "completada");
    if (!ultima) return "";
    const { prov, servicio, mascota: m } = PC.solicitudes.enriquecer(ultima);
    if (!prov || !prov.activo || !prov.servicios.find((x) => x.id === ultima.servicioId)) return "";
    return `<div class="card card--panel" style="margin-top:24px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <div style="display:flex;gap:12px;align-items:center"><span class="avatar">${PC.ico("i-refresh", 18)}</span><div><b>¿Repetir el último servicio${m ? " de " + esc(m.nombre) : ""}?</b><p class="small muted">${esc(servicio.nombre)} en ${esc(prov.nombre)} · ${PC.fechaCorta(ultima.inicio)} · ${PC.precio(ultima.precio)}</p></div></div>
      <a class="btn btn--secundario" href="solicitar.html?id=${prov.id}&servicio=${ultima.servicioId}${m ? "&mascota=" + m.id : ""}">Solicitar de nuevo</a></div>`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault(); buscar();
    if (matchMedia("(max-width: 860px)").matches) {   // en el celular los resultados quedan debajo del formulario
      const t = $("#t-res"); t.style.scrollMarginTop = "80px";
      t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
  });
  ["dia", "precioMax"].forEach((k) => form[k].addEventListener("change", buscar));
  pintar({ q: form.q.value, barrio: form.barrio.value, dia: form.dia.value, precioMax: form.precioMax.value, categoria, tamano: mascota ? mascota.tamano : "pequeno" });

  PC.tour(u, () => [
    { popover: { title: `¡Hola, ${u.nombre.split(" ")[0]}!`, description: "En 3 pasos te mostramos cómo encontrar un servicio con cupo y pedirlo. Puedes saltarlo y repetirlo con el botón de ayuda (?).", popoverClass: "petcare-tour petcare-tour--bienvenida", showButtons: ["next", "close"], nextBtnText: "Empezar" } },
    { element: $("#buscador"), popover: { title: "Busca por servicio, zona y fecha", description: "Elige la categoría y filtra por barrio, fecha o precio. Solo te mostramos proveedores que tienen cupo." } },
    { element: $(".prov-card .strip"), popover: { title: "Lee los cupos de un vistazo", description: "Cada cuadrito es un día: relleno es con cupo, con borde son pocos cupos, punteado es sin cupo y gris es cerrado." } },
    { element: $('.topnav__links a[href="mis-solicitudes.html"]') || $('.bottom-nav a[href="mis-solicitudes.html"]'), popover: { title: "Sigue tus solicitudes", description: "Cuando envíes una solicitud, aquí ves si está pendiente, aceptada o si el proveedor te propone otra hora.", doneBtnText: "Listo" } },
  ]);
})(window.PC);
