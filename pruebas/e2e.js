// Prueba de extremo a extremo del MVP con Chrome sin interfaz. Abre los .html como archivos locales.
const { chromium } = require("playwright-core");
const path = require("path"), fs = require("fs");
const BASE = "file://" + path.resolve(__dirname, "..") + "/";
const CAP = process.env.CAPTURAS || path.resolve(__dirname, "capturas") + "/";
fs.mkdirSync(CAP, { recursive: true });
const log = (...a) => console.log("•", ...a);
let fallos = 0;
const ok = (cond, msg) => { if (cond) log("OK", msg); else { fallos++; console.log("✗ FALLA", msg); } };

(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: "es-CO", timezoneId: "America/Bogota", acceptDownloads: true });
  // Solo para las capturas de página completa: la barra superior y el menú lateral no se quedan pegados
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".topnav,.topbar{position:static!important}.sidebar{position:static!important;height:auto!important}"; document.head.appendChild(st); }));
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text())) errores.push(m.text()); });
  page.on("dialog", (d) => d.accept());

  await page.goto(BASE + "index.html"); await page.waitForURL(/login\.html/);
  ok(await page.isVisible("#login-form"), "index redirige a login");
  // validación vacía
  await page.click("#login-form button[type=submit]");
  ok(await page.isVisible("#email-msg"), "login muestra error de correo vacío");
  // credenciales malas
  await page.fill("#email", "laura@petcare.demo"); await page.fill("#clave", "mala1234"); await page.click("#login-form button[type=submit]");
  ok((await page.textContent("#login-alert")).includes("quedan 2 intentos"), "login: intentos restantes");
  await page.screenshot({ path: CAP + "01_login_error.png" });
  await page.click('[data-demo="laura@petcare.demo"]'); await page.click("#login-form button[type=submit]");
  await page.waitForURL(/buscar\.html/);
  await page.waitForSelector(".prov-card");
  const n = await page.$$eval(".prov-card", (x) => x.length);
  ok(n >= 5, `buscar muestra ${n} proveedores`);
  ok((await page.textContent("#t-hero")).includes("Max"), "hero personalizado con la mascota");
  await page.screenshot({ path: CAP + "02_buscar_escritorio.png", fullPage: true });
  // filtro categoría
  await page.click('#cats [data-cat="veterinaria"]'); await page.waitForTimeout(400);
  ok((await page.$$eval(".prov-card", (x) => x.length)) === 1, "filtro veterinaria deja 1");
  // estado vacío
  await page.fill("#barrio", "Usaquén"); await page.click("#buscador button[type=submit]"); await page.waitForTimeout(400);
  ok(await page.isVisible(".vacio"), "estado vacío E01 visible");
  await page.screenshot({ path: CAP + "03_buscar_sin_resultados.png" });
  await page.click('[data-limpiar="todo"]'); await page.waitForTimeout(400);
  ok((await page.$$eval(".prov-card", (x) => x.length)) >= 5, "limpiar filtros vuelve a mostrar todos");
  // detalle
  await page.click('.prov-card a[href*="p_patitas"]'); await page.waitForURL(/proveedor\.html/);
  ok((await page.textContent("h1")).includes("Peluquería Patitas"), "detalle del proveedor");
  await page.screenshot({ path: CAP + "04_detalle_proveedor.png", fullPage: true });
  await page.click('aside a[href^="solicitar.html"]'); await page.waitForURL(/solicitar\.html/);
  await page.selectOption("#servicio", "s2");
  // elegir el último día con cupo y la primera hora
  const dias = await page.$$('button.day:not([aria-disabled="true"])');
  await dias[dias.length - 1].click();
  await page.click("[data-hora] >> nth=0");
  await page.fill("#notas", "Max es nervioso con el secador.");
  await page.fill("#contactoTelefono", "12");
  await page.click('aside button[type=submit]');
  ok(await page.isVisible("#contactoTelefono-msg"), "valida teléfono de contacto");
  await page.fill("#contactoTelefono", "300 123 4567");
  await page.screenshot({ path: CAP + "05_solicitar_servicio.png", fullPage: true });
  // simular que otra persona toma la hora (E05): ocupar la capacidad desde localStorage
  const horaElegida = await page.getAttribute('[data-hora][aria-pressed="true"]', "data-hora");
  await page.evaluate((h) => { for (let i = 0; i < 2; i++) PC.db.insertar("solicitudes", { codigo: "PC-X" + i, duenoId: "u_andres", proveedorId: "p_patitas", servicioId: "s2", mascotaId: "m_rocky", inicio: h, duracion: 60, precio: 1, estado: "pendiente", creada: new Date().toISOString(), historial: [] }); }, horaElegida);
  await page.click('aside button[type=submit]');
  ok(await page.isVisible("text=Alguien tomó esa hora"), "E05: hora tomada mientras llenaba, conserva datos");
  ok((await page.inputValue("#notas")).includes("nervioso"), "las notas siguen escritas tras E05");
  await page.screenshot({ path: CAP + "06_hora_ocupada_E05.png" });
  await page.evaluate(() => PC.db.reemplazar("solicitudes", PC.db.todos("solicitudes").filter((s) => !s.codigo.startsWith("PC-X"))));
  await page.click("[data-hora] >> nth=0");
  await page.click('aside button[type=submit]');
  await page.waitForSelector(".codigo");
  const codigo = (await page.textContent(".codigo")).trim();
  ok(/^PC-\d{4}$/.test(codigo), "solicitud creada con código " + codigo);
  await page.screenshot({ path: CAP + "07_solicitud_enviada.png" });
  await page.click('.confirmacion a[href="mis-solicitudes.html"]');
  await page.waitForSelector(".sol");
  ok((await page.textContent("#lista")).includes(codigo), "aparece en Mis solicitudes como pendiente");
  await page.screenshot({ path: CAP + "08_mis_solicitudes.png", fullPage: true });
  // persistencia: recargar
  await page.reload(); ok((await page.textContent("#lista")).includes(codigo), "persiste tras recargar (localStorage)");
  // mascota nueva
  await page.goto(BASE + "mi-cuenta.html"); await page.click("#nueva-mascota");
  await page.click("dialog button[type=submit]");
  ok(await page.isVisible("dialog .dialogo__error"), "mascota: valida campos obligatorios");
  await page.fill("#dm-nombre", "Pelusa"); await page.selectOption("#dm-especie", "Gato"); await page.selectOption("#dm-tamano", "pequeno"); await page.click("dialog button[type=submit]");
  ok((await page.textContent("#mascotas")).includes("Pelusa"), "mascota agregada (CRUD)");
  await page.screenshot({ path: CAP + "09_mi_cuenta_mascotas.png", fullPage: true });

  // --- Proveedor ---
  await page.evaluate(() => PC.auth.salir()); await page.waitForURL(/login/);
  await page.click('[data-demo="patitas@petcare.demo"]'); await page.click("#login-form button[type=submit]");
  await page.waitForURL(/panel\.html/); await page.waitForSelector("#req-list .sol");
  ok((await page.textContent("#req-list")).includes("Solo baño"), "panel del proveedor recibe la nueva solicitud");
  ok(await page.isVisible("#btn-notif .dot"), "campana con notificación sin leer");
  await page.screenshot({ path: CAP + "10_panel_proveedor.png", fullPage: true });
  await page.click("#btn-notif"); await page.waitForTimeout(200);
  await page.screenshot({ path: CAP + "11_notificaciones.png" });
  await page.click("#btn-notif");
  // aceptar la de Laura recién creada
  const card = page.locator("#req-list .sol", { hasText: "Laura" }).filter({ hasText: "Solo baño" });
  await card.locator('[data-accion="aceptar"]').click();
  ok(await page.isVisible("#toast >> text=Deshacer"), "aceptar muestra toast con deshacer");
  ok(await page.isVisible('[data-accion="deshacer"]'), "tarjeta en ventana de deshacer");
  await page.screenshot({ path: CAP + "12_aceptar_con_deshacer.png" });
  // rechazar con propuesta otra (Andrés)
  await page.locator("#req-list .sol", { hasText: "Andrés" }).locator('[data-accion="rechazar"]').click();
  await page.click("dialog button[type=submit]");
  ok(await page.isVisible("text=Elige el motivo del rechazo."), "rechazo exige motivo");
  await page.check('dialog input[value="No tengo cupo a esa hora"]');
  await page.screenshot({ path: CAP + "13_rechazar_proponer_hora.png" });
  await page.click("dialog button[type=submit]");
  await page.waitForTimeout(200);
  // simular que pasaron los 5 minutos
  await page.evaluate(() => { PC.db.reemplazar("solicitudes", PC.db.todos("solicitudes").map((s) => s.deshacerHasta ? { ...s, deshacerHasta: new Date(Date.now() - 1000).toISOString() } : s)); PC.solicitudes.mantenimiento(); });
  await page.reload(); await page.click('[data-tab="aceptada"]');
  ok((await page.textContent("#req-list")).includes("Laura"), "pasados 5 min, queda en Próximas citas");
  // perfil: servicio nuevo con validación
  await page.goto(BASE + "perfil-negocio.html");
  await page.click("#nuevo-servicio"); await page.fill("#ds-nombre", "Deslanado"); await page.fill("#ds-pequeno", "0");
  await page.click("dialog button[type=submit]");
  ok(await page.isVisible("#precio_pequeno-msg"), "servicio: valida precios");
  await page.fill("#ds-pequeno", "40000"); await page.fill("#ds-mediano", "50000"); await page.fill("#ds-grande", "65000"); await page.selectOption("#ds-dur", "90");
  await page.click("dialog button[type=submit]");
  ok((await page.textContent("#servicios")).includes("Deslanado"), "servicio agregado");
  await page.fill("#p-telefono", "abc"); await page.click("#perfil-form button[type=submit]");
  ok(await page.isVisible("#telefono-msg"), "perfil: valida teléfono");
  await page.fill("#p-telefono", "301 444 1200"); await page.click("#perfil-form button[type=submit]");
  ok(await page.isVisible("text=✓ Guardado"), "perfil guardado");
  await page.screenshot({ path: CAP + "14_perfil_servicios.png", fullPage: true });
  await page.goto(BASE + "horario.html");
  await page.uncheck('[data-abre-dia="6"]'); await page.click("#horario-form button[type=submit]");
  ok(await page.isVisible("text=✓ Horario guardado"), "horario guardado");
  await page.screenshot({ path: CAP + "15_horario.png", fullPage: true });
  await page.check('[data-abre-dia="6"]'); await page.click("#horario-form button[type=submit]");
  await page.goto(BASE + "reportes.html"); await page.click('[data-periodo="90"]');
  ok(/\d/.test(await page.textContent("#rep-kpis")), "reportes con datos");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#csv")]);
  ok((await dl.suggestedFilename()).endsWith(".csv"), "descarga CSV " + (await dl.suggestedFilename()));
  await page.screenshot({ path: CAP + "16_reportes.png", fullPage: true });

  // --- Dueño responde la propuesta ---
  await page.evaluate(() => PC.auth.salir()); await page.waitForURL(/login/);
  await page.fill("#email", "andres@petcare.demo"); await page.fill("#clave", "petcare123"); await page.click("#login-form button[type=submit]");
  await page.waitForURL(/buscar/); await page.goto(BASE + "mis-solicitudes.html");
  ok(await page.isVisible("text=Nueva hora propuesta"), "dueño ve la propuesta de nueva hora");
  await page.screenshot({ path: CAP + "17_propuesta_nueva_hora.png", fullPage: true });
  await page.click('[data-accion="aceptar-propuesta"]');
  await page.waitForTimeout(200);
  ok((await page.textContent("#lista")).includes("Aceptada"), "aceptar propuesta → aceptada");
  // laura califica completada
  await page.evaluate(() => PC.auth.salir()); await page.waitForURL(/login/);
  await page.click('[data-demo="laura@petcare.demo"]'); await page.click("#login-form button[type=submit]"); await page.waitForURL(/buscar/);
  await page.goto(BASE + "mis-solicitudes.html?filtro=finalizadas");
  await page.click('[data-accion="calificar"] >> nth=0'); await page.click(".estrellas-input label >> nth=4"); await page.fill("#dr-com", "Muy bien, puntuales.");
  await page.click("dialog button[type=submit]"); await page.waitForTimeout(200);
  ok((await page.textContent("#lista")).includes("Calificaste"), "reseña publicada");
  // cancelar pendiente
  await page.goto(BASE + "mis-solicitudes.html?filtro=pendiente");
  const antes = await page.$$eval('[data-accion="cancelar"]', (x) => x.length);
  if (antes) { await page.click('[data-accion="cancelar"] >> nth=0'); await page.click("dialog button[type=submit]"); await page.waitForTimeout(200); }
  ok((await page.$$eval('[data-accion="cancelar"]', (x) => x.length)) === antes - 1, "cancelar solicitud pendiente");
  // vencimiento RN3
  await page.evaluate(() => { const d = new Date(Date.now() + 3 * 864e5); d.setHours(10, 0, 0, 0); PC.db.insertar("solicitudes", { codigo: "PC-0001", duenoId: "u_laura", proveedorId: "p_vet", servicioId: "s1", mascotaId: "m_max", inicio: d.toISOString(), duracion: 30, precio: 50000, contactoNombre: "Laura", estado: "pendiente", creada: new Date(Date.now() - 25 * 36e5).toISOString(), historial: [] }); });
  await page.goto(BASE + "mis-solicitudes.html?filtro=finalizadas");
  ok((await page.textContent("#lista")).includes("PC-0001") && (await page.locator(".sol", { hasText: "PC-0001" }).textContent()).includes("Expirada"), "RN3: solicitud vence a las 24 h");
  // control de acceso por rol
  await page.goto(BASE + "panel.html"); await page.waitForURL(/buscar/);
  ok(page.url().includes("buscar.html"), "RNF2: dueño no entra al panel del proveedor");
  // sesión expirada
  await page.evaluate(() => { const s = PC.db.get("sesion"); s.ultima = Date.now() - 31 * 60000; PC.db.set("sesion", s); });
  await page.goto(BASE + "mis-solicitudes.html"); await page.waitForURL(/login/);
  ok(await page.isVisible("text=Tu sesión se cerró por inactividad"), "RNF1/E10: sesión vence a los 30 min");
  // bloqueo
  for (let i = 0; i < 3; i++) { await page.fill("#email", "nadie@correo.com"); await page.fill("#clave", "x1234567"); await page.click("#login-form button[type=submit]"); }
  ok((await page.textContent("#login-alert")).includes("bloqueado"), "RNF3: bloqueo tras 3 intentos");

  // --- Registro ---
  await page.goto(BASE + "registro.html");
  await page.click("#registro-form button[type=submit]");
  ok(await page.isVisible("#politica-msg"), "registro: valida campos y política");
  await page.fill("#nombre", "Kevin Prueba"); await page.fill("#email", "laura@petcare.demo"); await page.fill("#telefono", "3001112233"); await page.fill("#barrio", "Kennedy"); await page.fill("#clave", "clave1234"); await page.check('input[name="politica"]');
  await page.click("#registro-form button[type=submit]");
  ok((await page.textContent("#email-msg")).includes("Ya existe"), "registro: correo duplicado E04");
  await page.screenshot({ path: CAP + "18_registro_errores.png" });
  await page.fill("#email", "kevin.prueba@correo.com"); await page.click("#registro-form button[type=submit]");
  await page.waitForSelector("#mascota-form:not([hidden])");
  await page.fill("#m-nombre", "Toby"); await page.click("#mascota-form button[type=submit]"); await page.waitForURL(/buscar/);
  ok((await page.textContent("#t-hero")).includes("Toby"), "registro completo con mascota");
  // nuevo proveedor publica perfil y aparece en búsqueda
  await page.evaluate(() => PC.auth.salir()); await page.waitForURL(/login/);
  await page.goto(BASE + "registro.html"); await page.check('input[value="proveedor"]', { force: true });
  await page.fill("#nombre", "Paseos Kennedy"); await page.selectOption("#categoria", "paseo"); await page.fill("#email", "paseos@correo.com"); await page.fill("#telefono", "3104445566"); await page.fill("#barrio", "Kennedy"); await page.fill("#clave", "clave1234"); await page.check('input[name="politica"]');
  await page.click("#registro-form button[type=submit]"); await page.waitForURL(/perfil-negocio/);
  await page.fill("#p-direccion", "Recoge en casa, Kennedy"); await page.click("#perfil-form button[type=submit]");
  await page.click("#nuevo-servicio"); await page.fill("#ds-nombre", "Paseo 1 hora"); await page.fill("#ds-pequeno", "12000"); await page.fill("#ds-mediano", "14000"); await page.fill("#ds-grande", "16000"); await page.click("dialog button[type=submit]");
  ok(await page.isVisible("text=Tu perfil está publicado"), "proveedor nuevo queda publicado");
  await page.evaluate(() => PC.auth.salir()); await page.waitForURL(/login/);
  await page.fill("#email", "kevin.prueba@correo.com"); await page.fill("#clave", "clave1234"); await page.click("#login-form button[type=submit]"); await page.waitForURL(/buscar/);
  await page.fill("#barrio", "Kennedy"); await page.click("#buscador button[type=submit]"); await page.waitForTimeout(400);
  ok((await page.textContent("#resultados")).includes("Paseos Kennedy"), "el dueño encuentra al proveedor nuevo (flujo completo)");

  // --- Móvil ---
  const m = await browser.newContext({ viewport: { width: 375, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-CO", timezoneId: "America/Bogota" });
  const mp = await m.newPage(); mp.on("pageerror", (e) => errores.push("móvil: " + e.message));
  await mp.goto(BASE + "login.html"); await mp.screenshot({ path: CAP + "20_movil_login.png" });
  await mp.click('[data-demo="laura@petcare.demo"]'); await mp.click("#login-form button[type=submit]"); await mp.waitForURL(/buscar/); await mp.waitForSelector(".prov-card");
  await mp.screenshot({ path: CAP + "21_movil_buscar.png" });
  await mp.goto(BASE + "proveedor.html?id=p_patitas"); await mp.screenshot({ path: CAP + "22_movil_detalle.png" });
  await mp.goto(BASE + "solicitar.html?id=p_patitas"); await mp.screenshot({ path: CAP + "23_movil_solicitar.png" });
  await mp.goto(BASE + "mis-solicitudes.html?filtro=todas"); await mp.screenshot({ path: CAP + "24_movil_mis_solicitudes.png" });
  await mp.evaluate(() => PC.auth.salir()); await mp.waitForURL(/login/);
  await mp.click('[data-demo="patitas@petcare.demo"]'); await mp.click("#login-form button[type=submit]"); await mp.waitForURL(/panel/);
  await mp.screenshot({ path: CAP + "25_movil_panel_proveedor.png" });
  await mp.goto(BASE + "perfil-negocio.html"); await mp.screenshot({ path: CAP + "26_movil_perfil.png" });

  // Mejoras de la evaluación heurística (celular, 375 px)
  await mp.goto(BASE + "panel.html"); await mp.waitForSelector(".sol--quien");
  ok(await mp.isVisible(".salir-movil"), "H3: el proveedor ve el botón Cerrar sesión en el celular");
  const anchoSol = await mp.evaluate(() => { const li = document.querySelector(".sol--quien"), ex = li.querySelector(".sol__explica"); return ex.getBoundingClientRect().width / li.getBoundingClientRect().width; });
  ok(anchoSol > 0.8, "H8: la solicitud del proveedor usa todo el ancho de la tarjeta en el celular (" + anchoSol.toFixed(2) + ")");
  await mp.click("#btn-notif");
  const rn = await mp.evaluate(() => { const r = document.querySelector("#notif-panel").getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
  ok(rn[0] >= 0 && rn[1] <= rn[2], "H1: el panel de notificaciones queda dentro de la pantalla del celular");
  await mp.keyboard.press("Escape");
  await mp.goto(BASE + "proveedor.html?id=p_patitas"); await mp.waitForSelector(".tarifas-ver");
  const corte = await mp.evaluate(() => { const t = document.querySelector(".table-scroll"); return t.scrollWidth - t.clientWidth; });
  ok(corte <= 1, "H1/H6: las tarifas del detalle se ven completas en el celular, sin desplazar (" + corte + " px)");


  // desbordes horizontales en varios anchos
  const paginas = ["panel.html", "perfil-negocio.html", "horario.html", "reportes.html", "proveedor.html?id=p_patitas"];
  const paginasD = ["buscar.html", "proveedor.html?id=p_patitas", "solicitar.html?id=p_patitas", "mis-solicitudes.html?filtro=todas", "mi-cuenta.html"];
  const desb = [];
  for (const w of [320, 375, 414, 768, 1024, 1280, 1920]) {
    await mp.setViewportSize({ width: w, height: 800 });
    for (const p of paginas) { await mp.goto(BASE + p); const o = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) desb.push(`${p}@${w}:${o}px`); }
  }
  await mp.evaluate(() => PC.auth.salir()); await mp.waitForURL(/login/);
  await mp.click('[data-demo="laura@petcare.demo"]'); await mp.click("#login-form button[type=submit]"); await mp.waitForURL(/buscar/);
  await mp.setViewportSize({ width: 375, height: 780 }); await mp.goto(BASE + "buscar.html"); await mp.waitForSelector(".prov-card");
  await mp.fill("#barrio", "Zzz"); await mp.click("#buscador button[type=submit]"); await mp.waitForSelector(".vacio"); await mp.waitForTimeout(900);
  ok((await mp.evaluate(() => scrollY)) > 100, "H1: en el celular, al buscar se baja a los resultados");
  for (const w of [320, 375, 414, 768, 1024, 1280, 1920]) {
    await mp.setViewportSize({ width: w, height: 800 });
    for (const p of [...paginasD, "login.html", "registro.html"]) { await mp.goto(BASE + p); const o = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) desb.push(`${p}@${w}:${o}px`); }
  }
  ok(desb.length === 0, "sin desborde horizontal de 320 a 1920 px " + desb.join(", "));
  ok(errores.length === 0, "sin errores de JavaScript " + errores.slice(0, 5).join(" | "));
  await browser.close();
  console.log(fallos ? `\n${fallos} FALLAS` : "\nTODO OK");
  process.exit(fallos ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
