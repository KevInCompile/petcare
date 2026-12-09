/* PetCare · Proveedores: búsqueda y filtros (RF4, RF5), detalle (RF6) y gestión del perfil, servicios,
   tarifas por tamaño y horario (RF2, RF3). Solo el dueño del perfil puede modificarlo (RNF2). */
(function (PC) {
  "use strict";
  const TAMANOS = { pequeno: "pequeño", mediano: "mediano", grande: "grande" };
  const TAMANOS_DETALLE = { pequeno: "hasta 10 kg", mediano: "de 10 a 25 kg", grande: "más de 25 kg" };
  const normal = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const categoria = (id) => PC.db.obtener("categorias", id) || { id, nombre: id };
  const categorias = () => PC.db.buscar("categorias", (c) => c.activa);

  function calificacion(prov) {
    const r = prov.resenas || [];
    if (!r.length) return { promedio: 0, total: 0 };
    return { promedio: Math.round((r.reduce((a, x) => a + x.estrellas, 0) / r.length) * 10) / 10, total: r.length };
  }
  const precioDesde = (prov, tamano = "pequeno") => (prov.servicios.length ? Math.min(...prov.servicios.map((s) => s.precios[tamano])) : 0);

  function listar(f = {}) {
    const q = normal(f.q), barrio = normal(f.barrio);
    return PC.db.buscar("proveedores", (p) => p.activo && p.servicios.length && categoria(p.categoria).activa !== false)
      .filter((p) => !f.categoria || p.categoria === f.categoria)
      .filter((p) => !q || normal([p.nombre, p.descripcion, categoria(p.categoria).nombre, ...p.servicios.map((s) => s.nombre)].join(" ")).includes(q))
      .filter((p) => !barrio || normal(p.barrio + " " + p.direccion).includes(barrio))
      .filter((p) => !f.precioMax || precioDesde(p, f.tamano || "pequeno") <= Number(f.precioMax))
      .map((p) => {
        const dur = PC.cupos.duracionMinima(p);
        const dias = PC.cupos.proximosDias(p, dur);
        return { prov: p, dias, proximo: PC.cupos.proximoCupo(p, dur), precio: precioDesde(p, f.tamano || "pequeno"), cal: calificacion(p) };
      })
      .filter((r) => {
        if (!f.dia) return true;
        if (f.dia === "7d") return r.dias.some((d) => d.cupos > 0);
        const d = r.dias.find((x) => PC.claveDia(x.fecha) === f.dia);
        return d ? d.cupos > 0 : PC.cupos.estadoDia(r.prov, new Date(f.dia + "T00:00"), PC.cupos.duracionMinima(r.prov)).cupos > 0;
      })
      .sort((a, b) => (a.proximo ? a.proximo.getTime() : Infinity) - (b.proximo ? b.proximo.getTime() : Infinity) || b.cal.promedio - a.cal.promedio);
  }

  const delUsuario = (userId) => PC.db.buscar("proveedores", (p) => p.userId === userId)[0] || null;

  function asegurarDueno(provId, userId) {
    const p = PC.db.obtener("proveedores", provId);
    if (!p || p.userId !== userId) throw new Error("No tienes permiso para modificar este perfil.");
    return p;
  }

  function validarPerfil(d) {
    const e = {};
    if (!d.nombre || d.nombre.trim().length < 3) e.nombre = "Escribe el nombre del negocio (mínimo 3 caracteres).";
    if (!d.categoria) e.categoria = "Elige una categoría.";
    if (!d.barrio || !d.barrio.trim()) e.barrio = "Escribe el barrio o zona donde atiendes.";
    if (!d.direccion || d.direccion.trim().length < 5) e.direccion = "Escribe la dirección o la zona de cobertura.";
    if (!PC.auth.telefonoValido(d.telefono || "")) e.telefono = "Escribe un teléfono de 7 a 10 dígitos.";
    if (d.whatsapp && !PC.auth.telefonoValido(d.whatsapp)) e.whatsapp = "Escribe un número de WhatsApp válido o deja el campo vacío.";
    if ((d.descripcion || "").length > 400) e.descripcion = "Máximo 400 caracteres.";
    return e;
  }
  function guardarPerfil(provId, userId, d) {
    asegurarDueno(provId, userId);
    const errores = validarPerfil(d);
    if (Object.keys(errores).length) return { ok: false, errores };
    const p = PC.db.actualizar("proveedores", provId, { nombre: d.nombre.trim(), categoria: d.categoria, barrio: d.barrio.trim(), direccion: d.direccion.trim(), telefono: d.telefono.trim(), whatsapp: (d.whatsapp || "").trim(), descripcion: (d.descripcion || "").trim() });
    PC.db.actualizar("usuarios", userId, { nombre: p.nombre });
    return { ok: true, prov: p };
  }

  function validarServicio(s) {
    const e = {};
    if (!s.nombre || s.nombre.trim().length < 3) e.nombre = "Escribe el nombre del servicio.";
    const dur = Number(s.duracion);
    if (!dur || dur % 30 !== 0 || dur < 30 || dur > 480) e.duracion = "La duración va en bloques de 30 minutos (30 a 480).";
    ["pequeno", "mediano", "grande"].forEach((t) => { const v = Number(s.precios?.[t]); if (!v || v < 1000 || v > 5000000) e["precio_" + t] = "Precio entre $1.000 y $5.000.000."; });
    return e;
  }
  function guardarServicio(provId, userId, s) {
    const p = asegurarDueno(provId, userId);
    const errores = validarServicio(s);
    if (Object.keys(errores).length) return { ok: false, errores };
    const limpio = { id: s.id || PC.uid("srv"), nombre: s.nombre.trim(), duracion: Number(s.duracion), precios: { pequeno: Number(s.precios.pequeno), mediano: Number(s.precios.mediano), grande: Number(s.precios.grande) } };
    const servicios = s.id ? p.servicios.map((x) => (x.id === s.id ? limpio : x)) : [...p.servicios, limpio];
    // El perfil se publica solo cuando tiene al menos un servicio y datos de contacto completos
    const activo = p.activo || (servicios.length > 0 && !!p.direccion);
    PC.db.actualizar("proveedores", provId, { servicios, activo });
    return { ok: true, servicio: limpio };
  }
  function eliminarServicio(provId, userId, servicioId) {
    const p = asegurarDueno(provId, userId);
    const activas = PC.db.buscar("solicitudes", (s) => s.proveedorId === provId && s.servicioId === servicioId && ["pendiente", "propuesta", "aceptada"].includes(s.estado));
    if (activas.length) return { ok: false, error: `Este servicio tiene ${activas.length} solicitud(es) activas. Respóndelas antes de eliminarlo.` };
    PC.db.actualizar("proveedores", provId, { servicios: p.servicios.filter((x) => x.id !== servicioId) });
    return { ok: true, eliminado: p.servicios.find((x) => x.id === servicioId) };
  }
  function restaurarServicio(provId, userId, servicio) {
    const p = asegurarDueno(provId, userId);
    PC.db.actualizar("proveedores", provId, { servicios: [...p.servicios, servicio] });
  }

  function guardarHorario(provId, userId, horario, capacidad, diasCerrados) {
    asegurarDueno(provId, userId);
    for (const h of horario) if (h && h.abre >= h.cierra) return { ok: false, error: "En cada día abierto, la hora de cierre debe ser después de la de apertura." };
    const cap = Number(capacidad);
    if (!cap || cap < 1 || cap > 20) return { ok: false, error: "La capacidad debe estar entre 1 y 20 mascotas por franja." };
    PC.db.actualizar("proveedores", provId, { horario, capacidad: cap, diasCerrados });
    return { ok: true };
  }
  function cambiarActivo(provId, userId, activo) {
    const p = asegurarDueno(provId, userId);
    if (activo && !p.servicios.length) return { ok: false, error: "Agrega al menos un servicio antes de publicar tu perfil." };
    PC.db.actualizar("proveedores", provId, { activo });
    return { ok: true };
  }

  PC.proveedores = { TAMANOS, TAMANOS_DETALLE, categoria, categorias, calificacion, precioDesde, listar, delUsuario, validarPerfil, guardarPerfil, validarServicio, guardarServicio, eliminarServicio, restaurarServicio, guardarHorario, cambiarActivo, normal };
})(window.PC);
