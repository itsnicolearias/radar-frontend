# Registro y acceso con Google en Radar

## Auditoría previa y estrategia

Base revisada el 16/12/2026, `phase-2` en `9bb4060`.

- Las páginas localizadas de Next validan con Zod, usan next-intl y envían a /radar. Las rutas sin idioma redirigen. Expo 54 usa Expo Router, validación local y textos en español. Ambos usan authService, setAuth y el JWT de Radar. Next pasa perfil nulo, Expo a veces recibe user.Profile. Para Google se tomará el perfil de Radar si viene y se respetará el idioma de la ruta o el dispositivo.
- AuthRehydrator en Next y AppProviders en Expo llaman a rehydrate, que lee radar_token de localStorage o SecureStore y consulta GET /profile. Axios incluye ese token y los 401 disparan logout global. Hay que evitar que un intento fallido de autenticación redirija, cierre otra sesión o sustituya el Bearer de vinculación. useSocket reconecta al cambiar el JWT. Se conservarán esas rutas de sesión y el cierre de sesión del perfil.
- useEmailVerification requiere correo e isVerified explícitamente falso. Ambas vistas del radar condicionan toda la bienvenida a ese estado. Se distinguirá el alta reciente en memoria para mostrar el paso del apodo sin pedir que se verifique un correo ya verificado. Se respetarán isVisible e invisibleMode. No se copiarán atributos de Google al perfil público.
- El popup de GIS requiere DOM e inicialización en cliente. En Expo se usará un módulo nativo aislado en la app móvil y un development build. Se compartirán la máquina de estados, los textos ES/EN, los tipos y el intercambio con la API. Sin identificadores se mantiene el acceso tradicional.
- La revisión inicial de `main` y `dev` se completó con la comprobación del [PR de backend #52](https://github.com/itsnicolearias/radar-backend/pull/52) en `c085781`. Antes de activar el botón, desplegar esa API y su migración en el entorno correspondiente.

## Contrato comprobado con el backend

La base de la API termina en `/api`. Las dos plataformas envían JSON por HTTPS. Ver la [guía del servidor](https://github.com/itsnicolearias/radar-backend/blob/c0857814be3e482a29a562455883801ff9d4c850/DOCS/google-auth.md) y el cliente compartido en `packages/api/auth-service.ts`.

1. Enviar `POST /api/auth/google` con `{"idToken":"<ID token>","language":"es","acceptedTerms":false}`. La identidad se determina en el servidor por el identificador estable de Google. Para una cuenta vinculada, el HTTP 200 trae la sesión con `data.isNewUser=false`. El alta devuelve HTTP 201 y `data.isNewUser=true`.
2. Un HTTP 422 con `code: TERMS_REQUIRED` solicita confirmar la mayoría de edad y aceptar términos y política. `REGISTRATION_INCOMPLETE` también es 422 y señala datos faltantes. El error solo trae `success`, `message` y `code`. Tras la validación del servidor, el cliente lee `given_name` y `family_name` del ID token para determinar qué campos mostrar. Solo envía `firstName` y/o `lastName` faltantes al repetir la solicitud con `acceptedTerms:true`. Cada nombre recortado admite de 1 a 100 caracteres sin controles. El servidor da prioridad a los datos válidos de Google.
3. Un HTTP 409 con `GOOGLE_LINK_REQUIRED` inicia la vinculación explícita. El correo para el formulario procede de la credencial. Tras la confirmación, enviar correo y contraseña a `POST /api/auth/login`. Con el JWT obtenido en memoria, enviar `POST /api/auth/google/link` con `Authorization: Bearer <JWT de Radar>` y `{"idToken":"<ID token>","password":"<contraseña actual>"}`. Comprobar HTTP 200 con `{"success":true,"data":{"linked":true}}` y conservar el JWT del login original. Los datos decodificados en el cliente son solo ayudas de interfaz. El backend valida identidad, contraseña y coincidencia del correo.
4. Las sesiones de Google y contraseña incluyen `data.token` y `data.user` con `isVerified`. Antes de guardar una sesión de Google o vinculada, consultar `GET /api/profile` con el nuevo JWT para obtener la visibilidad efectiva. Comprobar que `data.User.userId` corresponde a la misma cuenta y usar `isVerified` e `isVisible` de ese perfil. Si el perfil falla o no coincide, no publicar la sesión. Solo se guarda y se envía a Socket.io el JWT de Radar. La credencial de Google se descarta al completar, cancelar, desmontar o expirar el formulario.
5. Gmail verificado y Workspace con dominio alojado pueden llegar verificados. Otras direcciones necesitan el correo de Radar. Los avisos dependen del estado devuelto y la bienvenida usa `isNewUser`. No se asignan nombre público ni foto de Google.

| Respuesta adicional | Acción del cliente |
| --- | --- |
| 400 o 401 en login tradicional para vincular | Pedir que se vuelva a ingresar la contraseña. |
| 403 `EMAIL_VERIFICATION_REQUIRED` | Verificar el correo de Radar antes de reintentar. Para pedir otro enlace, usar el acceso tradicional. |
| 409 `GOOGLE_IDENTITY_CONFLICT` | Detener el intento y conservar el vínculo existente. |
| 401 durante el intercambio | Pedir que se vuelva a elegir la cuenta. |
| 429 o 503 | Indicar que se debe esperar o que Google no está disponible. Conservar el acceso tradicional. |

## Configuración manual de Google

1. En [Google Cloud Console](https://console.cloud.google.com/), seleccionar o crear un proyecto para Radar. Separar producción de desarrollo y pruebas. En cada proyecto mantener los clientes web, Android e iOS del mismo ambiente juntos. Abrir [Google Auth Platform](https://console.cloud.google.com/auth/overview) y seleccionar **Comenzar**.
2. En **Branding / Información de la marca**, completar nombre Radar, correo de soporte y contacto del equipo. Usar el logo de Radar si corresponde. En producción indicar [inicio](https://use-radar.vercel.app/es), [privacidad](https://use-radar.vercel.app/es/privacy-policy) y [términos](https://use-radar.vercel.app/es/terms-conditions). También existen las rutas en inglés bajo `/en`. Revisar que sean públicas y coherentes con la política real de tratamiento de datos.
3. Agregar el dominio autorizado de la aplicación en Branding sin esquema ni ruta. Para el despliegue previsto comprobar `use-radar.vercel.app` y verificar la propiedad en Search Console con la cuenta administradora. Si Google no admite el subdominio compartido o no puede verificarse, usar un dominio propio verificado y actualizar URLs y orígenes. No solicitar la propiedad de todo `vercel.app`.
4. En **Audience / Público** elegir **Externo**. Mantener **Pruebas**, añadir los correos del equipo como usuarios de prueba y guardar. En **Data Access / Acceso a los datos** pedir solo identidad básica (`openid`, `email`, `profile`). No se necesita acceso sin conexión, permisos de Drive o Gmail ni una clave de API.
5. En **Clients / Clientes → Crear cliente → Aplicación web**, añadir orígenes JavaScript autorizados exactos. En producción agregar `https://use-radar.vercel.app`. En desarrollo agregar `http://localhost` y `http://localhost:3000`. Si se usa otro puerto, añadir ese origen exacto. Para preproducción usar una URL estable de Vercel en el proyecto de pruebas. Sin rutas, comodines ni barra final. Este flujo usa popup y callback JavaScript, por lo que no requiere URI de redirección web. Copiar el ID acabado en `.apps.googleusercontent.com`. Nunca copiar el secreto al frontend.
6. Para Android, obtener la huella SHA-1 de cada certificado que firme una variante instalada. Con el proyecto nativo generado, ejecutar `cd apps/expo/android && ./gradlew signingReport` para debug. Para EAS consultar `eas credentials -p android` desde `apps/expo`. Para la app distribuida por Play, copiar la SHA-1 de **Play Console → Integridad de la aplicación → Firma de aplicaciones**. Distinguir la firma de Play de la clave de subida. Guardar también SHA-256 para servicios que la exijan. Crear un cliente OAuth **Android** por combinación de `com.radar.app` y SHA-1. El SDK identifica la app por paquete y certificado y solicita el ID token con el cliente web.
7. Crear el cliente OAuth **iOS** con el identificador `com.itsnicolearias.radar.app`. Completar Team ID y App Store ID si corresponden. Copiar el ID de iOS. El plugin en `apps/expo/app.config.js` invierte sus segmentos para registrar el esquema de retorno `com.googleusercontent.apps.<prefijo>`. Se conserva el esquema `radar`. No se requieren archivos de Firebase.
8. Configurar `GOOGLE_CLIENT_ID` en el backend con el mismo cliente OAuth web que usan Next y Expo. El PR #52 acepta una audiencia por entorno. Revisar la audiencia real de los ID tokens de cada plataforma sin registrarlos. No aceptar clientes de pruebas en producción.

## Variables y compilaciones

| Dónde | Variable | Valor |
| --- | --- | --- |
| Backend del PR #52 | GOOGLE_CLIENT_ID | El mismo ID OAuth web de Next y Expo |
| Vercel y Next local | NEXT_PUBLIC_GOOGLE_CLIENT_ID | ID OAuth web del ambiente |
| Vercel y Next local | NEXT_PUBLIC_API_URL | Base de la API con /api |
| Expo Android e iOS | EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID | ID OAuth web del ambiente |
| Expo iOS | EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID | ID OAuth iOS del ambiente |
| Expo | EXPO_PUBLIC_API_URL | Base con /api accesible desde el dispositivo |

- En Vercel, abrir **Settings → Environment Variables**, asignar por separado Development, Preview y Production y recompilar el despliegue correspondiente. Para desarrollo local, exportar las variables en la terminal y ejecutar `npm ci` y `npm run web` desde la raíz. Sin ID web se conserva el acceso tradicional. Si Google se bloquea, también queda disponible el formulario.
- Si hay CSP, autorizar el script `https://accounts.google.com/gsi/client`, los marcos y conexiones de `https://accounts.google.com/gsi/` y el estilo `https://accounts.google.com/gsi/style`. Revisar `Cross-Origin-Opener-Policy: same-origin-allow-popups` si se aplica aislamiento que rompe el popup. Permitir en CORS de la API el origen de cada entorno, POST, OPTIONS, Authorization, Content-Type y ngrok-skip-browser-warning.
- En Expo configurar las variables públicas por entorno en EAS y en la terminal local. Desde `apps/expo`, revisar `npx expo config --type introspect` y comprobar el esquema en CFBundleURLTypes. Compilar con `npx expo run:android` o `npx expo run:ios` (macOS con Xcode). Si ya hay carpetas nativas, sincronizar el plugin con `npx expo prebuild` y revisar el diff antes de compilar. Como alternativa con EAS y perfil development configurado, ejecutar `eas build --profile development --platform android` y su equivalente con `ios`. Instalar la nueva app y ejecutar `npx expo start --dev-client`. Expo Go no incluye este módulo. Recompilar al añadir el módulo o cambiar el esquema de iOS. Una actualización OTA por sí sola no añade código nativo.
- El SDK nativo se importa bajo demanda dentro de Expo. Se cierra su sesión tras obtener la credencial para poder elegir otra cuenta. GIS web usa el botón oficial sin One Tap ni selección automática. El cierre del popup no siempre genera un evento en GIS. El usuario puede cancelar explícitamente en Radar, reintentar o usar el formulario habitual.

Referencias oficiales de [GIS web](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [verificación en servidor](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), [marca](https://developers.google.com/identity/branding-guidelines) e [integración Expo](https://docs.expo.dev/guides/google-authentication/).

## Comprobación y salida a producción

### Integración local con el PR #52 el 16/12/2026

- Se compiló el servidor en `c085781` y se ejecutaron sus 18 pruebas de Google con PostgreSQL 17.9 aislado. Pasaron las 18.
- En Chromium con emulación de Pixel 7, se conectó el build web a las rutas reales de autenticación y perfil de ese commit. Se utilizó un esquema de prueba nuevo con la migración de Google y plan Free. Se simularon el selector de cuenta, los certificados de Google, el correo, el socket y las rutas ajenas a autenticación y perfil. El servidor validó las firmas RSA locales con su biblioteca oficial.
- Se comprobó que el primer 422 no crea usuario, el alta 201 admite un apellido de una letra, el inicio recurrente conserva la cuenta por identificador aunque cambie el correo de Google, la recarga conserva el modo invisible y una dirección externa recibe el aviso de verificación. Para una cuenta local se probaron contraseña errónea, bloqueo 403, verificación de correo, vinculación 200 y reingreso con el mismo usuario. No se accedió a producción.
- El frontend actualizado pasó build web, TypeScript en Next y Expo, exportación de ambas plataformas, `npm ci --dry-run` y la prueba simulada descrita abajo. Los pasos con OAuth real y binarios firmados siguen pendientes.

### Pruebas del frontend el 16/12/2026

- `npm run build:web` pasó con una API local e ID ficticio. Next generó 35 páginas. El aviso de deprecación del middleware ya existía. Se comprobó que los archivos estáticos de Next no contengan el módulo nativo.
- `npx tsc --noEmit --incremental false -p apps/next` y el equivalente para `apps/expo` pasaron. Antes del cambio, Next reportaba dos errores de tipo en los metadatos de las traducciones. La carga tipada de los mensajes comunes los resolvió.
- Desde `apps/expo`, `npx expo config --type introspect` incluyó el esquema de retorno de iOS. `npx expo export --platform android --platform ios --max-workers 2` generó ambos bundles Hermes. Se usaron identificadores ficticios. Quedan pendientes las compilaciones nativas firmadas y los dispositivos reales.
- `npm run lint` falló por scripts ausentes en varios workspaces y por el comando retirado `next lint`. Pasó ESLint 9 directo sobre los JS/TS modificados con una configuración temporal de reglas recomendadas, parser TypeScript y reglas de hooks, sin no-undef ni no-unused-vars. Pasó `git diff --check`.
- El lock inicial carecía de dependencias opcionales y de pares para una instalación limpia. Se sincronizó con npm 11 al añadir el SDK a Expo. Después pasaron `npm ci` y un segundo build web desde una copia limpia sin ID de Google. En Chromium a 320 px se verificaron el formulario habitual sin solicitudes a Google y las dos traducciones de privacidad.
- `tests/google-auth.mjs` pasó en Chromium con perfiles Pixel 7 y Desktop Chrome. El SDK, API y Socket.io se simulan. Se comprobaron las dos pantallas en ambos idiomas, orden del botón, ancho móvil, cancelación, datos faltantes, consentimiento, apodo sin aviso de correo, persistencia, modo invisible, cierre y cambio de cuenta, JWT del socket, vínculo con reintento de contraseña y rechazo de identidad distinta, errores de servidor, bloqueo del SDK y acceso y alta tradicionales. Se inspeccionó también la presentación a 360 px. La imagen y el comportamiento reales del botón de GIS quedan por comprobar.

Para repetir esta prueba desde la raíz, usar Node 24 con Chromium y `@playwright/test` disponible. Los valores de este ejemplo funcionan únicamente con la simulación. Asegurarse de que el puerto de pruebas de la API no apunte a un servicio real.

```bash
npm ci
npm install --no-save --package-lock=false @playwright/test
npx playwright install chromium
NEXT_PUBLIC_API_URL=http://127.0.0.1:3211/api NEXT_PUBLIC_GOOGLE_CLIENT_ID=radar-test.apps.googleusercontent.com npm run build:web
NEXT_PUBLIC_API_URL=http://127.0.0.1:3211/api npm run start -w @radar/next
# En otra terminal
node tests/google-auth.mjs
```

Para un Chromium instalado, indicar la ruta en `RADAR_TEST_CHROMIUM`. Se puede configurar el origen de Next con `RADAR_NEXT_URL` y la base de API interceptada con `RADAR_TEST_API`. La base debe coincidir con la del build.

### Validación manual pendiente

1. Probar primero en una URL de preproducción autorizada con backend real. Confirmar que una solicitud inicial de una identidad nueva no deja filas de usuario ni sesión. Cancelar en Google, reintentar, abrir los dos documentos legales y cancelar el alta. Repetir y aceptar. Verificar que se piden solo datos faltantes, que aparece la bienvenida sin aviso de correo si está verificado y que el perfil público no recibe nombre ni foto de Google.
2. Recargar, abrir un servicio autenticado y comprobar Socket.io. Cerrar sesión desde Perfil, entrar otra vez y elegir una segunda cuenta. Verificar que no quedan datos de la anterior. Repetir con modo invisible y con usuario local pendiente de verificación. Comprobar que el reenvío de correo se ofrece solo cuando corresponde.
3. Con un correo ya registrado por contraseña, probar cancelación, contraseña incorrecta, credencial vencida y vínculo válido. Confirmar en backend el mismo userId, preferencias, conexiones y contenido. Comprobar que un JWT de otra cuenta no puede vincular ese correo. Probar que ambos métodos de acceso siguen funcionando.
4. Repetir en Chrome, Safari móvil, Android con Play Services e iOS con el nuevo development build. Probar los idiomas, teclado, lector de pantalla, pantalla estrecha, popup bloqueado, red interrumpida y reintento. Confirmar el botón oficial y los orígenes reales. No incluir tokens en capturas ni informes.
5. Con el contrato confirmado, política revisada y pruebas aprobadas, en el proyecto de producción elegir **Audience → Publish app**. Completar la verificación que Google solicite. Preparar copia de seguridad, comprobar correos duplicados y aplicar la migración `20261216120000-add-google-auth` según la guía del servidor. Configurar el ID web y desplegar primero el backend. Luego activar las variables de producción y recompilar los clientes. Validar con una cuenta externa, revisar errores sin datos personales y mantener disponible el acceso tradicional. Para retirar el botón, quitar el ID web de cada entorno afectado y volver a compilar o restaurar el despliegue anterior.
