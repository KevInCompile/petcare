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

## Cómo abrirlo

No necesita instalar nada.

- **Opción 1:** doble clic en `index.html`. Abre en Chrome, Edge o Firefox.
- **Opción 2 (recomendada para el video):** servirlo con un servidor local, por ejemplo con la extensión *Live Server* de VS Code, o con `npx serve .` desde esta carpeta, y entrar a `http://localhost:3000`.

Cuentas de demostración (contraseña `petcare123`). En la pantalla de inicio de sesión hay botones que las llenan solas.

| Rol | Correo | Qué tiene |
|---|---|---|
| Dueña | `laura@petcare.demo` | Mascota Max (perro mediano), una cita aceptada, una pendiente y un servicio completado para calificar |
| Proveedor | `patitas@petcare.demo` | Peluquería Patitas con 3 solicitudes por responder e historial para los reportes |
| Dueño | `andres@petcare.demo` | Mascota Rocky (perro grande) |
| Otros proveedores | `luna@`, `grooming@`, `vetamigos@`, `camila@`, `hogarpet@` + `petcare.demo` | Uno por categoría |

En el pie de cada página está **«Restablecer datos de demostración»**, que borra lo creado y vuelve a cargar los datos de ejemplo. Los negocios, personas y reseñas son ficticios.

## Pantallas

| Página | Rol | Pantallas del prototipo (Figma V3) | Requisitos |
|---|---|---|---|
| `login.html` | Todos | P01, E09, E10 | RF1, RNF1, RNF3 |
| `registro.html` | Todos | P02, P25, E04 | RF1, RF13, RNF5 |
| `buscar.html` | Dueño | P03, P04, E01, E02, T01 a T04 | RF4, RF5, RF20 |
| `proveedor.html` | Dueño | P05, M05 | RF6 |
| `solicitar.html` | Dueño | P06, P07, E03, E05 | RF7, RF13 |
| `mis-solicitudes.html` | Dueño | P08, P17, P19, P20, E07, E08, E11 | RF8, RF14, RF15, RF17 |
| `mi-cuenta.html` | Dueño | P09, P30 | RF13 |
| `panel.html` | Proveedor | P10, P15, P16, P27, E12, T05 a T08 | RF8, RF9, RF10, RF16, RF20 |
| `perfil-negocio.html` | Proveedor | P12, M16 | RF2 |
| `horario.html` | Proveedor | P13, E14 | RF3 |
| `reportes.html` | Proveedor | P22 | RF18 |

## Reglas de negocio que se cumplen en el código

- **RN1:** el horario se parte en franjas de 30 minutos; un servicio de 90 minutos ocupa 3 franjas seguidas.
- **RN2:** una solicitud pendiente reserva su cupo. Si otra persona tomó la hora mientras se llenaba el formulario, se avisa y se conservan los datos (E05).
- **RN3:** una solicitud pendiente vence a las 24 horas, o 2 horas antes de la cita si eso pasa primero, y se libera el cupo.
- **RN4:** el precio depende del servicio y del tamaño de la mascota (pequeño hasta 10 kg, mediano de 10 a 25 kg, grande más de 25 kg).
- **RN5:** aceptar o rechazar se puede deshacer durante 5 minutos; el aviso al dueño sale cuando termina ese plazo.
- **RN6:** al rechazar se elige un motivo; si el motivo es «No atiendo ese tipo o tamaño de mascota», no se propone otra hora.
- **RN7:** cancelar una cita aceptada exige motivo y se marca si faltaban menos de 2 horas.
- **RN8:** solo se califica un servicio completado, una vez.
- **RN12:** una cita aceptada pasa a completada cuando el proveedor la marca como atendida o cuando termina su hora.

Seguridad básica: contraseñas guardadas como hash SHA-256 con sal, bloqueo de 15 minutos después de 3 intentos fallidos, mensaje que no revela si el correo existe, sesión que vence a los 30 minutos sin actividad y control de acceso por rol (un dueño no puede abrir el panel del proveedor).

## Estructura del código (por capas, RNF12)

```
petcare-mvp/
├── *.html                 Una página por pantalla
├── css/
│   ├── tokens.css         Colores, tipografía, espacios y radios del UI Kit (un solo archivo)
│   ├── components.css     Botones, campos, etiquetas de estado, tira de cupos (maquetación Actividad 2)
│   ├── layout.css         Layouts L1 y L3 (maquetación Actividad 2)
│   ├── app.css            Layout L2 del dueño y pantallas nuevas del MVP
│   └── tour.css           Visita guiada
├── js/
│   ├── data/              Capa de datos: db.js (localStorage) y seed.js (datos de demostración)
│   ├── services/          Reglas del negocio: auth, cupos, proveedores, mascotas, solicitudes, notificaciones
│   ├── ui/                Íconos, layouts, componentes y visita guiada
│   └── pages/             Un archivo por página
└── pruebas/e2e.js         Prueba automática de extremo a extremo
```

Solo `js/data/db.js` sabe que los datos viven en `localStorage`. Para conectar después una API o una base de datos se cambia ese archivo y los servicios quedan igual.

## Subirlo a GitHub y publicarlo en GitHub Pages

1. Crear un repositorio vacío en GitHub, por ejemplo `petcare-mvp` (público, para que Pages sea gratis).
2. Desde esta carpeta (ya tiene `git init` y el historial de commits):
   ```bash
   git remote add origin https://github.com/USUARIO/petcare-mvp.git
   git branch -M main
   git push -u origin main
   ```
3. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`, y **Save**.
4. En uno o dos minutos queda en `https://USUARIO.github.io/petcare-mvp/`. Ese enlace es el que se entrega.

El archivo `.nojekyll` evita que GitHub Pages procese el sitio con Jekyll.

## Prueba automática

`pruebas/e2e.js` recorre el flujo completo con Chrome sin interfaz: inicio de sesión con errores, búsqueda y filtros, estado vacío, detalle, solicitud con validaciones, hora ocupada, persistencia, mascotas, panel del proveedor, aceptar con deshacer, rechazar con propuesta, perfil y servicios, horario, reportes y CSV, respuesta a la propuesta, reseña, cancelación, vencimiento a las 24 horas, control de acceso, sesión vencida, bloqueo por intentos, registro de dueño y de proveedor, y revisa que ninguna página se desborde entre 320 y 1920 px.

```bash
cd pruebas
npm install
npm test          # usa Google Chrome instalado; o CHROME_PATH=/ruta/a/chrome npm test
```

## Evaluación heurística

El MVP se revisó con las 10 heurísticas de Nielsen en computador y en celular (sección 8 del documento de la entrega). Los cinco problemas de severidad 3 eran del celular y ya están corregidos:

- El proveedor puede cerrar sesión desde la barra superior (`js/ui/layout.js`).
- El panel de notificaciones queda dentro de la pantalla (`css/app.css`).
- Las solicitudes del panel del proveedor usan todo el ancho de la tarjeta (`css/app.css`).
- Al buscar en el celular la pantalla baja sola a los resultados (`js/pages/buscar.js`).
- Las tarifas del detalle del proveedor se ven como una tarjeta por servicio (`js/pages/proveedor.js` y `css/app.css`).

La prueba automática tiene una comprobación por cada mejora.

## Límites del MVP (lo que queda para después)

- No hay servidor: cada navegador tiene sus propios datos. Para que dueño y proveedor usen la misma información desde equipos distintos hace falta un backend (por ejemplo Node.js con una base de datos).
- El hash de contraseñas es SHA-256 con sal. En producción se usaría bcrypt o Argon2 en el servidor (RNF1).
- No se envían correos: las notificaciones (RF10) llegan a la campana dentro de la aplicación. La recuperación de contraseña por correo queda pendiente.
- El inicio de sesión con Google (RF12), la gestión de categorías del administrador (RF11) y los reportes del administrador (RF19) no están en este MVP.
- No hay fotos reales de los negocios; se muestra un ícono por categoría.

## Créditos

- Visita guiada: [Driver.js](https://driverjs.com/) 1.3.1, licencia MIT (copia local en `js/vendor`).
- Tipografías Poppins e Inter desde Google Fonts. Sin conexión, el sitio usa la fuente del sistema.
- Íconos SVG propios del UI Kit de la Actividad 2.
