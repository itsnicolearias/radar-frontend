# RADAR — Directrices generales de desarrollo

## Reglas obligatorias

- Analizar el código existente antes de implementar cualquier cambio.
- Reutilizar componentes, servicios, modelos y utilidades existentes.
- No realizar refactorizaciones fuera del alcance asignado.
- Mantener compatibilidad con las funcionalidades actuales.
- No incorporar dependencias innecesarias ni servicios pagos sin autorización.
- No modificar archivos .env ni exponer credenciales.
- No ejecutar migraciones directamente sobre producción.
- Trabajar en una rama independiente y generar un pull request por tarea.
- No realizar merge automático.

## Frontend

Radar utiliza un monorepo con Next.js y Expo.

Todas las funcionalidades deben implementarse en ambas plataformas.

Compartir lógica, tipos, validaciones, configuración, servicios y estado siempre que sea posible.

Separar componentes visuales mediante implementaciones específicas de plataforma cuando corresponda.

Conservar la estética actual de Radar:

- Fondo principal: #000000.
- Color principal: #00FFB3.
- Color secundario: #197387.
- Eventos: #FF005C.
- Efectos de energía: #1DE3F2.
- Superficies: #1A1A1A y #0D0D0D.


## Entrega obligatoria

Cada tarea debe incluir:

- Resumen de la implementación.
- Archivos modificados.
- Decisiones técnicas tomadas.
- Pruebas ejecutadas y sus resultados.
- Cambios de contratos de API.
- Migraciones y comandos de ejecución, cuando corresponda.
- Variables de entorno nuevas, cuando corresponda.
- Pasos para realizar pruebas manuales.
- Riesgos y funcionalidades pendientes.

No afirmar que una funcionalidad fue probada si no se ejecutó la prueba correspondiente.