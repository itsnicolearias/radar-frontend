# Radar Fase 1 · Next, Expo y portadas

Entrega del Agente B en `radar-fase-1`, desde `production` (`605d6cc`). Se probó con [radar-backend #50](https://github.com/itsnicolearias/radar-backend/pull/50) en [b1fcbe4](https://github.com/itsnicolearias/radar-backend/commit/b1fcbe437ae21aad6b9965dcf8cd27ca70de6978) y [radar-web #4](https://github.com/itsnicolearias/radar-web/pull/4) desde `main`. La validación sigue abierta hasta comprobar los dispositivos y completar la revisión conjunta.

## Cambios y contrato

- `apps/next/app/[locale]/events` resuelve la agenda y la ficha compartible. Next genera Open Graph con una lectura anónima por ID sin caché. Siguen disponibles los enlaces con `?detail=`. Expo usa `apps/expo/app/events.tsx`, `/events/[eventId]` y las rutas con idioma. La URL compartida es HTTPS en el dominio configurado de Next y funciona sin instalar la app. No se modificaron asociaciones de dominios ni certificados nativos.
- `packages/ui/events` y `packages/features/events` contienen controles de ambas plataformas, agenda, edición, confirmación, reporte y acceso restringido al grupo. Los filtros y la posición se conservan en memoria. Cada portada lee hasta tres publicaciones de Santa Fe, con revalidación a los 60 segundos. Los datos de ubicación puntual no se guardan en el perfil.
- `packages/api`, `packages/types` y `packages/config` implementan el [contrato de A](https://github.com/itsnicolearias/radar-backend/blob/b1fcbe437ae21aad6b9965dcf8cd27ca70de6978/DOCS/radar-fase-1.md). OpenAPI se sirve en `GET /api/openapi.json`. Las rutas siguientes son relativas a `/api`.
- `packages/ui/profile`, `packages/features/auth` y `packages/features/geolocation` cubren hidratación, apodo, bienvenida por cuenta, recuperación, verificación en Perfil y renovación en primer plano. Los intereses usan IDs estables y preservan valores desconocidos. Los avisos legales en ES/EN quedan sujetos a revisión antes de publicar.
- `packages/features/radar`, `packages/ui/radar` y `packages/ui/signals` agrupan las señales sobre sus autores, proyectan personas y actividades con la misma geometría y mantienen la respuesta privada separada de la solicitud de conexión. El radar reserva el centro y la brújula y rota marcadores sin cambiar su radio. Un marcador numerado abre el grupo cuando no hay espacio.

| Operación | Datos consumidos y decisiones |
| --- | --- |
| Agenda | `GET /events` con `page`, `limit`, `eventType`, `city` o coordenadas/radio, `zone`, `category`, `day` o `from/to` y `availability`. Respuesta `{rows,count}`. Para etiquetas históricas se combinan búsquedas exactas en español y con el ID de importación. `scope=organized` y `scope=joined` separan las cuentas. El cliente nuevo no depende de `all=true`. |
| Ficha y edición | `GET /events/:id`, `POST /events`, `PUT /events/:id`. Se respetan permisos, procedencia, zona horaria y `nextSession`. El tipo se fija al crear. `whatsappGroupUrl` admite una invitación HTTPS con código de 10 a 64 caracteres, o `null` para quitarla. El enlace no forma parte de la vista previa ni del estado de la ficha. |
| Participación | `POST/DELETE /events/:id/join` devuelve la ficha con resumen. `myParticipation`, `availability`, `spotsLeft`, `participantCount` y `hasWhatsAppGroup` provienen del servidor. Se revalida tras 409, foco e invalidaciones. Los eventos conservan `/interest`, `interestCount` e `isInterested`. |
| Acceso | `POST /cancel`, `GET /participants`, `GET /whatsapp` y `POST /report` bajo la ficha. Se pide el enlace solo tras confirmar la salida. El servidor vuelve a validar permisos. Se descartan invitaciones inesperadas y coordenadas personales en HTTP y sockets. La privacidad en origen requiere el backend compatible. |
| Cuenta | `PATCH /profile`, `PATCH /users/onboarding/complete` y recarga de `GET /profile`. `POST /auth/forgot-password` recibe `{email}`. Next extrae y retira el fragmento `#token=…` sin consumirlo al abrir. `POST /auth/reset-password` recibe `{token,newPassword}`. |
| Presencia | `PATCH /users/location` después de una acción explícita. Se usa `renewAfterSeconds` y el servidor aplica `ttlSeconds`. Al salir del primer plano se pausa y se intenta revocar la sesión mediante `DELETE /users/location`. El cierre usa también `POST /auth/logout`. La entrega de una revocación al cerrar abruptamente depende del navegador y la red. |
| Radar y mensajes | `GET /radar/nearby` devuelve `data` con personas, actividades, señales y total. Se usan `rank`, `sector`, `distanceBand` y `expiresAt`. Se escuchan `radar:changed` y `events:changed`. Se envía una única respuesta HTTP mediante `POST /messages` con `receiverId`, `signalId` y `content`. El chat conserva la cita. |

## Arranque reproducible

Usar Node 24, npm y una base descartable con PostGIS. El entorno local utilizado tenía PostgreSQL 17 con PostGIS 3.5, Redis 7 y Mailpit con autenticación SMTP de prueba. Aplicar las [instrucciones de A](https://github.com/itsnicolearias/radar-backend/blob/b1fcbe437ae21aad6b9965dcf8cd27ca70de6978/DOCS/radar-fase-1.md) en el checkout del backend. No reutilizar una base, JWT ni credenciales reales. El frontend no requiere migraciones.

```sh
# Backend. Inyectar DATABASE_TEST_URL, JWT_SECRET, ENCRYPTION_KEY y RADAR_FIXTURE_PASSWORD.
# ENCRYPTION_KEY representa 32 bytes con 64 dígitos hexadecimales.
export NODE_ENV=test PORT=3211 URL=http://127.0.0.1:3211
export CLIENT_URL=https://localhost:3000 REDIS_URL=redis://127.0.0.1:6479
export EMAIL_HOST=127.0.0.1 EMAIL_PORT=1125 EMAIL_FROM=radar@example.test
# Inyectar EMAIL_USER y EMAIL_PASSWORD del buzón aislado.
export RADAR_ALLOW_UNVERIFIED_USERS=true
export EVENT_IMPORT_SCHEDULE_ENABLED=false EVENT_IMPORT_CRON_ENABLED=false
npm ci && npm run build
npm run migrations:run && npm run seed
node dist/commands/phase1-fixtures.js
npm start
```

El script de A crea Sol, Luna, Mar, una plaza libre, 50 fichas públicas, una privada, una cancelada y señales de prueba. Usar una contraseña temporal de 12 o más caracteres. El caso de recuperación exige `CLIENT_URL` HTTPS. Para Chromium local el script lee únicamente el token del correo de Mailpit en el puerto 8125 y lo pasa como fragmento a la aplicación local. No se comprobó una terminación TLS externa.

```sh
# radar-frontend
npm ci --legacy-peer-deps
export NEXT_PUBLIC_API_URL=http://127.0.0.1:3211/api
export NEXT_PUBLIC_APP_URL=http://localhost:3000
npm run build:web
npm run start --workspace=@radar/next -- -p 3000

# radar-web, otra terminal con las dos variables anteriores
npm ci --legacy-peer-deps
npm run build
npm run start -- -p 3001

# Expo, otra terminal en radar-frontend
# Reemplazar los orígenes por los de integración accesibles desde el dispositivo.
export EXPO_PUBLIC_API_URL=http://127.0.0.1:3211/api
export EXPO_PUBLIC_APP_URL=http://localhost:3000
npm run mobile -- --port 8091
```

En un dispositivo, el loopback apunta al teléfono. Configurar un origen de integración accesible para la API y el dominio público HTTPS de la aplicación. Las variables terminadas en `API_URL` incluyen `/api` sin barra final. El valor por defecto para compartir es `https://use-radar.vercel.app`. No introducir secretos en variables públicas. La exportación usa Expo Router, Metro, SVG, Worklets y Reanimated. Se completaron las dependencias de ejecución que faltaban en el workspace.

## Verificación

Ejecutar las pruebas de integración exclusivamente contra la base de prueba recién sembrada. La prueba del navegador registra una cuenta sintética y deja una solicitud pendiente. Para repetirla desde cero preparar otra base. Mantener en la terminal la misma `RADAR_FIXTURE_PASSWORD` que usó el backend. El montaje aislado de Playwright evita cambiar las dependencias de producción.

```sh
node --test packages/*/*/*.test.mjs tests/phase-one.test.mjs
node_modules/.bin/tsc --noEmit -p apps/next
node_modules/.bin/tsc --noEmit -p apps/expo
(cd apps/expo && CI=1 ../../node_modules/.bin/expo export --platform android --platform ios --max-workers 3 --output-dir /tmp/radar-export)
npm install --prefix /tmp/radar-browser playwright-core@1.66.0
cp tests/phase-one-browser.mjs /tmp/radar-browser/
RADAR_TEST_CHROMIUM=/usr/bin/chromium node /tmp/radar-browser/phase-one-browser.mjs
node tests/phase-one-api.mjs
```

La tabla resume la ejecución local anterior a la desconexión del entorno de trabajo. La rama se reconstruyó desde las ediciones sobre la misma base, incluidas las dependencias. Se comprobó la sintaxis de los archivos recuperados. Queda repetir la instalación, los builds y la integración completa sobre el commit publicado. Las capturas se regeneran ejecutando el script de Chromium desde la raíz del repositorio.

| Caso | Evidencia local del 14 de diciembre de 2026 |
| --- | --- |
| Compilación | Next y landing compilaron. TypeScript pasó en los tres proyectos. Metro exportó bundles de Android e iOS. No se ejecutaron binarios en dispositivos. |
| Pruebas de lógica | 25 pruebas de Node correctas con fechas locales, permisos, validación, privacidad, agrupación y rumbos. Dos pruebas adicionales de enlaces ES/EN en radar-web. |
| Invitado | Chromium abrió las dos portadas y la misma ficha por ID, comprobó OG, compartir, rechazo y concesión de GPS simulado, ciudad, radio y ausencia de peticiones de presencia. Privado y cancelado mostraron el mensaje genérico. |
| Navegación | 50 actividades, última tarjeta alcanzable, barra inferior estable y vuelta con posición conservada. El script guarda capturas a 320, 360, 390, 430 y 1280 píxeles. |
| Conversión y cupo | Ficha, registro, apodo, omisión del GPS y regreso sin reserva automática. Alta, grupo con advertencia, participantes, Me sumé y baja. Se interceptó la navegación a WhatsApp antes de salir. Dos altas concurrentes dieron un 200 y un 409. La pantalla reaccionó a una carrera real, la baja y las invalidaciones por socket. |
| Gestión | Interés, desmarcado, reporte, categoría, borrador inválido y edición del organizador en Chromium. Con los servicios compartidos se creó y canceló un plan, se probó el límite gratuito y se agregó y quitó la invitación. Terceros y exmiembros recibieron 403. |
| Perfil y contraseña | Guardado y recarga ES/EN. Enlace inválido, nueva solicitud, correo en Mailpit, cambio, login con la nueva contraseña y bloqueo de destino externo. |
| Radar | Vista de 360 px con grupos de 10, 10 y 7, reinicio y filtros. El cliente común verificó los 27 rangos del servidor y la revocación de presencia con acceso posterior solo a actividades. |
| Señales | Respuesta privada con solicitud pendiente. Se indujo un fallo de red HTTP 503 para cada acción y se reintentó sobre la API real. La solicitud se revirtió y el mensaje conservó el texto. |
| Lint | El script raíz pide lint en workspaces que carecen de script y Next 16 retiró `next lint`. La landing no tiene ESLint instalado. Se ejecutaron reglas básicas de ESLint 9 con el analizador TypeScript sobre los archivos modificados desde una instalación temporal. Esta comprobación no reemplaza los scripts del repositorio. |

## Pendientes y operación

Probar en Expo sobre Android e iOS, Chrome Android y Safari iOS reales. Revisar especialmente el teclado y foco, los permisos nativos, compartir, notificaciones, acceso desde enlaces, varias pestañas y dispositivos, reanudación y la política de verificación obligatoria. Repetir en integración la carga real de fotos, la confirmación cartográfica y el envío completo del formulario con proveedores habilitados. Revisar la retención y los textos con el equipo legal. Las pruebas de servidor de A son evidencia separada.

Para publicar, coordinar la versión mínima móvil, el contrato y las migraciones del backend, configurar orígenes HTTPS, comprobar los enlaces de cuenta, distribuir los clientes y habilitar las portadas. Para revertir, restaurar primero las portadas y clientes compatibles, detener escrituras si se debe revertir el esquema y seguir el procedimiento de respaldo de A. No restablecer clientes que necesiten coordenadas personales sin una revisión de privacidad. Esta entrega no habilita importadores, no fusiona ramas ni modifica producción.
