# Radar Fase 1 · Next y Expo

[Frontend #66](https://github.com/itsnicolearias/radar-frontend/pull/66) en `radar-fase-1` hacia `phase-2`. Integración local con [backend #50](https://github.com/itsnicolearias/radar-backend/pull/50) en `0fd525f`. Se conserva la landing de la rama base. La agenda sigue disponible en `/es/events` y `/en/events`.

## Cambios y contrato

- `apps/next/app/[locale]/events` resuelve la agenda y la ficha compartible. Next genera Open Graph con una lectura anónima por ID sin caché. Siguen disponibles los enlaces con `?detail=`. Expo usa `apps/expo/app/events.tsx`, `/events/[eventId]` y las rutas con idioma. La URL compartida es HTTPS en el dominio configurado de Next y funciona sin instalar la app. No se modificaron asociaciones de dominios ni certificados nativos.
- `packages/ui/events` y `packages/features/events` contienen controles de ambas plataformas, agenda, edición, confirmación, reporte y acceso restringido al grupo. Los filtros y la posición se conservan en memoria. Los datos de ubicación puntual no se guardan en el perfil.
- `packages/api`, `packages/types` y `packages/config` implementan el [contrato de A](https://github.com/itsnicolearias/radar-backend/blob/0fd525f90e5c51b3604f8e342546b9de6543d8f6/DOCS/radar-fase-1.md). OpenAPI se sirve en `GET /api/openapi.json`. Las rutas siguientes son relativas a `/api`.
- `packages/ui/profile`, `packages/features/auth` y `packages/features/geolocation` cubren hidratación, apodo, bienvenida por cuenta, recuperación, verificación en Perfil y lecturas puntuales en primer plano. Los intereses usan IDs estables y preservan valores desconocidos. Los avisos legales en ES/EN quedan sujetos a revisión antes de publicar.
- `packages/features/radar`, `packages/ui/radar` y `packages/ui/signals` agrupan las señales sobre sus autores, proyectan personas y actividades con la misma geometría y mantienen la respuesta privada separada de la solicitud de conexión. El radar reserva el centro y la brújula y rota marcadores sin cambiar su radio. Un marcador numerado abre el grupo cuando no hay espacio.

| Operación | Datos consumidos y decisiones |
| --- | --- |
| Agenda | `GET /events` con `page`, `limit`, `eventType`, `city` o coordenadas/radio, `zone`, `category`, `day` o `from/to` y `availability`. Respuesta `{rows,count}`. Para etiquetas históricas se combinan búsquedas exactas en español y con el ID de importación. `scope=organized` y `scope=joined` separan las cuentas. El cliente nuevo no depende de `all=true`. |
| Ficha y edición | `GET /events/:id`, `POST /events`, `PUT /events/:id`. Se respetan permisos, procedencia, zona horaria y `nextSession`. El tipo se fija al crear. `whatsappGroupUrl` admite una invitación HTTPS con código de 10 a 64 caracteres, o `null` para quitarla. El enlace no forma parte de la vista previa ni del estado de la ficha. |
| Participación | `POST/DELETE /events/:id/join` devuelve la ficha con resumen. `myParticipation`, `availability`, `spotsLeft`, `participantCount` y `hasWhatsAppGroup` provienen del servidor. Se revalida tras 409, foco e invalidaciones. Los eventos conservan `/interest`, `interestCount` e `isInterested`. |
| Acceso | `POST /cancel`, `GET /participants`, `GET /whatsapp` y `POST /report` bajo la ficha. Se pide el enlace solo tras confirmar la salida. El servidor vuelve a validar permisos. Se descartan invitaciones inesperadas y coordenadas personales en HTTP y sockets. La privacidad en origen requiere el backend compatible. |
| Cuenta | `PATCH /profile`, `PATCH /users/onboarding/complete` y recarga de `GET /profile`. `POST /auth/forgot-password` recibe `{email}`. Next extrae y retira el fragmento `#token=…` sin consumirlo al abrir. `POST /auth/reset-password` recibe `{token,newPassword}`. |
| Visibilidad | Para activar, `PATCH /users/location` recibe `{latitude,longitude,activateRadar:true}`. Las siguientes lecturas omiten `activateRadar`. Perfil usa `PATCH /users/visibility` con `{isVisible}`. Ambas respuestas incluyen `userId`, `isVisible` e `invisibleMode`. Al salir se llama a `POST /auth/logout`. Perder el foco, quedar sin conexión o salir de la cuenta no cambia la preferencia. |
| Radar y mensajes | `GET /radar/nearby` devuelve `data` con personas, actividades, señales y total. Se usan `rank`, `sector` y `distanceBand`. Solo la señal usa `expiresAt`, con un máximo de 24 horas. Se escuchan `radar:changed` y `events:changed`. Se envía una única respuesta HTTP mediante `POST /messages` con `receiverId`, `signalId` y `content`. El chat conserva la cita. |

## Arranque reproducible

Usar Node 24, npm y una base descartable con PostGIS. El entorno local utilizado tenía PostgreSQL 17 con PostGIS 3.5, Redis 7 y Mailpit con autenticación SMTP de prueba. Aplicar las [instrucciones de A](https://github.com/itsnicolearias/radar-backend/blob/0fd525f90e5c51b3604f8e342546b9de6543d8f6/DOCS/radar-fase-1.md) en el checkout del backend. No reutilizar una base, JWT ni credenciales reales. El frontend no requiere migraciones.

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
# Para probar solo con el SDK de Google simulado en Playwright
export NEXT_PUBLIC_GOOGLE_CLIENT_ID=simulated-client.apps.googleusercontent.com
npm run build:web
npm run start --workspace=@radar/next -- -p 3000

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
npm install --prefix /tmp/radar-browser @playwright/test
cp tests/{phase-one-browser,phase-one-visibility,google-auth}.mjs /tmp/radar-browser/
export RADAR_TEST_CHROMIUM=/usr/bin/chromium
node tests/phase-one-api.mjs
node /tmp/radar-browser/phase-one-browser.mjs
node /tmp/radar-browser/google-auth.mjs
RADAR_TEST_SHOTS=docs/fase-1/capturas node /tmp/radar-browser/phase-one-visibility.mjs
```

## Resultados y capturas

| Prueba | Resultado |
| --- | --- |
| Compilación y lógica compartida | Instalación limpia con Node 24. Pasaron 32 pruebas de Node, TypeScript en ambas apps, compilación de Next y exportación de Metro para Android e iOS. |
| API local con PostGIS, Redis y Mailpit | Servicios compartidos y Chromium con GPS simulado. Pasaron el registro por correo, el apodo, «Ahora no» con perfil oculto, el regreso a la ficha sin reserva, la recuperación con correo local, la gestión del plan, el cupo concurrente y los mensajes privados. Se verificaron la agenda a cinco anchos, la paginación 10/10/7 y el reinicio. Luna siguió en el radar de Sol tras cerrar sesión. Activar el modo invisible retiró su marcador y su señal en vivo. Desactivarlo los restauró. |
| Integración del backend #50 | 46 pruebas de las suites `phase1`, `google-auth` y `radar-verification` en una segunda base local. Incluyen posición histórica y apodo, permiso de participación, reinicio del servidor y antigüedad simulada de 6 minutos, 24 horas y 30 días. |
| Simulación de navegador | Chromium con SDK de Google, HTTP y sockets simulados en Pixel 7 y escritorio. Alta y vinculación, cuenta anterior, nombre privado, apodo ausente y elegido, cambio de cuenta, GPS concedido o denegado, tiempo agotado, error de red, reintento y actualización normal sin activación. Dos clientes aislados verificaron el cierre y la invalidación. |
| Estado de los formularios | En un montaje de React se comprobó que el dato tardío completa el campo intacto, respeta texto editado o borrado y se reinicia al cambiar de cuenta. Los tests de Node cubren además una respuesta tardía al ocultar la cuenta. |

Capturas de Next en Chromium. La bienvenida y Perfil usan cuentas simuladas. El radar usa la API local con datos sintéticos.

| [Bienvenida](capturas/bienvenida.png) | [Activación](capturas/visibilidad.png) | [Perfil](capturas/perfil.png) | [Radar](capturas/radar.png) |
| --- | --- | --- | --- |
| ![Apodo](capturas/bienvenida.png) | ![Aviso de visibilidad](capturas/visibilidad.png) | ![Control de Perfil](capturas/perfil.png) | ![Usuarios y actividades](capturas/radar.png) |

## Verificación manual

1. Abrir la agenda sin sesión y entrar por la ficha de un plan. Registrarse con correo o Google. Confirmar que el apodo respeta el ya elegido o sugiere el username, sin incluir el nombre privado. Borrar el texto y probar el límite de 50 caracteres. Guardar y elegir «Ahora no». Comprobar que la ficha sigue sin reserva y que no se consultó el GPS.
2. Abrir el radar con permiso previo. Leer el aviso, denegar la ubicación y reintentar. Verificar que solo la pulsación explícita activa el radar. Al volver al primer plano debe actualizarse la ubicación sin cambiar la visibilidad. Si el backend exige verificar el correo, completar la verificación desde Perfil y volver a intentar.
3. Abrir dos cuentas cercanas. Enviar una señal desde la primera, cerrar sesión y verificar el marcador en la segunda. Al vencer la señal debe quedar la persona sin halo. Probar el modo invisible desde Perfil y comprobar la retirada del marcador sin recargar.
4. Revisar las páginas de 8, 10 y 12 según ancho, agrupación, radio, «Explorar más» y vuelta al inicio. El filtro de entidad queda comentado. Planes y eventos comparten marcador. Comprobar los avisos legales en español e inglés.

## Pendientes

Falta probar la app en dispositivos físicos Android e iOS y el consentimiento con credenciales reales de Google. La API decide si exige verificación. Cuando el perfil omite la configuración, una respuesta 403 a la activación de una cuenta sin verificar habilita el aviso. Revisar los textos legales antes de la publicación. Los cambios de visibilidad requieren la versión del contrato persistente del backend. Esta revisión no agrega variables ni migraciones al frontend.
