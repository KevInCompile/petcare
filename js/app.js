/* PetCare · Arranque común de cada página: datos de demostración, vencimientos y layout según el rol. */
(function (PC) {
  "use strict";
  PC.preparar = function () {
    if (!PC.db.inicializado()) PC.seed();
    PC.solicitudes.mantenimiento();
  };
  PC.iniciar = function ({ rol, activa, titulo, activaProveedor, tituloProveedor }) {
    PC.preparar();
    const u = PC.auth.exigir(rol);
    if (!u) return null;
    if (u.rol === "dueno") PC.ui.layoutDueno(u, activa); else PC.ui.layoutProveedor(u, activaProveedor || activa, tituloProveedor || titulo);
    setInterval(() => PC.solicitudes.mantenimiento(), 30000);
    return u;
  };
})(window.PC);
