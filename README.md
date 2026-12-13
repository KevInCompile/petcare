# PetCare · MVP del sistema web

MVP funcional de **PetCare: Gestión de Servicios para Mascotas**, proyecto de la materia Análisis y Diseño de Sistemas (Corporación Universitaria Iberoamericana, 2026).

Estudiante: Kevin Esteban Barón Pérez.
Docente: Mg. Tatiana Lizbeth Cabrera Vargas.

## Qué hace

PetCare junta en un solo lugar la búsqueda y la solicitud de servicios para mascotas (veterinaria, peluquería, paseo y cuidado temporal). La funcionalidad principal del MVP es el flujo completo de la **solicitud de servicio**:

1. El proveedor publica su perfil, sus servicios con tarifa por tamaño de mascota y su horario con capacidad.
2. El dueño busca y filtra proveedores por categoría, barrio, fecha y precio, y ve los cupos de los próximos 7 días.
3. El dueño abre el detalle del proveedor y crea una solicitud: servicio, mascota, día, hora con cupo, notas y contacto. Recibe un código (por ejemplo `PC-4821`).
4. El proveedor la acepta (puede deshacer durante 5 minutos) o la rechaza con un motivo, y puede proponer otra hora.
5. El dueño sigue el estado en «Mis solicitudes», responde las propuestas, cancela y califica el servicio cuando se completa.
6. Cada cambio llega como notificación a la campana del otro usuario.

Todo se guarda en el navegador (`localStorage`), así que los datos siguen ahí al recargar o cerrar la página.


