/* PetCare · Reportes del proveedor (P22 · RF18 · HU-13). Se calculan con las solicitudes guardadas, no son datos fijos.
   Cada gráfico es una lista de barras con el número escrito al lado, así se lee igual con lector de pantalla. */
(function (PC) {
  "use strict";
  const { $, esc } = PC;
  const u = PC.iniciar({ rol: "proveedor", activa: "reportes", titulo: "Reportes" });
  if (!u) return;
  const prov = PC.proveedores.delUsuario(u.id);
  const PERIODOS = [["mes", "Este mes"], ["anterior", "Mes anterior"], ["90", "Últimos 90 días"]];
  let periodo = "mes", datos = null;

  function rango() {
    const hoy = new Date(); const ini = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    if (periodo === "mes") return [ini, new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1), `${PC.MESES_LARGOS[hoy.getMonth()]} de ${hoy.getFullYear()}`];
    if (periodo === "anterior") { const a = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1); return [a, ini, `${PC.MESES_LARGOS[a.getMonth()]} de ${a.getFullYear()}`]; }
    const d = PC.inicioDelDia(hoy); d.setDate(d.getDate() - 90); return [d, new Date(hoy.getTime() + 864e5), "los últimos 90 días"];
  }
  const barras = (filas, clase = "") => {
    const max = Math.max(1, ...filas.map((f) => f[1]));
    return filas.length ? `<ul class="barras ${clase}">${filas.map(([t, v]) => `<li><span>${esc(t)}</span><span class="barra" aria-hidden="true"><i style="width:${(v / max) * 100}%"></i></span><b>${v}</b></li>`).join("")}</ul>` : '<p class="muted">Sin datos en este periodo.</p>';
  };

  function pintar() {
    const [ini, fin, etiqueta] = rango();
    const todas = PC.solicitudes.delProveedor(prov.id).filter((s) => new Date(s.creada) >= ini && new Date(s.creada) < fin);
    const respondidas = todas.filter((s) => s.respondidaEn);
    const aceptadas = respondidas.filter((s) => ["aceptada", "completada"].includes(s.estado) || (s.historial || []).some((h) => h.estado === "aceptada"));
    const tasa = respondidas.length ? Math.round((aceptadas.length / respondidas.length) * 100) : 0;
    const prom = respondidas.length ? respondidas.reduce((a, s) => a + (new Date(s.respondidaEn) - new Date(s.creada)), 0) / respondidas.length / 60000 : 0;
    const cal = PC.proveedores.calificacion(prov);
    const porServicio = {}; todas.forEach((s) => { const n = (prov.servicios.find((x) => x.id === s.servicioId) || { nombre: "Servicio eliminado" }).nombre; porServicio[n] = (porServicio[n] || 0) + 1; });
    const porEstado = {}; todas.forEach((s) => { const n = PC.solicitudes.ESTADOS[s.estado].nombre; porEstado[n] = (porEstado[n] || 0) + 1; });
    const motivos = {}; todas.filter((s) => s.estado === "rechazada" || s.estado === "propuesta").forEach((s) => { motivos[s.motivo] = (motivos[s.motivo] || 0) + 1; });
    const ingresos = todas.filter((s) => s.estado === "completada").reduce((a, s) => a + s.precio, 0);
    $("#rep-sub").textContent = `Datos de ${etiqueta}, calculados con las solicitudes registradas.`;
    const k = (t, v, sub) => `<div class="kpi"><small>${t}</small><b>${v}</b><span>${sub}</span></div>`;
    $("#rep-kpis").innerHTML = k("Solicitudes recibidas", todas.length, etiqueta) + k("Tasa de aceptación", respondidas.length ? tasa + " %" : "—", `de ${respondidas.length} respondidas`) +
      k("Tiempo medio de respuesta", prom ? (prom < 60 ? Math.round(prom) + " min" : (prom / 60).toFixed(1).replace(".", ",") + " h") : "—", "desde que llega") + k("Calificación", cal.total ? String(cal.promedio).replace(".", ",") + " ★" : "—", `${cal.total} reseñas · ${PC.precio(ingresos)} en servicios completados`);
    $("#rep-servicios").innerHTML = barras(Object.entries(porServicio).sort((a, b) => b[1] - a[1]));
    $("#rep-motivos").innerHTML = `<h3 class="small muted" style="margin-bottom:8px">Por estado</h3>${barras(Object.entries(porEstado).sort((a, b) => b[1] - a[1]))}<h3 class="small muted" style="margin:16px 0 8px">Motivos de rechazo</h3>${barras(Object.entries(motivos), "barras--2")}`;
    $("#rep-resenas").innerHTML = prov.resenas && prov.resenas.length ? `<ul class="resenas">${prov.resenas.slice(0, 5).map((r) => `<li><span class="rating">${"★".repeat(r.estrellas)}</span> <b>${esc(r.autor)}</b> <span class="small muted">· ${PC.hace(r.fecha)}</span>${r.texto ? `<p>${esc(r.texto)}</p>` : ""}</li>`).join("")}</ul>` : '<p class="muted">Aún no tienes reseñas.</p>';
    datos = { etiqueta, filas: [["Indicador", "Valor"], ["Solicitudes recibidas", todas.length], ["Tasa de aceptación (%)", tasa], ["Tiempo medio de respuesta (min)", Math.round(prom)], ["Calificación promedio", cal.promedio], ["Ingresos de servicios completados (COP)", ingresos],
      ...Object.entries(porServicio).map(([n, v]) => [`Servicio: ${n}`, v]), ...Object.entries(porEstado).map(([n, v]) => [`Estado: ${n}`, v]), ...Object.entries(motivos).map(([n, v]) => [`Motivo de rechazo: ${n}`, v])] };
    $("#periodos").innerHTML = PERIODOS.map(([kk, t]) => `<button type="button" class="chip" data-periodo="${kk}" aria-pressed="${kk === periodo}">${t}</button>`).join("");
  }
  $("#periodos").addEventListener("click", (e) => { const b = e.target.closest("[data-periodo]"); if (b) { periodo = b.dataset.periodo; pintar(); } });
  $("#csv").addEventListener("click", () => {
    const csv = "\uFEFF" + datos.filas.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: `petcare-reporte-${PC.proveedores.normal(datos.etiqueta).replace(/\s+/g, "-")}.csv` });
    document.body.appendChild(a); a.click(); a.remove();
    PC.ui.toast("Descargamos el reporte en CSV.");
  });
  pintar();
})(window.PC);
