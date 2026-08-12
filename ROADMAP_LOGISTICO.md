# Hoja de ruta logística

Este documento conserva las mejoras acordadas para continuar el proyecto por etapas. El orden propuesto prioriza primero la confiabilidad de los datos y luego la optimización operativa.

## Estado general

- **Implementado en esta entrega:** puntos 2 y 3.
- **Próximo recomendado:** punto 1, para poder cerrar cada período con cifras conciliadas contra el WMS.
- **Pendiente:** puntos 4 a 10.

## Decisiones de métricas

Para evitar mezclar conceptos que responden preguntas distintas, la aplicación separa:

- **Volumen facturable:** suma del valor absoluto de las unidades de las filas que la regla vigente marque como facturables. El signo del movimiento no reduce el volumen cobrado.
- **Operaciones de trabajo:** cantidad de filas/movimientos que la regla vigente marque como trabajo realizado.
- **Visitas logísticas:** una visita por cada fila válida con ubicación que participe del mapa. No se agrupan las alturas ni las repeticiones de un mismo módulo.
- **Productividad:** volumen facturable dividido entre horas directas realmente dedicadas a la tarea. Por ahora se muestra como no calculada porque todavía no existe una fuente confiable de horas por usuario, actividad y período; no se inferirá ni se inventará ese dato.

## 1. Conciliación y cierre del ciclo 21–20 — Pendiente

Crear un proceso de control antes de dar por cerrado cada período de facturación.

Alcance propuesto:

- Comparar totales de la web contra el WMS por período, operativa, aplicación, usuario y signo.
- Mostrar cantidad de filas, unidades positivas, unidades negativas, volumen facturable y filas excluidas o pendientes.
- Identificar duplicados de importación y archivos solapados mediante nombre, tamaño, período y huella digital.
- Informar diferencias con posibilidad de bajar un Excel de conciliación.
- Permitir que un administrador cierre el ciclo del 21 de un mes al 20 del siguiente.
- Guardar una instantánea del cierre para que cambios posteriores en reglas o archivos no alteren silenciosamente lo ya facturado.
- Exigir una reapertura explícita, con motivo y usuario responsable, para modificar un período cerrado.

**Criterio de aceptación:** para un archivo de control del WMS, los totales conciliados coinciden exactamente y toda diferencia puede rastrearse hasta sus filas de origen.

## 2. Separación entre volumen, trabajo y productividad — Implementado

Los indicadores dejan de usar “movimientos” como si fuera una única métrica. El resumen distingue volumen facturable, operaciones de trabajo, visitas logísticas y productividad.

Inicio incluye además un top de operarios ligado al mismo período, operativa y tarea, ordenable por volumen, operaciones o visitas. La futura tasa por hora ocupará ese mismo ranking cuando exista la base temporal necesaria.

La productividad queda deliberadamente pendiente hasta disponer de horas directas confiables. Cuando existan, la fórmula base será:

`Productividad = volumen facturable / horas directas de la actividad`

Más adelante podrán agregarse metas distintas por operativa, actividad, tipo de ubicación o cliente, sin cambiar la definición del dato real.

## 3. Catálogo configurable de actividades y reglas WIS — Implementado

Se incorpora un catálogo para que la interpretación de cada movimiento no quede dispersa en cálculos diferentes.

Cada regla puede definir, como mínimo:

- Aplicación, descripción de aplicación y signo del movimiento.
- Actividad logística asociada.
- Estado: incluido, excluido o pendiente de definición.
- Si aporta volumen facturable.
- Si cuenta como operación de trabajo.
- Si genera una visita y participa del mapa de calor.
- Si debe aparecer en el resumen de Inicio.
- Vigencia, versión y trazabilidad del cambio.

Las reglas se evalúan de manera uniforme en Reportes, Inicio, mapa de calor y exportaciones. Los permisos de edición quedan reservados a administradores.

**Revisión futura dentro del punto 4:** trasladar el catálogo y su historial desde el almacenamiento local a una base central, con versiones inmutables y aprobación de cambios.

## 4. Base central, API y auditoría — Pendiente

Migrar progresivamente el almacenamiento del navegador a una solución compartida para el uso simultáneo de aproximadamente diez personas.

Alcance propuesto:

- PostgreSQL como base de datos central.
- API para usuarios, permisos, importaciones, movimientos, reglas, embarques, inasistencias y cierres.
- Archivos originales opcionales: conservar una huella y los datos normalizados; permitir eliminar el archivo pesado cuando la política lo autorice.
- Registro de auditoría inmutable: quién creó, modificó, eliminó, importó, cerró o reabrió información.
- Copias de seguridad automáticas y prueba periódica de restauración.
- Controles de concurrencia para evitar que dos usuarios sobrescriban cambios.
- Separación de ambientes de prueba y producción.

**Criterio de aceptación:** dos equipos ven la misma información, los cambios tienen autor y fecha, y una copia de seguridad puede restaurarse.

## 5. Inventario, ocupación y slotting — Pendiente

Convertir el mapa de calor en una herramienta de decisión sobre capacidad y ubicación.

Indicadores y funciones propuestos:

- Ocupación por piso, calle, módulo, altura, tipo de ubicación y operativa.
- Capacidad disponible y ubicaciones bloqueadas, vacías o sobreocupadas.
- Rotación ABC por producto y frecuencia de acceso.
- Productos de alta rotación ubicados lejos de despacho o en alturas poco eficientes.
- Ubicaciones sin movimiento durante 30, 60 y 90 días.
- Afinidad entre productos que suelen prepararse juntos.
- Sugerencias de reubicación con beneficio estimado y control de ejecución.

**Criterio de aceptación:** el sistema identifica oportunidades de reubicación y permite medir el antes y el después.

## 6. Plan versus ejecutado y backlog — Pendiente

Agregar una vista diaria/semanal para planificar carga y detectar atrasos antes del cierre.

Alcance propuesto:

- Demanda planificada por actividad, operativa y turno.
- Capacidad disponible según dotación y productividad histórica confiable.
- Ejecutado, pendiente y porcentaje de cumplimiento.
- Backlog por antigüedad y prioridad.
- Proyección de hora o fecha de finalización.
- Alertas cuando el trabajo pendiente supere la capacidad del turno o comprometa un SLA.

**Criterio de aceptación:** al iniciar el turno se conoce la carga esperada y durante el día puede anticiparse un incumplimiento.

## 7. Excepciones, calidad y retrabajo — Pendiente

No medir únicamente cuánto se procesa, sino también con qué calidad.

Registro propuesto:

- Diferencias de inventario, faltantes, sobrantes y producto equivocado.
- Daños, averías, vencimientos y rechazos.
- Errores de ubicación y movimientos revertidos.
- Retrabajos, causa raíz, responsable de análisis y acción correctiva.
- Tasa de error por mil unidades y costo estimado de no calidad.
- Separación entre productividad bruta y productividad neta de retrabajos.

**Criterio de aceptación:** cada desvío relevante tiene causa, estado, responsable y tiempo de resolución.

## 8. Gestión avanzada de embarques — Pendiente

Ampliar la gestión actual para seguir el flujo completo y sus acuerdos de nivel de servicio.

Alcance propuesto:

- ETA y confirmaciones de llegada, control/ingreso, cross-docking y almacenamiento.
- Metas existentes: 48 horas desde llegada hasta control, 48 horas desde control hasta cross-docking y 72 horas desde control hasta almacenamiento.
- Semáforo de vencimiento, tiempo restante y alertas preventivas.
- Cantidad esperada versus recibida, diferencias y documentación pendiente.
- Desglose por contenedor, proveedor, operativa y prioridad.
- Tiempo total de permanencia y cumplimiento de SLA por etapa.

**Criterio de aceptación:** cualquier embarque atrasado o en riesgo se distingue sin revisar fechas manualmente.

## 9. Modelo analítico y Power BI — Pendiente

Diseñar una capa de datos estable antes de automatizar la integración.

Modelo propuesto:

- Tablas de hechos para movimientos, visitas, horas, embarques, ausencias, inventario y excepciones.
- Dimensiones comunes de fecha, ciclo 21–20, usuario, operativa, actividad, aplicación, producto y ubicación.
- Medidas certificadas con las mismas definiciones que la web.
- Tablero ejecutivo y vistas de operación, capacidad, servicio, calidad y embarques.
- Actualización programada una vez exista la base central.

**Criterio de aceptación:** un mismo filtro produce el mismo total en la web, la conciliación y Power BI.

## 10. Uso operativo en Android / PWA — Pendiente

Preparar una interfaz móvil instalable para los dispositivos utilizados en piso.

Alcance propuesto:

- PWA adaptable a pantalla táctil y lector de códigos.
- Inicio/cambio/fin de actividad con la menor cantidad posible de pulsaciones.
- Identificación de usuario y equipo.
- Cola sin conexión y sincronización al recuperar la red.
- Evitar doble registro mediante identificadores únicos.
- Consulta rápida de tareas, embarques, alertas y excepciones según rol.
- Modo kiosco y cierre de sesión seguro cuando el dispositivo sea compartido.

**Criterio de aceptación:** un operario puede registrar su actividad sin interrumpir el trabajo y los eventos se sincronizan una sola vez.

## Secuencia sugerida

1. Conciliación y cierre 21–20.
2. Base central, API y auditoría.
3. Plan versus ejecutado y backlog.
4. Excepciones y calidad.
5. Ocupación y slotting.
6. Embarques avanzados.
7. Modelo de Power BI.
8. Android / PWA.

La secuencia puede ajustarse según la necesidad operativa, pero conviene no automatizar indicadores ejecutivos antes de completar la conciliación y una fuente de datos central.
