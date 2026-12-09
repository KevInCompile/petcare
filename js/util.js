/* PetCare · Utilidades compartidas (formato de precios y fechas, escape de HTML, hash).
   Todo cuelga del objeto global PC para que el sitio funcione abriendo los .html directamente (sin servidor). */
window.PC = window.PC || {};
(function (PC) {
  "use strict";

  PC.$ = (sel, ctx = document) => ctx.querySelector(sel);
  PC.$$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  // Escapa texto antes de meterlo en innerHTML (evita inyección de HTML con lo que escribe el usuario)
  PC.esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  PC.uid = (prefijo = "id") => prefijo + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  PC.precio = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-CO").replace(/,/g, ".");

  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const DIAS_CORTOS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  PC.DIAS = DIAS; PC.DIAS_CORTOS = DIAS_CORTOS; PC.MESES_LARGOS = MESES_LARGOS;

  PC.hora = (d) => {
    d = new Date(d);
    let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, "0");
    const suf = h >= 12 ? "p. m." : "a. m."; h = h % 12 || 12;
    return `${h}:${m} ${suf}`;
  };
  PC.fechaCorta = (d) => { d = new Date(d); return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MESES[d.getMonth()]}.`; };
  PC.fechaHora = (d) => `${PC.fechaCorta(d)} · ${PC.hora(d)}`;
  PC.fechaLarga = (d) => { d = new Date(d); return `${DIAS[d.getDay()].toLowerCase()} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}`; };
  PC.hace = (d) => {
    const s = Math.round((Date.now() - new Date(d)) / 1000);
    if (s < 60) return "hace un momento";
    const m = Math.round(s / 60); if (m < 60) return `hace ${m} min`;
    const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`;
    const dd = Math.round(h / 24); return dd === 1 ? "ayer" : `hace ${dd} días`;
  };
  PC.inicioDelDia = (d) => { d = new Date(d); d.setHours(0, 0, 0, 0); return d; };
  PC.mismaFecha = (a, b) => PC.inicioDelDia(a).getTime() === PC.inicioDelDia(b).getTime();
  PC.claveDia = (d) => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  PC.iniciales = (nombre) => String(nombre || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  PC.param = (k) => new URLSearchParams(location.search).get(k);

  /* SHA-256 en JavaScript puro. Se usa en vez de crypto.subtle porque esta API no está disponible
     cuando la página se abre como archivo local en algunos navegadores. En un backend real se usaría
     bcrypt o Argon2 (RNF1); aquí es una aproximación honesta para un MVP sin servidor. */
  PC.sha256 = function (ascii) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const bytes = unescape(encodeURIComponent(ascii));
    const K = [], H = [];
    let primo = 2, n = 0;
    const esPrimo = (x) => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
    while (n < 64) { if (esPrimo(primo)) { if (n < 8) H[n] = (Math.pow(primo, 1 / 2) * 4294967296) | 0; K[n++] = (Math.pow(primo, 1 / 3) * 4294967296) | 0; } primo++; }
    const words = []; const len = bytes.length * 8;
    for (let i = 0; i < bytes.length; i++) words[i >> 2] |= bytes.charCodeAt(i) << ((3 - i) % 4) * 8;
    words[bytes.length >> 2] |= 0x80 << ((3 - bytes.length) % 4) * 8;
    words[(((bytes.length + 8) >> 6) << 4) + 15] = len;
    for (let j = 0; j < words.length; j += 16) {
      const w = []; for (let k = 0; k < 16; k++) w[k] = words[j + k] | 0;
      const old = H.slice(0);
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const w15 = w[i - 15], w2 = w[i - 2];
          w[i] = (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0;
        }
        const [a, , , , e] = H;
        const t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ (~e & H[6])) + K[i] + (w[i] | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H.unshift((t1 + t2) | 0); H[4] = (H[4] + t1) | 0; H.pop();
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    return H.map((h) => (h >>> 0).toString(16).padStart(8, "0")).join("");
  };
  PC.hashClave = (clave, sal) => PC.sha256(sal + ":" + clave);
})(window.PC);
