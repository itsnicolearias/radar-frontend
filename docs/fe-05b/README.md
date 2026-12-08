# FE-05B · Partículas ambientales y profundidad visual

El radar de Next.js y Expo tiene ocho partículas de 1 a 3,2 px o dp, con ciclos completos de 5,6 a 9,6 segundos. Dos gradientes radiales verdes y cian dan profundidad al fondo. Las partículas flotan detrás de los anillos y marcadores, dentro del círculo exterior del radar. La capa es decorativa, queda fuera del árbol de accesibilidad y deja pasar los toques y clics.

Ambas plataformas comparten coordenadas, colores y tiempos. Las posiciones iniciales son fijas. Next.js usa CSS en la hoja global existente y Expo usa Reanimated. Se reutilizan las condiciones de FE-05A para detener los ciclos cuando la pantalla pierde visibilidad o se activa el movimiento reducido. En ese estado los gradientes y los puntos permanecen visibles y estáticos.

La implementación vive en [packages/ui/radar](../../packages/ui/radar) y se integra en las dos [pantallas](../../apps). La capa usa los recursos incluidos en la aplicación y no requiere solicitudes nuevas, cambios de API, migraciones ni variables de entorno nuevas.

## Comparación visual

Las capturas son de las rutas del producto en Chromium con un viewport de 440 × 840. La versión anterior corresponde a `5659997` de FE-05C. Los datos del radar con marcadores se interceptaron únicamente en la prueba de navegador.

| Pantalla | Antes | Después |
| --- | --- | --- |
| Next.js · Radar vacío | <img src="next-before-vacio.png" width="210" alt="Radar vacío de Next.js antes"> | <img src="next-after-vacio.png" width="210" alt="Radar vacío de Next.js con profundidad ambiental"> |
| Next.js · Usuarios, señal y evento | <img src="next-before-marcadores.png" width="210" alt="Radar poblado de Next.js antes"> | <img src="next-after-marcadores.png" width="210" alt="Radar poblado de Next.js con profundidad ambiental"> |
| Expo web · Radar vacío | <img src="expo-before-vacio.png" width="210" alt="Radar vacío de Expo web antes"> | <img src="expo-after-vacio.png" width="210" alt="Radar vacío de Expo web con profundidad ambiental"> |
| Expo web · Usuarios, señal y evento | <img src="expo-before-marcadores.png" width="210" alt="Radar poblado de Expo web antes"> | <img src="expo-after-marcadores.png" width="210" alt="Radar poblado de Expo web con profundidad ambiental"> |

## Rendimiento

Se midieron tres ventanas de 8 segundos por variante en Chromium sin interfaz, alternando el orden de antes y después y usando el mismo radar poblado. La prueba registra intervalos de `requestAnimationFrame`, tiempo del hilo principal y tiempo de scripts con el protocolo de Chrome DevTools. El p95 describe la cadencia de los callbacks de JavaScript en Chromium.

| Plataforma | p95 de intervalos · antes → después | Hilo principal · antes → después | Scripts · antes → después |
| --- | --- | --- | --- |
| Next.js | 16,8 → 16,7 ms | 165,5 → 114,8 ms/s | 18,1 → 12,8 ms/s |
| Expo web | 16,7 → 16,7 ms | 70,3 → 66,5 ms/s | 20,6 → 19,7 ms/s |

La tabla muestra la mediana de las tres ventanas por versión. Cada ventana registró cero solicitudes al API. [Mediciones completas en Chromium 156.0.8078.79](rendimiento.json)

## Pruebas

- Pasaron las 15 pruebas existentes de eventos y radar con `node --test packages/{ui/events,features/events,features/radar}/*.test.mjs`.
- La prueba de Chromium comprobó ocho partículas, estabilidad tras cambiar el radio, exclusión de accesibilidad, recorte, pausa al cambiar la visibilidad, movimiento reducido y apertura de los marcadores de usuario, señal y evento.
- Pasaron la compilación de Next.js, la exportación de Expo para Android, iOS y web, y TypeScript de Expo. El chequeo TypeScript separado de Next.js conserva los dos errores de metadatos de la página de idioma presentes en la base.
- Queda pendiente comprobar la fluidez y el aspecto en dispositivos iOS y Android. Expo web ejecuta los componentes de la versión Expo en el navegador.

Para repetir la prueba, serví las compilaciones de ambas revisiones y plataformas con la URL de API local `http://127.0.0.1:3211/api` en `NEXT_PUBLIC_API_URL` y `EXPO_PUBLIC_API_URL`. El script intercepta esa URL. Para Expo web, configurá el servidor estático con fallback a `index.html`. Los puertos se pueden cambiar en `RADAR_NEXT_BEFORE`, `RADAR_NEXT_AFTER`, `RADAR_EXPO_BEFORE` y `RADAR_EXPO_AFTER`.

```sh
RADAR_CHROMIUM=/usr/bin/chromium RADAR_TEST_EVIDENCE=/tmp/radar-fe-05b node tests/fe-05b-ambient.mjs
```

Para comprobarlo manualmente, abrí Radar con el área vacía y luego con usuarios, una señal y un evento. Cambiá el radio y abrí cada tipo de marcador. Pasá la app a segundo plano y retomá. Finalmente, activá movimiento reducido y comprobá que las partículas queden estáticas.
