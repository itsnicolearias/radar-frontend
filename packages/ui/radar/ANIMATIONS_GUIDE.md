# FE-05A · Animaciones del radar

| Efecto | Antes de FE-05A | Implementación |
| --- | --- | --- |
| Escaneo | Sin barrido giratorio en la pantalla del radar. | Línea verde y halo cian con estela de gradiente. Una vuelta lineal cada 4000 ms alrededor del centro geométrico. |
| Ondas | Tres ondas de 3500 ms que terminaban antes del círculo exterior. | Tres ondas de 3000 ms, desplazadas 1000 ms entre sí. Se expanden hasta el anillo exterior del 85 % y se desvanecen. Los anillos de distancia conservan su geometría. |
| Usuario central | Entrada con escala y resplandor fijo. | Resplandor verde pulsante y tres pings locales con acentos verde, cian y verde. Empiezan a los 0, 500 y 1000 ms y se limitan a 1,48 veces el diámetro del avatar. El avatar web queda centrado en el barrido y conserva sus 64 px. |
| Detección | Entradas al montar cada marcador con retrasos según su índice. | Entrada de 420 ms con escala 0 → 1,3 → 1 y opacidad 0 → 1. Cada ID de usuario o evento se registra por separado al verse por primera vez en la instancia del radar. Volver a mostrar un ID conocido después de cambiar el filtro conserva el marcador estable. |
| Selección | Escala al pulsar y al pasar el puntero en web. | Escala al pulsar en ambas plataformas. La selección emite un resplandor de 600 ms en verde para usuarios o rosa para eventos. En web, el hover requiere un puntero fino con soporte de hover. |

Los valores compartidos viven en `radar-motion.ts`. Next.js usa Framer Motion. Expo usa Reanimated para el barrido, las ondas, los pings y la respuesta de los marcadores, y mantiene Moti para animaciones existentes. Los contenedores geográficos se mantienen aparte de las transformaciones visuales. Los iconos de señal se animan dentro de un área pulsable fija.

Las capas decorativas dejan de ejecutarse fuera del viewport o en una pestaña oculta en web, y al perder foco o pasar a segundo plano en Expo. El movimiento reducido muestra los marcadores y controles de forma estática. Al volver a la pantalla se reinician los bucles decorativos. Los marcadores que ya se habían mostrado conservan su estado.

## Comprobación

En Next.js, ejecutar `npm run web` y abrir `/es/radar` con una sesión que tenga usuarios y eventos cercanos. Recargar la ruta en desarrollo para comprobar el montaje de marcadores con React Strict Mode.

1. Abrir el radar y observar al menos una vuelta. Confirmar el pivote, las tres ondas y los pings del avatar.
2. Refrescar con los mismos IDs, luego incorporar un usuario y un evento. Solo las incorporaciones deben tener entrada. Cambiar el radio y volver al anterior, comprobando posiciones y ausencia de reentradas.
3. Pulsar usuarios, eventos y señales. Comprobar los modales, el envío de señal y la navegación. Revisar que la brújula y los filtros conserven sus resultados.
4. Cambiar de pantalla o enviar la aplicación a segundo plano. Volver, activar movimiento reducido en el sistema y comprobar que los controles sigan funcionando.
