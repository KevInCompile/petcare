/* PetCare · Capa de datos. Guarda cada colección como JSON en localStorage.
   Es el único archivo que sabe dónde viven los datos: si después se conecta una API o una base de datos,
   solo cambia este archivo y los servicios siguen igual (RNF12, estructura por capas). */
(function (PC) {
  "use strict";
  const PREFIJO = "petcare:v1:";
  const COLECCIONES = ["usuarios", "proveedores", "mascotas", "solicitudes", "notificaciones", "categorias"];

  function leer(col) {
    try { return JSON.parse(localStorage.getItem(PREFIJO + col)) || []; }
    catch (e) { return []; }
  }
  function escribir(col, filas) {
    try { localStorage.setItem(PREFIJO + col, JSON.stringify(filas)); }
    catch (e) { throw new Error("No se pudieron guardar los datos. Revisa que el navegador permita el almacenamiento local."); }
  }

  const db = {
    todos: (col) => leer(col),
    buscar: (col, fn) => leer(col).filter(fn),
    obtener: (col, id) => leer(col).find((f) => f.id === id) || null,
    insertar(col, fila) {
      const filas = leer(col);
      const nueva = { id: fila.id || PC.uid(col.slice(0, 3)), ...fila };
      filas.push(nueva); escribir(col, filas);
      return nueva;
    },
    actualizar(col, id, cambios) {
      const filas = leer(col); const i = filas.findIndex((f) => f.id === id);
      if (i < 0) return null;
      filas[i] = { ...filas[i], ...(typeof cambios === "function" ? cambios(filas[i]) : cambios) };
      escribir(col, filas);
      return filas[i];
    },
    eliminar(col, id) { escribir(col, leer(col).filter((f) => f.id !== id)); },
    reemplazar: (col, filas) => escribir(col, filas),
    // Valores sueltos (sesión, intentos de inicio de sesión, borradores)
    get(clave, porDefecto = null) { try { const v = localStorage.getItem(PREFIJO + clave); return v === null ? porDefecto : JSON.parse(v); } catch (e) { return porDefecto; } },
    set(clave, valor) { try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); } catch (e) { /* almacenamiento bloqueado */ } },
    quitar(clave) { try { localStorage.removeItem(PREFIJO + clave); } catch (e) { /* nada */ } },
    inicializado: () => !!db.get("sembrado"),
    reiniciar() {
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO)).forEach((k) => localStorage.removeItem(k));
      PC.seed();
    },
    COLECCIONES,
  };
  PC.db = db;
})(window.PC);
