/* PetCare · Centro de notificaciones dentro de la aplicación (RF10).
   En el MVP los avisos se guardan y se muestran en la campana. El envío por correo queda para cuando haya backend. */
(function (PC) {
  "use strict";
  PC.notificaciones = {
    crear(userId, texto, link) {
      return PC.db.insertar("notificaciones", { userId, texto, link: link || "", fecha: new Date().toISOString(), leida: false });
    },
    deUsuario: (userId) => PC.db.buscar("notificaciones", (n) => n.userId === userId).sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
    noLeidas: (userId) => PC.db.buscar("notificaciones", (n) => n.userId === userId && !n.leida).length,
    marcarLeidas(userId) {
      PC.db.reemplazar("notificaciones", PC.db.todos("notificaciones").map((n) => (n.userId === userId ? { ...n, leida: true } : n)));
    },
  };
})(window.PC);
