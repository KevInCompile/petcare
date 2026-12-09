/* PetCare · Componentes del UI Kit en código: etiqueta de estado, tira de cupos, tarjeta de proveedor,
   estrellas y estado vacío. Equivalen a los componentes maestros de Figma (Tabla 8 de la Actividad 2). */
(function (PC) {
  "use strict";
  const { esc, ico } = PC;

  const badge = (estado) => {
    const e = PC.solicitudes.ESTADOS[estado];
    return `<span class="badge badge--${estado}">${ico(e.icono, 12)}${e.nombre}</span>`;
  };

  const TEXTO_DIA = { con: "con cupo", pocos: "pocos cupos", sin: "sin cupo", cerrado: "cerrado" };
  function tira(dias, { compacta = true, seleccionable = false, seleccionado = null } = {}) {
    return `<ul class="strip ${compacta ? "" : "strip--amplia"}" ${seleccionable ? 'role="listbox" aria-label="Elige el día"' : ""}>${dias.map((d) => {
      const clave = PC.claveDia(d.fecha);
      const nombre = `${PC.DIAS[d.fecha.getDay()]} ${d.fecha.getDate()}: ${TEXTO_DIA[d.estado]}${d.cupos ? ` (${d.cupos} ${d.cupos === 1 ? "hora" : "horas"})` : ""}`;
      const contenido = compacta
        ? `<span>${PC.DIAS_CORTOS[d.fecha.getDay()]}</span><b>${d.fecha.getDate()}</b>`
        : `<span>${PC.DIAS[d.fecha.getDay()].slice(0, 3).toUpperCase()}</span><b>${d.fecha.getDate()}</b><small>${d.estado === "cerrado" ? "Cerrado" : d.cupos ? `${d.cupos} ${d.cupos === 1 ? "hora" : "horas"}` : "Sin cupo"}</small>`;
      if (seleccionable) {
        const off = d.cupos === 0;
        return `<li><button type="button" class="day day--${d.estado} ${clave === seleccionado ? "day--elegido" : ""}" data-dia="${clave}" role="option" aria-selected="${clave === seleccionado}" ${off ? 'aria-disabled="true"' : ""} aria-label="${esc(nombre)}">${contenido}</button></li>`;
      }
      return `<li class="day day--${d.estado}" title="${esc(nombre)}"><span class="sr-only">${esc(nombre)}</span><span aria-hidden="true">${contenido}</span></li>`;
    }).join("")}</ul>`;
  }
  const leyenda = () => `<ul class="legend" aria-label="Leyenda de la tira de cupos"><li><i class="day--con"></i>Con cupo</li><li><i class="day--pocos"></i>Pocos cupos</li><li><i class="day--sin"></i>Sin cupo</li><li><i class="day--cerrado"></i>Cerrado</li></ul>`;

  const estrellas = (cal) => cal.total
    ? `<span class="rating">${ico("i-star", 14)}<b>${String(cal.promedio).replace(".", ",")}</b> <span class="muted">(${cal.total} ${cal.total === 1 ? "reseña" : "reseñas"})</span></span>`
    : `<span class="rating muted">Sin reseñas aún</span>`;

  function tarjetaProveedor(r, mascota) {
    const p = r.prov, cat = PC.proveedores.categoria(p.categoria);
    const precioTxt = mascota ? `desde ${PC.precio(r.precio)} para ${esc(mascota.nombre)}` : `desde ${PC.precio(r.precio)}`;
    return `<article class="prov-card">
      <div class="prov-card__foto cat-${p.categoria}" aria-hidden="true">${ico(cat.icono, 36)}</div>
      <div class="prov-card__body">
        <h3><a href="proveedor.html?id=${p.id}" class="prov-card__link">${esc(p.nombre)}</a></h3>
        ${estrellas(r.cal)}
        <p class="muted small">${esc(cat.nombre)} · ${esc(p.barrio)} · <span class="num-inline">${precioTxt}</span></p>
        ${tira(r.dias)}
        <p class="prov-card__prox">${ico("i-clock", 14)} ${r.proximo ? `Próximo cupo: <b>${PC.mismaFecha(r.proximo, new Date()) ? "hoy" : PC.fechaCorta(r.proximo)}, ${PC.hora(r.proximo)}</b>` : "Sin cupos en los próximos días"}</p>
      </div></article>`;
  }

  const vacio = ({ icono = "i-paw", titulo, texto, accion = "" }) => `<div class="vacio">${ico(icono, 40)}<h3>${titulo}</h3><p class="muted">${texto}</p>${accion}</div>`;

  PC.comp = { badge, tira, leyenda, estrellas, tarjetaProveedor, vacio };
})(window.PC);
