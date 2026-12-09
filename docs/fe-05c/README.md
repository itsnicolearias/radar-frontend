# FE-05C · Microinteracciones y feedback visual

## Comportamiento

- Chats muestra el historial inmediatamente. Los mensajes entrantes y las respuestas confirmadas por el servidor tienen una entrada de 220 ms. Las burbujas temporales muestran «Enviando…». Cada entrada se consume una vez.
- El indicador de la conversación usa su contador real. La navegación consulta el total de mensajes sin leer y lo vuelve a sincronizar después de recibir o marcar como leído. Los avisos de conexiones quedan fuera de ese total.
- En eventos, la presión reduce la opacidad y la escala. Marcar o quitar interés actualiza el estado y el conteo al confirmar la solicitud. Un fallo conserva el estado previo.
- Los avisos en primer plano muestran resultados de solicitudes y eventos de notificación del servidor. El historial de notificaciones y los eventos duplicados quedan en silencio. Se conserva la entrega del sistema en segundo plano cuando está disponible.
- Los diálogos de eventos, perfil, señales y bienvenida usan los tokens de FE-05A para entrar y salir. Web admite Escape, mantiene el foco dentro del diálogo abierto y lo devuelve al disparador al cerrar. El feedback continúa disponible con movimiento reducido.

## Evidencia y pruebas

Las capturas y el video usan datos de prueba interceptados por Chromium. El código de la aplicación recibe las mismas formas de respuesta HTTP y eventos que en su ejecución normal.

- Next.js · [Video del flujo](next.webm), [chat](next-chat.png), [notificación](next-notificacion.png), [modal](next-evento.png), [interés confirmado](next-interes.png) y [confirmación de señal](next-senal.png).
- Expo web · [Chat](expo-chat.png) y [modal de evento](expo-evento.png).
- 15 pruebas existentes de eventos, presentación y radar aprobadas con `node --test packages/{ui/events,features/events,features/radar}/*.test.mjs`.
- Prueba de navegador en [tests/fe-05c-feedback.mjs](../../tests/fe-05c-feedback.mjs). Cubre la entrada de mensajes, duplicados, no leídos, avisos, aceptación, foco, interés, señales y movimiento reducido en Next.js. También comprueba chat e interés en Expo web.
- Compilación de Next.js y exportación de Expo para Android, iOS y web aprobadas. El chequeo TypeScript de Expo pasó. Next.js conserva dos errores de tipo de la rama base en los metadatos de la página de idioma. La compilación usa la configuración existente que omite dichos errores.
- Queda pendiente la comprobación visual en dispositivos Android y iOS. La exportación comprueba que los bundles nativos se generan.

Para repetir la prueba de navegador, instalá Playwright en el entorno de desarrollo y ejecutá Next.js con `NEXT_PUBLIC_API_URL=http://127.0.0.1:3211/api`. El script intercepta esa URL. Configurá `RADAR_TEST_URL` si el servidor no está en `http://localhost:3000`. Si servís la exportación web de Expo con fallback a `index.html` y el mismo valor de `EXPO_PUBLIC_API_URL`, pasá su URL en `RADAR_TEST_EXPO_URL`.

```sh
RADAR_CHROMIUM=/usr/bin/chromium node tests/fe-05c-feedback.mjs
```

Para verificar manualmente, abrí dos cuentas en clientes distintos. Enviá un mensaje con la conversación abierta y otro con la lista visible. Volvé a abrir el hilo y comprobá que el historial aparezca estático y el contador se limpie al leer. Después enviá una señal, aceptá una solicitud y marcá y quitá interés en un evento. Repetí con movimiento reducido activado.

## Contratos y seguimiento del socket

Se reutilizan los endpoints y eventos existentes. La entrega no requiere migraciones ni variables de entorno nuevas.

**Seguimiento independiente · prueba de conexión y reconexión de Socket.IO.** En la rama base, la suscripción podía ejecutarse antes de que el hook expusiera el socket, y varios consumidores podían inicializar conexiones en paralelo durante la autenticación. FE-05C corrige el registro del listener en el cliente y verifica la primera conexión en la prueba de navegador. La prueba contra el servidor de integración debería cubrir una desconexión real, la reconexión y el cambio de sesión.
