/* PetCare · Registro, inicio de sesión y sesión (RF1, RNF1, RNF2, RNF3).
   - Contraseña guardada como hash SHA-256 con sal (nunca en texto plano).
   - 3 intentos fallidos bloquean el correo 15 minutos y el mensaje no revela si el correo existe.
   - La sesión vence a los 30 minutos sin actividad. */
(function (PC) {
  "use strict";
  const MAX_INTENTOS = 3, BLOQUEO_MIN = 15, SESION_MIN = 30;
  const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const reglasClave = (c) => ({ largo: c.length >= 8, letra: /[a-záéíóúñ]/i.test(c), numero: /\d/.test(c) });
  const claveValida = (c) => Object.values(reglasClave(c)).every(Boolean);
  const telefonoValido = (t) => /^\d{7,10}$/.test(String(t).replace(/[\s-]/g, ""));

  function validarRegistro(d) {
    const e = {};
    if (!d.rol) e.rol = "Elige si eres dueño de mascota o proveedor.";
    if (!d.nombre || d.nombre.trim().length < 3) e.nombre = d.rol === "proveedor" ? "Escribe el nombre de tu negocio." : "Escribe tu nombre completo.";
    if (!RE_CORREO.test(d.email || "")) e.email = "Escribe un correo válido, por ejemplo nombre@correo.com.";
    else if (PC.db.buscar("usuarios", (u) => u.email === d.email.trim().toLowerCase()).length) e.email = "duplicado";
    if (!telefonoValido(d.telefono || "")) e.telefono = "Escribe un teléfono de 7 a 10 dígitos.";
    if (!d.barrio || !d.barrio.trim()) e.barrio = "Escribe tu barrio o zona.";
    if (d.rol === "proveedor" && !d.categoria) e.categoria = "Elige la categoría de tu servicio.";
    if (!claveValida(d.clave || "")) e.clave = "La contraseña no cumple las reglas.";
    if (!d.politica) e.politica = "Debes aceptar la política de tratamiento de datos para crear la cuenta.";
    return e;
  }

  function registrar(d) {
    const errores = validarRegistro(d);
    if (Object.keys(errores).length) return { ok: false, errores };
    const sal = PC.uid("sal");
    const u = PC.db.insertar("usuarios", {
      rol: d.rol, nombre: d.nombre.trim(), email: d.email.trim().toLowerCase(), telefono: d.telefono.trim(), barrio: d.barrio.trim(),
      sal, claveHash: PC.hashClave(d.clave, sal), aceptoPolitica: true, creado: new Date().toISOString(), tourVisto: false,
    });
    if (d.rol === "proveedor") {
      // El perfil nace inactivo: aparece en la búsqueda cuando el proveedor agrega al menos un servicio (RF2)
      PC.db.insertar("proveedores", {
        userId: u.id, nombre: u.nombre, categoria: d.categoria, barrio: u.barrio, direccion: "", telefono: u.telefono, whatsapp: u.telefono,
        descripcion: "", horario: [null, 1, 2, 3, 4, 5, 6].map((x) => (x ? { abre: "08:00", cierra: "17:00" } : null)), capacidad: 1, diasCerrados: [], activo: false, servicios: [], resenas: [],
      });
    }
    iniciarSesion(u);
    return { ok: true, usuario: u };
  }

  function iniciarSesion(u) { PC.db.set("sesion", { userId: u.id, ultima: Date.now() }); }

  function login(email, clave) {
    email = String(email || "").trim().toLowerCase();
    const intentos = PC.db.get("intentos", {});
    const reg = intentos[email] || { fallos: 0, hasta: 0 };
    if (reg.hasta > Date.now()) {
      const min = Math.ceil((reg.hasta - Date.now()) / 60000);
      return { ok: false, bloqueado: true, mensaje: `Por seguridad, el acceso con este correo está bloqueado. Intenta de nuevo en ${min} min.` };
    }
    const u = PC.db.buscar("usuarios", (x) => x.email === email)[0];
    if (u && u.claveHash === PC.hashClave(clave, u.sal)) {
      delete intentos[email]; PC.db.set("intentos", intentos);
      iniciarSesion(u);
      return { ok: true, usuario: u };
    }
    reg.fallos += 1;
    if (reg.fallos >= MAX_INTENTOS) { reg.hasta = Date.now() + BLOQUEO_MIN * 60000; reg.fallos = 0; }
    intentos[email] = reg; PC.db.set("intentos", intentos);
    if (reg.hasta > Date.now()) return { ok: false, bloqueado: true, mensaje: `Fallaste ${MAX_INTENTOS} veces. Por seguridad, el acceso queda bloqueado ${BLOQUEO_MIN} minutos.` };
    const quedan = MAX_INTENTOS - reg.fallos;
    return { ok: false, mensaje: `El correo o la contraseña no coinciden. Te ${quedan === 1 ? "queda 1 intento" : `quedan ${quedan} intentos`} antes del bloqueo temporal.` };
  }

  function sesion() {
    const s = PC.db.get("sesion");
    if (!s) return null;
    if (Date.now() - s.ultima > SESION_MIN * 60000) { PC.db.quitar("sesion"); PC.db.set("sesionExpirada", true); return null; }
    const u = PC.db.obtener("usuarios", s.userId);
    if (!u) { PC.db.quitar("sesion"); return null; }
    s.ultima = Date.now(); PC.db.set("sesion", s);   // cada página visitada cuenta como actividad
    return u;
  }

  // Control de acceso por rol (RNF2): si no corresponde, manda al inicio de sesión o a la página de su rol
  function exigir(rol) {
    const u = sesion();
    if (!u) { location.replace("login.html?volver=" + encodeURIComponent(location.pathname.split("/").pop() + location.search)); return null; }
    if (rol && u.rol !== rol) { location.replace(inicioDe(u)); return null; }
    return u;
  }
  const inicioDe = (u) => (u.rol === "proveedor" ? "panel.html" : "buscar.html");

  function salir() { PC.db.quitar("sesion"); location.href = "login.html"; }

  function cambiarClave(u, actual, nueva) {
    if (u.claveHash !== PC.hashClave(actual, u.sal)) return { ok: false, error: "La contraseña actual no es correcta." };
    if (!claveValida(nueva)) return { ok: false, error: "La nueva contraseña debe tener 8 caracteres o más, con letras y números." };
    const sal = PC.uid("sal");
    PC.db.actualizar("usuarios", u.id, { sal, claveHash: PC.hashClave(nueva, sal) });
    return { ok: true };
  }

  PC.auth = { registrar, login, sesion, exigir, salir, inicioDe, reglasClave, claveValida, telefonoValido, RE_CORREO, cambiarClave, SESION_MIN };
})(window.PC);
