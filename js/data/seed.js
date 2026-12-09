/* PetCare · Datos de demostración. Son FICTICIOS: negocios, personas y reseñas inventados para poder
   mostrar el MVP funcionando. Los nombres siguen los del prototipo de Figma (Actividad 2).
   Las fechas se calculan a partir de "hoy", así la demo siempre tiene solicitudes vigentes. */
(function (PC) {
  "use strict";
  const CLAVE_DEMO = "petcare123";
  const L_S = (abre, cierra) => [null, 1, 2, 3, 4, 5, 6].map((d) => (d === null ? null : { abre, cierra }));
  const L_V = (abre, cierra) => [null, 1, 2, 3, 4, 5, null].map((d) => (d === null ? null : { abre, cierra }));
  const TODOS = (abre, cierra) => [0, 1, 2, 3, 4, 5, 6].map(() => ({ abre, cierra }));

  function usuario(id, rol, nombre, email, telefono, barrio) {
    const sal = PC.uid("sal");
    return { id, rol, nombre, email, telefono, barrio, sal, claveHash: PC.hashClave(CLAVE_DEMO, sal), aceptoPolitica: true, creado: new Date(Date.now() - 40 * 864e5).toISOString(), tourVisto: false };
  }
  const srv = (id, nombre, duracion, p, m, g) => ({ id, nombre, duracion, precios: { pequeno: p, mediano: m, grande: g } });
  const res = (autor, estrellas, texto, dias) => ({ id: PC.uid("res"), autor, estrellas, texto, fecha: new Date(Date.now() - dias * 864e5).toISOString() });

  PC.seed = function () {
    const db = PC.db;
    db.reemplazar("categorias", [
      { id: "veterinaria", nombre: "Veterinaria", icono: "i-health", activa: true },
      { id: "peluqueria", nombre: "Peluquería", icono: "i-scissors", activa: true },
      { id: "paseo", nombre: "Paseo", icono: "i-walk", activa: true },
      { id: "cuidado", nombre: "Cuidado temporal", icono: "i-home", activa: true },
    ]);

    const usuarios = [
      usuario("u_laura", "dueno", "Laura Martínez", "laura@petcare.demo", "300 123 4567", "Modelia"),
      usuario("u_andres", "dueno", "Andrés Gómez", "andres@petcare.demo", "310 555 0192", "Salitre"),
      usuario("u_carolina", "dueno", "Carolina Rodríguez", "carolina@petcare.demo", "315 222 8890", "Fontibón"),
      usuario("u_patitas", "proveedor", "Peluquería Patitas", "patitas@petcare.demo", "301 444 1200", "Modelia"),
      usuario("u_luna", "proveedor", "Spa Canino Luna", "luna@petcare.demo", "302 777 3311", "Salitre"),
      usuario("u_grooming", "proveedor", "Grooming Express", "grooming@petcare.demo", "320 101 2020", "Fontibón"),
      usuario("u_vet", "proveedor", "Vet Amigos", "vetamigos@petcare.demo", "601 555 0101", "Fontibón"),
      usuario("u_camila", "proveedor", "Camila Paseos", "camila@petcare.demo", "312 909 4545", "Hayuelos"),
      usuario("u_hogar", "proveedor", "Cuidado Hogar Pet", "hogarpet@petcare.demo", "318 300 7788", "Cedritos"),
    ];
    db.reemplazar("usuarios", usuarios);

    db.reemplazar("mascotas", [
      { id: "m_max", duenoId: "u_laura", nombre: "Max", especie: "Perro", tamano: "mediano", edad: 3, raza: "Mestizo", observaciones: "Es nervioso con el secador." },
      { id: "m_rocky", duenoId: "u_andres", nombre: "Rocky", especie: "Perro", tamano: "grande", edad: 5, raza: "Labrador", observaciones: "" },
      { id: "m_luna", duenoId: "u_carolina", nombre: "Luna", especie: "Gato", tamano: "pequeno", edad: 4, raza: "Criollo", observaciones: "Vienen juntas con Sol." },
      { id: "m_sol", duenoId: "u_carolina", nombre: "Sol", especie: "Gato", tamano: "pequeno", edad: 2, raza: "Criollo", observaciones: "" },
    ]);

    db.reemplazar("proveedores", [
      { id: "p_patitas", userId: "u_patitas", nombre: "Peluquería Patitas", categoria: "peluqueria", barrio: "Modelia", direccion: "Cra. 75 # 24C-18", telefono: "301 444 1200", whatsapp: "301 444 1200",
        descripcion: "Peluquería canina y felina de barrio. Bañamos con productos hipoalergénicos y te enviamos foto cuando tu mascota está lista.",
        horario: L_S("08:00", "18:00"), capacidad: 2, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Baño y corte", 90, 35000, 45000, 60000), srv("s2", "Solo baño", 60, 25000, 35000, 45000), srv("s3", "Corte de uñas", 30, 15000, 15000, 20000)],
        resenas: [res("Andrés G.", 5, "Rocky salió feliz y muy bien peluqueado. Cumplieron la hora.", 12), res("Carolina R.", 5, "Me mandaron foto de las gatas apenas terminaron.", 20), res("Juliana P.", 4, "Buen servicio, el corte quedó un poco más corto de lo que pedí.", 33)] },
      { id: "p_luna", userId: "u_luna", nombre: "Spa Canino Luna", categoria: "peluqueria", barrio: "Salitre", direccion: "Av. Calle 24 # 68-50, local 3", telefono: "302 777 3311", whatsapp: "302 777 3311",
        descripcion: "Spa para perros con baño, hidratación y corte de raza. Atendemos con cita para que tu perro no espere.",
        horario: L_S("09:00", "17:00"), capacidad: 1, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Solo baño", 60, 40000, 45000, 55000), srv("s2", "Corte de raza", 120, 55000, 65000, 80000)],
        resenas: [res("Mateo L.", 5, "Muy cuidadosos con mi perrita mayor.", 9), res("Sofía V.", 4, "Bonito lugar, un poco caro.", 25)] },
      { id: "p_grooming", userId: "u_grooming", nombre: "Grooming Express", categoria: "peluqueria", barrio: "Fontibón", direccion: "Calle 17 # 99-30", telefono: "320 101 2020", whatsapp: "320 101 2020",
        descripcion: "Baño rápido en menos de una hora. Ideal si tienes poco tiempo entre semana.",
        horario: L_S("07:00", "19:00"), capacidad: 3, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Solo baño", 45, 30000, 35000, 42000), srv("s2", "Baño y corte", 75, 40000, 48000, 58000)],
        resenas: [res("Diego R.", 4, "Rápidos y amables.", 6)] },
      { id: "p_vet", userId: "u_vet", nombre: "Vet Amigos", categoria: "veterinaria", barrio: "Fontibón", direccion: "Cra. 100 # 22-15", telefono: "601 555 0101", whatsapp: "311 555 0101",
        descripcion: "Consulta general, vacunación y control de mascotas mayores. Médicos veterinarios con tarjeta profesional.",
        horario: L_S("08:00", "17:00"), capacidad: 2, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Consulta general", 30, 50000, 50000, 55000), srv("s2", "Vacunación", 30, 45000, 45000, 45000), srv("s3", "Control geriátrico", 60, 70000, 75000, 80000)],
        resenas: [res("Patricia H.", 5, "Atendieron muy bien a mi perro de 10 años, explicaron todo claro.", 15), res("Andrés G.", 4, "Puntuales con la cita.", 40)] },
      { id: "p_camila", userId: "u_camila", nombre: "Camila Paseos", categoria: "paseo", barrio: "Hayuelos", direccion: "Recoge en tu casa (Hayuelos, Modelia y Salitre)", telefono: "312 909 4545", whatsapp: "312 909 4545",
        descripcion: "Paseos en grupos pequeños de máximo 4 perros, con recogida en casa.",
        horario: L_V("06:00", "12:00"), capacidad: 4, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Paseo 1 hora", 60, 15000, 18000, 22000), srv("s2", "Paseo 30 minutos", 30, 10000, 12000, 15000)],
        resenas: [res("Sebastián T.", 5, "Me salva las mañanas, mi perro llega cansado y contento.", 4)] },
      { id: "p_hogar", userId: "u_hogar", nombre: "Cuidado Hogar Pet", categoria: "cuidado", barrio: "Cedritos", direccion: "Calle 140 # 11-45", telefono: "318 300 7788", whatsapp: "318 300 7788",
        descripcion: "Cuidado temporal en casa de familia, sin jaulas. Te enviamos fotos durante el día.",
        horario: TODOS("07:00", "19:00"), capacidad: 2, diasCerrados: [], activo: true,
        servicios: [srv("s1", "Guardería medio día (4 h)", 240, 35000, 40000, 50000), srv("s2", "Guardería día completo (8 h)", 480, 55000, 60000, 70000)],
        resenas: [] },
    ]);

    // --- Solicitudes de ejemplo ---
    const prov = db.obtener("proveedores", "p_patitas");
    const abiertoDesdeHoy = (n) => {   // n-ésimo día abierto a partir de mañana
      const d = PC.inicioDelDia(new Date()); let k = 0;
      while (true) { d.setDate(d.getDate() + 1); if (prov.horario[d.getDay()]) { k++; if (k === n) return new Date(d); } }
    };
    const abiertoAtras = (n) => {   // día abierto n días atrás o el anterior más cercano
      const d = PC.inicioDelDia(new Date()); d.setDate(d.getDate() - n);
      while (!prov.horario[d.getDay()]) d.setDate(d.getDate() - 1);
      return d;
    };
    const a = (fecha, hhmm) => { const d = new Date(fecha); const [h, m] = hhmm.split(":").map(Number); d.setHours(h, m, 0, 0); return d.toISOString(); };
    const haceMin = (m) => new Date(Date.now() - m * 60000).toISOString();
    const haceDias = (dd, hhmm = "10:00") => { const d = new Date(); d.setDate(d.getDate() - dd); return a(d, hhmm); };
    let n = 1000;
    const sol = (o) => ({ id: PC.uid("sol"), codigo: "PC-" + (++n), notas: "", historial: [{ estado: "pendiente", fecha: o.creada }], ...o });

    const s = [
      sol({ duenoId: "u_laura", proveedorId: "p_patitas", servicioId: "s1", mascotaId: "m_max", inicio: a(abiertoDesdeHoy(1), "10:30"), duracion: 90, precio: 45000, notas: "Max es nervioso con el secador.", contactoNombre: "Laura Martínez", contactoTelefono: "300 123 4567", estado: "pendiente", creada: haceMin(25) }),
      sol({ duenoId: "u_andres", proveedorId: "p_patitas", servicioId: "s2", mascotaId: "m_rocky", inicio: a(abiertoDesdeHoy(2), "14:30"), duracion: 60, precio: 45000, contactoNombre: "Andrés Gómez", contactoTelefono: "310 555 0192", estado: "pendiente", creada: haceMin(15) }),
      sol({ duenoId: "u_carolina", proveedorId: "p_patitas", servicioId: "s3", mascotaId: "m_luna", inicio: a(abiertoDesdeHoy(3), "09:00"), duracion: 30, precio: 15000, notas: "Son dos, vienen juntas.", contactoNombre: "Carolina Rodríguez", contactoTelefono: "315 222 8890", estado: "pendiente", creada: haceMin(5) }),
      sol({ duenoId: "u_andres", proveedorId: "p_patitas", servicioId: "s1", mascotaId: "m_rocky", inicio: a(abiertoDesdeHoy(2), "08:00"), duracion: 90, precio: 60000, contactoNombre: "Andrés Gómez", contactoTelefono: "310 555 0192", estado: "aceptada", creada: haceDias(1, "18:00"), respondidaEn: haceDias(1, "18:40") }),
      sol({ duenoId: "u_laura", proveedorId: "p_vet", servicioId: "s2", mascotaId: "m_max", inicio: a(abiertoDesdeHoy(4), "11:00"), duracion: 30, precio: 45000, contactoNombre: "Laura Martínez", contactoTelefono: "300 123 4567", estado: "aceptada", creada: haceDias(1, "09:00"), respondidaEn: haceDias(1, "11:15") }),
      sol({ duenoId: "u_laura", proveedorId: "p_patitas", servicioId: "s2", mascotaId: "m_max", inicio: a(abiertoAtras(9), "15:00"), duracion: 60, precio: 35000, contactoNombre: "Laura Martínez", contactoTelefono: "300 123 4567", estado: "completada", creada: haceDias(10, "08:00"), respondidaEn: haceDias(10, "09:10") }),
    ];
    // Historial del último mes y medio para que los reportes del proveedor tengan datos
    const clientes = [["u_andres", "m_rocky", "grande", "Andrés Gómez"], ["u_carolina", "m_luna", "pequeno", "Carolina Rodríguez"], ["u_laura", "m_max", "mediano", "Laura Martínez"]];
    const finales = ["completada", "completada", "rechazada", "completada", "cancelada", "completada", "expirada", "completada", "rechazada", "completada", "completada", "completada"];
    const motivos = ["No tengo cupo a esa hora", "No atiendo ese tipo o tamaño de mascota"];
    finales.forEach((estado, i) => {
      const [duenoId, mascotaId, tam, nombre] = clientes[i % 3];
      const servicio = prov.servicios[i % 3];
      const dias = 12 + i * 3;
      const creada = haceDias(dias + 1, `0${8 + (i % 2)}:${i % 2 ? "30" : "00"}`);
      const respMin = [20, 45, 90, 35, 60, 15, 0, 120, 30, 50, 25, 40][i];
      const o = { duenoId, proveedorId: "p_patitas", servicioId: servicio.id, mascotaId, inicio: a(abiertoAtras(dias), `${9 + (i % 6)}:00`), duracion: servicio.duracion, precio: servicio.precios[tam], contactoNombre: nombre, contactoTelefono: "", estado, creada };
      if (estado !== "expirada") o.respondidaEn = new Date(new Date(creada).getTime() + respMin * 60000).toISOString();
      if (estado === "rechazada") o.motivo = motivos[i % 2];
      if (estado === "cancelada") o.motivo = "Tuve un viaje de última hora";
      s.push(sol(o));
    });
    s.forEach((x) => { if (x.estado !== "pendiente") x.historial.push({ estado: x.estado, fecha: x.respondidaEn || x.inicio, motivo: x.motivo }); });
    db.reemplazar("solicitudes", s);

    db.reemplazar("notificaciones", [
      { id: PC.uid("not"), userId: "u_laura", texto: "Vet Amigos aceptó tu solicitud de Vacunación para Max.", link: "mis-solicitudes.html", fecha: haceDias(1, "11:20"), leida: false },
      { id: PC.uid("not"), userId: "u_patitas", texto: "Nueva solicitud de Carolina Rodríguez: Corte de uñas para Luna.", link: "panel.html", fecha: haceMin(5), leida: false },
    ]);
    db.set("sembrado", { fecha: new Date().toISOString(), version: 1 });
  };
})(window.PC);
