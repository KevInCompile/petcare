/* PetCare · Mascotas del dueño (RF13, HU-09). El tamaño define el precio de referencia (RN4). */
(function (PC) {
  "use strict";
  const ESPECIES = ["Perro", "Gato", "Otro"];
  function validar(m) {
    const e = {};
    if (!m.nombre || !m.nombre.trim()) e.nombre = "Escribe el nombre de tu mascota.";
    if (!ESPECIES.includes(m.especie)) e.especie = "Elige la especie.";
    if (!["pequeno", "mediano", "grande"].includes(m.tamano)) e.tamano = "Elige el tamaño: define el precio de referencia.";
    if (m.edad !== "" && m.edad != null && (isNaN(m.edad) || m.edad < 0 || m.edad > 30)) e.edad = "Escribe una edad entre 0 y 30 años.";
    if ((m.observaciones || "").length > 200) e.observaciones = "Máximo 200 caracteres.";
    return e;
  }
  PC.mascotas = {
    ESPECIES, validar,
    delDueno: (duenoId) => PC.db.buscar("mascotas", (m) => m.duenoId === duenoId),
    guardar(duenoId, m) {
      const errores = validar(m);
      if (Object.keys(errores).length) return { ok: false, errores };
      const datos = { duenoId, nombre: m.nombre.trim(), especie: m.especie, tamano: m.tamano, edad: m.edad === "" ? "" : Number(m.edad), raza: (m.raza || "").trim(), observaciones: (m.observaciones || "").trim() };
      if (m.id) {
        const actual = PC.db.obtener("mascotas", m.id);
        if (!actual || actual.duenoId !== duenoId) return { ok: false, errores: { nombre: "No puedes editar esta mascota." } };
        return { ok: true, mascota: PC.db.actualizar("mascotas", m.id, datos) };
      }
      return { ok: true, mascota: PC.db.insertar("mascotas", datos) };
    },
    eliminar(duenoId, id) {
      const m = PC.db.obtener("mascotas", id);
      if (!m || m.duenoId !== duenoId) return { ok: false, error: "No puedes eliminar esta mascota." };
      const activas = PC.db.buscar("solicitudes", (s) => s.mascotaId === id && ["pendiente", "propuesta", "aceptada"].includes(s.estado));
      if (activas.length) return { ok: false, error: `${m.nombre} tiene solicitudes activas. Cancélalas antes de eliminarla.` };
      PC.db.eliminar("mascotas", id);
      return { ok: true };
    },
    etiqueta: (m) => (m ? `${m.nombre} · ${m.especie.toLowerCase()} ${PC.proveedores.TAMANOS[m.tamano]}` : "Mascota eliminada"),
  };
})(window.PC);
