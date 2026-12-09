/* PetCare · Cálculo de cupos (RF3, RF5, RF6, RF7; reglas RN1 y RN2).
   - El horario se divide en franjas de 30 minutos.
   - La capacidad es cuántas mascotas atiende el proveedor a la vez en cada franja.
   - Un servicio de 90 minutos ocupa 3 franjas seguidas (RN1).
   - Las solicitudes pendientes, aceptadas o con nueva hora propuesta ocupan su cupo (RN2).
   - Solo se ofrecen horas que empiecen al menos 2 horas después de ahora, porque una solicitud
     pendiente vence 2 horas antes de la cita (RN3) y no tendría sentido crearla ya vencida. */
(function (PC) {
  "use strict";
  const FRANJA = 30;                  // minutos
  const ANTICIPACION_MIN = 120;       // minutos
  const ESTADOS_QUE_OCUPAN = ["pendiente", "aceptada", "propuesta"];

  const aMinutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

  function horarioDelDia(prov, fecha) {
    const d = new Date(fecha);
    if ((prov.diasCerrados || []).includes(PC.claveDia(d))) return null;
    return prov.horario[d.getDay()] || null;
  }

  // Cuántas mascotas hay en cada franja de ese día. Devuelve un mapa { minutoDelDia: cantidad }.
  function ocupacion(provId, fecha, excluirId) {
    const mapa = {};
    PC.db.buscar("solicitudes", (s) => s.proveedorId === provId && s.id !== excluirId && ESTADOS_QUE_OCUPAN.includes(s.estado)).forEach((s) => {
      const inicio = new Date(s.estado === "propuesta" && s.propuesta ? s.propuesta.inicio : s.inicio);
      if (!PC.mismaFecha(inicio, fecha)) return;
      const desde = inicio.getHours() * 60 + inicio.getMinutes();
      for (let m = desde; m < desde + s.duracion; m += FRANJA) mapa[m] = (mapa[m] || 0) + 1;
    });
    return mapa;
  }

  // Horas de inicio con cupo para un servicio de cierta duración (lista de Date)
  function horasDisponibles(prov, fecha, duracion, excluirId) {
    const h = horarioDelDia(prov, fecha);
    if (!h) return [];
    const ocu = ocupacion(prov.id, fecha, excluirId);
    const abre = aMinutos(h.abre), cierra = aMinutos(h.cierra);
    const limite = Date.now() + ANTICIPACION_MIN * 60000;
    const base = PC.inicioDelDia(fecha);
    const horas = [];
    for (let m = abre; m + duracion <= cierra; m += FRANJA) {
      const inicio = new Date(base.getTime() + m * 60000);
      if (inicio.getTime() < limite) continue;
      let libre = true;
      for (let k = m; k < m + duracion; k += FRANJA) if ((ocu[k] || 0) >= prov.capacidad) { libre = false; break; }
      if (libre) horas.push(inicio);
    }
    return horas;
  }

  // Estado de un día para la tira de cupos: cerrado, sin cupo, pocos cupos (1 a 3) o con cupo
  function estadoDia(prov, fecha, duracion) {
    if (!horarioDelDia(prov, fecha)) return { estado: "cerrado", cupos: 0 };
    const n = horasDisponibles(prov, fecha, duracion).length;
    return { estado: n === 0 ? "sin" : n <= 3 ? "pocos" : "con", cupos: n };
  }

  function proximosDias(prov, duracion, cantidad = 7) {
    const hoy = PC.inicioDelDia(new Date());
    return Array.from({ length: cantidad }, (_, i) => {
      const fecha = new Date(hoy); fecha.setDate(hoy.getDate() + i);
      return { fecha, ...estadoDia(prov, fecha, duracion) };
    });
  }

  function proximoCupo(prov, duracion) {
    const dias = proximosDias(prov, duracion, 14);
    for (const d of dias) { if (d.cupos) return horasDisponibles(prov, d.fecha, duracion)[0]; }
    return null;
  }

  const duracionMinima = (prov) => Math.min(...prov.servicios.map((s) => s.duracion), 480);

  function estaDisponible(prov, inicio, duracion, excluirId) {
    return horasDisponibles(prov, inicio, duracion, excluirId).some((h) => h.getTime() === new Date(inicio).getTime());
  }

  PC.cupos = { FRANJA, horarioDelDia, horasDisponibles, estadoDia, proximosDias, proximoCupo, duracionMinima, estaDisponible, ESTADOS_QUE_OCUPAN };
})(window.PC);
