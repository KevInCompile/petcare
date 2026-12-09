/* PetCare · Solicitudes de servicio: la funcionalidad principal del MVP.
   Implementa el ciclo de vida de la Figura 1 de la Actividad 2 (RF7 a RF10, RF14 a RF17)
   y las reglas de negocio RN2, RN3, RN5, RN6, RN7, RN8 y RN12. */
(function (PC) {
  "use strict";
  const DESHACER_MIN = 5;
  const VENCE_HORAS = 24, VENCE_ANTES_MIN = 120;

  const ESTADOS = {
    pendiente: { nombre: "Pendiente", icono: "i-clock", dueno: "El proveedor aún no responde. Si no responde a tiempo, la solicitud vence sola y se libera el cupo." },
    aceptada: { nombre: "Aceptada", icono: "i-check", dueno: "¡Listo! Tu cita está confirmada. Recuerda que el pago se hace directamente al proveedor." },
    rechazada: { nombre: "Rechazada", icono: "i-x", dueno: "El proveedor no puede atender esta solicitud. Puedes buscar otra opción con cupo." },
    propuesta: { nombre: "Nueva hora propuesta", icono: "i-refresh", dueno: "El proveedor no puede a la hora que pediste, pero te propone otra. Acéptala o descártala." },
    cancelada: { nombre: "Cancelada", icono: "i-x", dueno: "Esta solicitud se canceló y el cupo quedó libre." },
    expirada: { nombre: "Expirada", icono: "i-clock", dueno: "Nadie respondió a tiempo, así que la solicitud venció y se liberó el cupo." },
    completada: { nombre: "Completada", icono: "i-star", dueno: "El servicio ya se prestó. Si quieres, califícalo para orientar a otros dueños." },
  };
  const MOTIVOS_RECHAZO = ["No tengo cupo a esa hora", "No atiendo ese tipo o tamaño de mascota", "El servicio no está disponible por ahora", "Otro motivo"];
  const MOTIVO_SIN_PROPUESTA = "No atiendo ese tipo o tamaño de mascota";   // RN6

  const ahora = () => Date.now();
  const iso = (d) => new Date(d).toISOString();

  function enriquecer(s) {
    const prov = PC.db.obtener("proveedores", s.proveedorId);
    return { s, prov, servicio: prov ? prov.servicios.find((x) => x.id === s.servicioId) || { nombre: "Servicio eliminado", duracion: s.duracion } : null,
      mascota: PC.db.obtener("mascotas", s.mascotaId), dueno: PC.db.obtener("usuarios", s.duenoId) };
  }

  // RN5: mientras corre el plazo para deshacer, el dueño sigue viendo la solicitud como pendiente
  const estadoVisible = (s, rol) => (rol === "dueno" && s.deshacerHasta && new Date(s.deshacerHasta).getTime() > ahora() ? s.estadoAnterior : s.estado);

  function venceEl(s) {
    if (s.estado === "pendiente") return new Date(Math.min(new Date(s.creada).getTime() + VENCE_HORAS * 36e5, new Date(s.inicio).getTime() - VENCE_ANTES_MIN * 60000));
    if (s.estado === "propuesta") return new Date(Math.min(new Date(s.propuesta.creada).getTime() + VENCE_HORAS * 36e5, new Date(s.propuesta.inicio).getTime() - VENCE_ANTES_MIN * 60000));
    return null;
  }

  function nuevoCodigo() {
    const usados = new Set(PC.db.todos("solicitudes").map((s) => s.codigo));
    let c; do { c = "PC-" + Math.floor(1000 + Math.random() * 9000); } while (usados.has(c));
    return c;
  }

  function cambiarEstado(s, estado, extra = {}) {
    const historial = [...(s.historial || []), { estado, fecha: iso(ahora()), motivo: extra.motivo }];
    return PC.db.actualizar("solicitudes", s.id, { ...extra, estado, historial });
  }

  /* ---------- Dueño ---------- */
  function validarNueva(u, d) {
    const e = {};
    const prov = PC.db.obtener("proveedores", d.proveedorId);
    if (!prov || !prov.activo) { e.general = "Este proveedor ya no está disponible."; return { e }; }
    const servicio = prov.servicios.find((x) => x.id === d.servicioId);
    if (!servicio) e.servicio = "Elige un servicio.";
    const mascota = PC.db.obtener("mascotas", d.mascotaId);
    if (!mascota || mascota.duenoId !== u.id) e.mascota = "Elige para cuál de tus mascotas es el servicio.";
    if (!d.inicio) e.hora = "Elige una hora con cupo.";
    if ((d.notas || "").length > 300) e.notas = "Las notas tienen máximo 300 caracteres.";
    if (!d.contactoNombre || d.contactoNombre.trim().length < 3) e.contactoNombre = "Escribe tu nombre.";
    if (!PC.auth.telefonoValido(d.contactoTelefono || "")) e.contactoTelefono = "Escribe un teléfono de 7 a 10 dígitos para que el proveedor pueda contactarte.";
    return { e, prov, servicio, mascota };
  }

  function crear(u, d) {
    if (!u || u.rol !== "dueno") return { ok: false, errores: { general: "Inicia sesión como dueño de mascota para solicitar un servicio." } };
    const { e, prov, servicio, mascota } = validarNueva(u, d);
    if (Object.keys(e).length) return { ok: false, errores: e };
    // RN2: se vuelve a comprobar el cupo justo antes de guardar, por si otra persona tomó la hora
    if (!PC.cupos.estaDisponible(prov, d.inicio, servicio.duracion)) {
      return { ok: false, horaOcupada: true, errores: { hora: `Alguien tomó las ${PC.hora(d.inicio)} mientras llenabas el formulario. Elige otra hora; lo demás sigue igual.` } };
    }
    const s = PC.db.insertar("solicitudes", {
      codigo: nuevoCodigo(), duenoId: u.id, proveedorId: prov.id, servicioId: servicio.id, mascotaId: mascota.id,
      inicio: iso(d.inicio), duracion: servicio.duracion, precio: servicio.precios[mascota.tamano], notas: (d.notas || "").trim(),
      contactoNombre: d.contactoNombre.trim(), contactoTelefono: d.contactoTelefono.trim(), estado: "pendiente", creada: iso(ahora()),
      historial: [{ estado: "pendiente", fecha: iso(ahora()) }],
    });
    PC.notificaciones.crear(prov.userId, `Nueva solicitud de ${u.nombre}: ${servicio.nombre} para ${mascota.nombre}, ${PC.fechaHora(s.inicio)}`, "panel.html");
    return { ok: true, solicitud: s };
  }

  function propiaDelDueno(id, userId) {
    const s = PC.db.obtener("solicitudes", id);
    if (!s || s.duenoId !== userId) throw new Error("No encontramos esta solicitud en tu cuenta.");
    return s;
  }

  function cancelarPorDueno(id, userId, motivo) {
    const s = propiaDelDueno(id, userId);
    const visible = estadoVisible(s, "dueno");
    if (!["pendiente", "aceptada", "propuesta"].includes(visible)) return { ok: false, error: "Esta solicitud ya no se puede cancelar." };
    if (s.estado === "aceptada" && !(motivo || "").trim()) return { ok: false, error: "Para cancelar una cita aceptada debes contar el motivo (RN7)." };
    const tardia = s.estado === "aceptada" && new Date(s.inicio).getTime() - ahora() < VENCE_ANTES_MIN * 60000;
    const r = cambiarEstado(s, "cancelada", { motivo: (motivo || "").trim(), canceladaPor: "dueno", cancelacionTardia: tardia, deshacerHasta: null, avisoPendiente: null });
    const { prov, servicio, mascota } = enriquecer(r);
    PC.notificaciones.crear(prov.userId, `${r.contactoNombre} canceló ${servicio.nombre} para ${mascota ? mascota.nombre : "su mascota"} (${PC.fechaHora(r.inicio)}).${motivo ? " Motivo: " + motivo : ""}`, "panel.html");
    return { ok: true, tardia };
  }

  function aceptarPropuesta(id, userId) {
    const s = propiaDelDueno(id, userId);
    if (estadoVisible(s, "dueno") !== "propuesta") return { ok: false, error: "Esta propuesta ya no está vigente." };
    const r = cambiarEstado(s, "aceptada", { inicio: s.propuesta.inicio, inicioOriginal: s.inicio });
    const { prov, servicio } = enriquecer(r);
    PC.notificaciones.crear(prov.userId, `${r.contactoNombre} aceptó la nueva hora para ${servicio.nombre}: ${PC.fechaHora(r.inicio)}`, "panel.html");
    return { ok: true };
  }

  function calificar(id, userId, estrellas, comentario) {
    const s = propiaDelDueno(id, userId);
    if (s.estado !== "completada") return { ok: false, error: "Solo puedes calificar servicios completados (RN8)." };
    if (s.resena) return { ok: false, error: "Ya calificaste este servicio." };
    estrellas = Number(estrellas);
    if (!(estrellas >= 1 && estrellas <= 5)) return { ok: false, error: "Elige de 1 a 5 estrellas." };
    if ((comentario || "").length > 300) return { ok: false, error: "El comentario tiene máximo 300 caracteres." };
    const u = PC.db.obtener("usuarios", userId);
    const partes = u.nombre.split(" ");
    const resena = { id: PC.uid("res"), autor: partes[0] + (partes[1] ? " " + partes[1][0] + "." : ""), estrellas, texto: (comentario || "").trim(), fecha: iso(ahora()), solicitudId: s.id };
    PC.db.actualizar("proveedores", s.proveedorId, (p) => ({ resenas: [resena, ...(p.resenas || [])] }));
    PC.db.actualizar("solicitudes", s.id, { resena: { estrellas, texto: resena.texto } });
    const prov = PC.db.obtener("proveedores", s.proveedorId);
    PC.notificaciones.crear(prov.userId, `${u.nombre} calificó su servicio con ${estrellas} de 5 estrellas.`, "reportes.html");
    return { ok: true };
  }

  /* ---------- Proveedor ---------- */
  function propiaDelProveedor(id, userId) {
    const s = PC.db.obtener("solicitudes", id);
    const prov = s && PC.db.obtener("proveedores", s.proveedorId);
    if (!s || !prov || prov.userId !== userId) throw new Error("Esta solicitud no pertenece a tu negocio.");
    return { s, prov };
  }

  function aceptar(id, userId, precio) {
    const { s } = propiaDelProveedor(id, userId);
    if (s.estado !== "pendiente") return { ok: false, error: "Esta solicitud ya fue respondida o venció." };
    precio = Number(precio || s.precio);
    if (!(precio >= 1000)) return { ok: false, error: "Confirma un precio válido." };
    const { servicio, mascota } = enriquecer(s);
    const r = cambiarEstado(s, "aceptada", {
      precio, estadoAnterior: "pendiente", respondidaEn: iso(ahora()), deshacerHasta: iso(ahora() + DESHACER_MIN * 60000),
      avisoPendiente: { texto: `${enriquecer(s).prov.nombre} aceptó tu solicitud ${s.codigo}: ${servicio.nombre} para ${mascota ? mascota.nombre : "tu mascota"}, ${PC.fechaHora(s.inicio)} Precio confirmado: ${PC.precio(precio)}.` },
    });
    return { ok: true, solicitud: r };
  }

  function rechazar(id, userId, motivo, propuestaInicio) {
    const { s, prov } = propiaDelProveedor(id, userId);
    if (s.estado !== "pendiente") return { ok: false, error: "Esta solicitud ya fue respondida o venció." };
    if (!MOTIVOS_RECHAZO.includes(motivo)) return { ok: false, error: "Elige el motivo del rechazo." };
    const { servicio } = enriquecer(s);
    const base = { estadoAnterior: "pendiente", respondidaEn: iso(ahora()), deshacerHasta: iso(ahora() + DESHACER_MIN * 60000), motivo };
    if (propuestaInicio && motivo !== MOTIVO_SIN_PROPUESTA) {
      if (!PC.cupos.estaDisponible(prov, propuestaInicio, s.duracion, s.id)) return { ok: false, error: "La hora que propones ya no tiene cupo. Elige otra." };
      const r = cambiarEstado(s, "propuesta", { ...base, propuesta: { inicio: iso(propuestaInicio), creada: iso(ahora()) },
        avisoPendiente: { texto: `${prov.nombre} no puede a las ${PC.hora(s.inicio)} y te propone ${PC.fechaHora(propuestaInicio)} para ${servicio.nombre}. Respóndele en Mis solicitudes.` } });
      return { ok: true, solicitud: r };
    }
    const r = cambiarEstado(s, "rechazada", { ...base, avisoPendiente: { texto: `${prov.nombre} rechazó tu solicitud ${s.codigo} (${servicio.nombre}). Motivo: ${motivo}.` } });
    return { ok: true, solicitud: r };
  }

  function deshacer(id, userId) {
    const { s } = propiaDelProveedor(id, userId);
    if (!s.deshacerHasta || new Date(s.deshacerHasta).getTime() <= ahora()) return { ok: false, error: "Ya pasaron los 5 minutos para deshacer." };
    const historial = (s.historial || []).slice(0, -1);
    PC.db.actualizar("solicitudes", s.id, { estado: s.estadoAnterior, historial, deshacerHasta: null, avisoPendiente: null, respondidaEn: null, motivo: null, propuesta: null, estadoAnterior: null });
    return { ok: true };
  }

  function marcarAtendida(id, userId) {
    const { s } = propiaDelProveedor(id, userId);
    if (s.estado !== "aceptada") return { ok: false, error: "Solo se marcan como atendidas las citas aceptadas." };
    if (new Date(s.inicio).getTime() > ahora()) return { ok: false, error: "La cita aún no ha empezado." };
    cambiarEstado(s, "completada", {});
    const { prov, servicio } = enriquecer(s);
    PC.notificaciones.crear(s.duenoId, `${prov.nombre} marcó como atendido ${servicio.nombre}. ¿Nos cuentas cómo te fue?`, "mis-solicitudes.html");
    return { ok: true };
  }

  function cancelarPorProveedor(id, userId, motivo) {
    const { s, prov } = propiaDelProveedor(id, userId);
    if (s.estado !== "aceptada") return { ok: false, error: "Solo puedes cancelar citas aceptadas." };
    if (!(motivo || "").trim()) return { ok: false, error: "El motivo es obligatorio." };
    const tardia = new Date(s.inicio).getTime() - ahora() < VENCE_ANTES_MIN * 60000;
    cambiarEstado(s, "cancelada", { motivo: motivo.trim(), canceladaPor: "proveedor", cancelacionTardia: tardia, deshacerHasta: null, avisoPendiente: null });
    PC.notificaciones.crear(s.duenoId, `${prov.nombre} canceló tu cita del ${PC.fechaHora(s.inicio)} Motivo: ${motivo.trim()}. Puedes solicitar otra hora.`, "mis-solicitudes.html");
    return { ok: true, tardia };
  }

  /* ---------- Mantenimiento: vencimientos, citas cumplidas y avisos diferidos ---------- */
  function mantenimiento() {
    const t = ahora();
    PC.db.todos("solicitudes").forEach((s) => {
      if (s.avisoPendiente && s.deshacerHasta && new Date(s.deshacerHasta).getTime() <= t) {
        PC.notificaciones.crear(s.duenoId, s.avisoPendiente.texto, "mis-solicitudes.html");
        PC.db.actualizar("solicitudes", s.id, { avisoPendiente: null, deshacerHasta: null });
      }
      const vence = venceEl(s);
      if (vence && t >= vence.getTime()) {   // RN3
        const x = cambiarEstado(PC.db.obtener("solicitudes", s.id), "expirada", { deshacerHasta: null, avisoPendiente: null });
        const { prov, servicio } = enriquecer(x);
        PC.notificaciones.crear(x.duenoId, `Tu solicitud ${x.codigo} (${servicio.nombre} en ${prov.nombre}) venció sin respuesta. El cupo quedó libre y puedes solicitar de nuevo.`, "mis-solicitudes.html");
        PC.notificaciones.crear(prov.userId, `La solicitud ${x.codigo} de ${x.contactoNombre} venció sin respuesta.`, "panel.html");
      }
      if (s.estado === "aceptada" && t >= new Date(s.inicio).getTime() + s.duracion * 60000 && !(s.deshacerHasta && new Date(s.deshacerHasta).getTime() > t)) {   // RN12
        cambiarEstado(PC.db.obtener("solicitudes", s.id), "completada", {});
      }
    });
  }

  const delDueno = (userId) => PC.db.buscar("solicitudes", (s) => s.duenoId === userId).sort((a, b) => new Date(b.creada) - new Date(a.creada));
  const delProveedor = (provId) => PC.db.buscar("solicitudes", (s) => s.proveedorId === provId);

  PC.solicitudes = { ESTADOS, MOTIVOS_RECHAZO, MOTIVO_SIN_PROPUESTA, DESHACER_MIN, enriquecer, estadoVisible, venceEl, crear, cancelarPorDueno, aceptarPropuesta, calificar, aceptar, rechazar, deshacer, marcarAtendida, cancelarPorProveedor, mantenimiento, delDueno, delProveedor };
})(window.PC);
