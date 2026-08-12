# Gestión de Personal

Proyecto de gestión de personal desarrollado con HTML, CSS y JavaScript.

## Operativas

Los nombres de las cuatro operativas se encuentran al comienzo de
`assets/js/ui.js`, dentro de la constante `OPERATIVAS`.

La pantalla Personal permite:

- asignar una operativa al registrar un operario;
- reasignar la operativa desde la tabla;
- filtrar el personal por operativa;
- identificar registros anteriores mediante la opción `Sin asignar`.

El filtro de Inicio actualiza los contadores de operarios totales y activos.

## Usuarios y permisos

En la primera apertura, el sistema solicita crear el administrador inicial.
Después de iniciar sesión:

- los administradores pueden crear operarios junto con sus cuentas;
- la sección `Usuarios` permite vincular cuentas a operarios anteriores;
- los administradores pueden cambiar roles y activar o desactivar accesos;
- los usuarios normales pueden consultar la información, pero no modificarla;
- la sesión se cierra al cerrar la pestaña o mediante `Cerrar sesión`.

Las contraseñas se derivan con PBKDF2 antes de guardarse. Sin embargo, esta
versión utiliza almacenamiento local del navegador y no reemplaza un sistema
de autenticación con servidor. Para utilizar varios equipos o dispositivos
Android será necesario incorporar una API y una base de datos central.

## Inasistencias

La sección `Inasistencias` permite a los administradores:

- registrar una jornada completa o una ausencia parcial;
- indicar el motivo, el período y observaciones;
- adjuntar certificados en PDF, JPG o PNG de hasta 5 MB;
- consultar totales, documentación pendiente y filtros por operario,
  operativa, motivo y fechas;
- descargar o eliminar los documentos adjuntos.

Los usuarios normales solo pueden consultar sus propios registros y no pueden
modificarlos. Los documentos se guardan en IndexedDB y los datos descriptivos
en el almacenamiento local del mismo navegador. Por tratarse de información
médica sensible, para un uso real en varios dispositivos se recomienda migrar
a un servidor con permisos, respaldo, cifrado y registro de auditoría.

## Gestión de embarques

La sección `Gestión de embarques` permite planificar y seguir la recepción de
carga por operativa. Cada registro incluye referencia, proveedor u origen,
tipo de carga, volumen estimado, fecha estimada de arribo, arribo confirmado,
ingreso al depósito y finalización de almacenaje.

El estado se calcula automáticamente según el avance de las fechas:

- `Próximo a arribar` para cargas todavía dentro de su ETA;
- `Demorado` cuando la ETA venció sin arribo confirmado;
- `Arribo confirmado` cuando se conoce la fecha real de llegada;
- `En almacenaje` después del ingreso al depósito;
- `Almacenaje finalizado` al completar la ubicación de la mercadería.

El panel muestra embarques activos, arribos de los próximos siete días,
demoras y procesos finalizados. También permite filtrar por operativa, estado
y rango de ETA. Los administradores pueden crear, editar y eliminar registros;
los usuarios normales tienen acceso de consulta.

## Reportes operativos

La sección `Reportes` incorpora un único menú `Acciones de Excel` para:

- descargar la plantilla oficial de Pickeos diarios;
- importar archivos `.xlsx` validados;
- exportar la base consolidada nuevamente a Excel.

Los archivos de Pickeos diarios deben identificarse con un nombre como
`Pickeos diarios - AAAA-MM-DD.xlsx` y conservar estos seis encabezados:
`Ubicación`, `Producto`, `Descripción`, `Cantidad preparada`, `Fecha y hora`
y `Usuario`. El sistema comprueba el nombre, los encabezados y los datos
obligatorios antes de aceptar una carga, y evita importar dos veces el mismo
archivo. Para conservar compatibilidad, también admite archivos anteriores
cuya sexta columna todavía se llame `Colector` y la interpreta como Usuario.

El selector de Reportes también incluye `Almacenamiento diario`. Sus archivos
deben llamarse `Almacenamiento diario - AAAA-MM-DD.xlsx` y utilizar los
encabezados `Ubicación`, `Producto`, `Descripción`, `Cantidad almacenada`,
`Fecha y hora` y `Usuario`. Este reporte mantiene sus registros separados de
Pickeos diarios, pero comparte operativas, filtros, ciclo, historial y
exportación.

`Trace de stock WIS` funciona como un tercer reporte independiente. Acepta
archivos cuyo nombre contenga `Movimientos` y utiliza exactamente ocho
columnas: `Fecha y hora`, `Nombre de usuario`, `Aplicación`, `Descripción de
aplicación`, `Producto`, `Descripción de producto`, `Ubicación` y
`Movimiento`. Conserva el signo positivo o negativo, admite hasta 250.000
filas, permite descargar una plantilla vacía y exporta los datos filtrados con
su operativa y archivo de origen. Para archivos filtrados directamente desde
WIS también admite los encabezados equivalentes `Alta`, `Usuario`,
`Desc. Aplicación`, `Cód. Prod.` y `Desc. Prod`.

La selección del tipo de reporte se realiza desde un único desplegable, en
lugar de las tarjetas de botones anteriores. En Trace de stock WIS hay un
segundo desplegable que combina `Aplicación · Descripción de aplicación`, para
evitar confundir descripciones similares. Cada movimiento se clasifica como
incluido, excluido o pendiente. El catálogo de la sección `Actividades` define
por separado si la fila aporta volumen facturable, una operación de trabajo,
una visita al mapa o visibilidad en Inicio. El panel separado de conceptos
pendientes fue retirado; esos movimientos siguen disponibles en el detalle y
la exportación con su estado y versión de regla correspondiente.

Las reglas predeterminadas incluyen los movimientos negativos de `EXP040` y
`PRD095`. En `PRD095 · Preparación de picking`, la salida del producto desde su
ubicación aporta volumen, trabajo y calor; la contrapartida positiva se conserva
como referencia sin duplicar unidades. Los negativos de `INV414`, `INV540` y
`AJUSTE_MANUAL` quedan pendientes mientras se revisan los ajustes de inventario.
Un administrador puede crear reglas por operativa, aplicación, descripción
exacta o comodín, signo y vigencia. Cada cambio incrementa la versión y queda
registrado en el historial local del catálogo.

El indicador `Total de unidades` suma el valor absoluto del movimiento
productivo y evita duplicar los pares que genera WIS. Para
`PRD095 · Preparación de picking` suma las unidades de la fila negativa y
utiliza esa misma fila en el mapa de calor porque contiene la ubicación física
de origen. Los registros sin una posición válida permanecen en el total, pero
no pueden dibujarse. En las demás aplicaciones conserva el signo productivo
definido por sus reglas y también muestra su valor absoluto en unidades.
El criterio de unidades es común a todas las aplicaciones de Trace WIS:
la intensidad del mapa siempre utiliza `Math.abs(Movimiento)`.

El resumen diferencia `Volumen facturable`, `Operaciones de trabajo` y
`Visitas logísticas`. La productividad por hora se muestra como no calculada:
no se divide por las horas generales porque todavía falta registrar tiempo por
usuario, fecha y tarea. Esta separación se aplica también a Inicio, el mapa y
la exportación.

Al pulsar `Importar Excel`, el sistema consulta primero si el archivo pertenece
a Forum, DirecTV, Decathlon o Libre. Los registros se guardan en IndexedDB y
pueden filtrarse por fecha, usuario, producto, ubicación u operativa. Esa
clasificación queda tanto en la importación como en sus filas y se muestra en
el historial. Cada importación puede eliminarse completa sin afectar las demás.
El detalle de movimientos permanece oculto por defecto y, al abrirse, se
presenta paginado en grupos de 25, 50 o 100 filas sin limitar los filtros,
indicadores ni la exportación.
Los usuarios normales pueden consultar, descargar la plantilla y exportar,
pero no importar ni eliminar datos.

El período de análisis admite fechas `Desde` y `Hasta`. También incluye un
acceso rápido por mes de facturación que calcula automáticamente el ciclo desde
el día 21 del mes anterior hasta el día 20 del mes seleccionado. Los
indicadores y la exportación respetan el rango activo. Este filtro es común a
Pickeos diarios, Almacenamiento diario y Trace de stock WIS, y queda preparado
para Productividad diaria cuando se incorpore su plantilla.

## Mapa de calor

El mapa de calor aparece dentro de `Reportes`, antes del detalle de Datos
consolidados, y utiliza directamente la actividad seleccionada: Pickeos diarios
o Almacenamiento diario. No es necesario importar el mismo archivo nuevamente.
El panel se concentra en ciclo 21–20, rango manual, usuario, operativa,
aplicación y operación, piso, tipo de ubicación y búsqueda por producto,
ubicación o aplicación. Un único selector de operativa filtra tanto los datos
como el mapa: Forum y Decathlon tienen sus planos activos, mientras que
DirecTV y Libre quedan preparados para incorporar sus geometrías.
Trace de stock WIS también alimenta el mapa de calor. Para evitar duplicar los
pares positivos y negativos, el mapa utiliza exclusivamente las filas cuya
regla habilita `Participa en mapa`; los excluidos y pendientes permanecen en el
detalle. La intensidad representa la cantidad de unidades en valor absoluto
por ubicación, no la cantidad de filas u operaciones.
Las visitas se contabilizan por separado: cada fila con una ubicación válida
suma una visita al módulo, incluso si corresponde a otra altura del mismo
módulo. El detalle de cada casilla presenta unidades y visitas juntas.
El selector combinado
`Aplicación · Descripción de aplicación` actualiza conjuntamente el mapa, los
indicadores y el detalle.

En Decathlon, `JAULADT10`, `JAULADT20` y `JAULADT30` se reconocen como zonas
especiales de picking y participan tanto en el total de unidades como en el
recuento de visitas y el mapa de calor. Las zonas especiales que no pertenecen
a un módulo físico (`PISOX`, `PISOY`, `PISOZ`, `AVERIAS` y jaulas DT) se muestran
en una sola casilla `Fuera del plano`. Su valor suma todas las unidades o
movimientos visibles y ofrece un detalle desplegable por ubicación con sus
unidades y visitas.

Las ubicaciones físicas sin movimientos durante tres meses se identifican en
azul-violeta como candidatas a reubicación. El cálculo toma como referencia la
fecha final seleccionada (o la fecha actual si no se indicó una) y respeta la
operativa, actividad y, para Decathlon, los filtros de piso y tipo. No utiliza
el filtro de fecha inicial, usuario ni búsqueda de texto, porque cualquier
movimiento de la ubicación debe mantenerla activa.

La marca de inactividad solo se habilita si los datos cargados alcanzan la
fecha límite de tres meses; de lo contrario, la leyenda indica que el historial
es insuficiente. Las zonas especiales como PISO y AVERIAS quedan excluidas.
En el indicador `Mayor frecuencia` se excluyen las zonas especiales cuyo código
o nombre comienza por `Piso`. Esas zonas continúan visibles en el plano y en
los totales generales; solamente quedan fuera de ese máximo.
El color representa la cantidad de movimientos en cada ubicación y la escala se
ajusta por percentil para que los valores extremos no oculten el resto de la
actividad.

Para ubicar la actividad en el plano, el sistema utiliza los primeros siete
caracteres de `Ubicación`. De esta forma, todas las alturas de un mismo frente
se consolidan en el módulo correspondiente: por ejemplo, `A.A.001.01`,
`A.A.001.02` y `A.A.001.05` se contabilizan juntas como `A.A.001`. La tabla de
datos conserva el código completo importado.

Forum cuenta con el plano A.A–A.T: 20 pasillos, dos bandas por pasillo,
ubicaciones 001–080 y 091–156, y la división central correspondiente a
081–090. En Forum, toda ubicación que comienza por `B` se agrupa en una zona
especial llamada `Piso Z`.

El plano de Decathlon utiliza la referencia `REG040-2026-08-01_14_04.xlsx`, con
11.545 ubicaciones únicas, 3.563 frentes físicos y ocho tipos de ubicación.
Permite filtrar por piso `X`, `Y` o `Z` y por tipo. El código completo se usa
para vincular el movimiento con su clasificación, mientras que el color se
consolida por piso, calle y módulo; las alturas y la cantidad de ubicaciones se
muestran al pasar el cursor. También conserva como zonas independientes
`AVERIAS`, `PISOX`, `PISOY` y `PISOZ`, aunque `PISOZ` todavía no figura en el
archivo de referencia recibido. La versión compacta utilizada por la web está
en `assets/data/ubicaciones-decathlon.json`.

Los pisos Y y Z muestran su corredor central. En Y corresponde al espacio
reservado entre los módulos 080 y 091; en Z se representa entre los módulos 040
y 041, conservando sin cambios los códigos originales de las ubicaciones.

La página de Reportes utiliza un ancho mayor y los módulos del plano se adaptan
al espacio disponible. En pantallas de escritorio esto reduce el desplazamiento
horizontal, especialmente en el mapa de Decathlon; en pantallas pequeñas se
mantiene el desplazamiento como respaldo para no perder ubicaciones.

Los datos de DirecTV y Libre ya pueden clasificarse y conservarse; cada mapa se
habilita agregando su geometría en `assets/js/mapa-calor.js`. Las importaciones
anteriores a esta función se interpretan como Forum para mantener
compatibilidad.

## Resumen operativo en Inicio

La pantalla `Inicio` consulta el Trace WIS guardado en `Reportes` y permite
elegir tarea, operativa y período. Las fechas
`Desde` y `Hasta` admiten consultas de uno o varios días, semanas o cualquier
rango personalizado. El acceso `Ciclo 21–20` calcula desde el día 21 del mes
anterior hasta el día 20 del mes de referencia, mientras que `Mes completo`
selecciona automáticamente desde el primer hasta el último día del mes.

Inicio utiliza un único selector de operativa. Este filtro actualiza el gráfico
y también los indicadores de horas, inasistencias y embarques activos. Las
tarjetas de cantidad de operarios y operarios activos no forman parte de este
resumen; esa información continúa disponible en la sección `Personal`.

El gráfico diario muestra volumen facturable y conserva como referencia el
período anterior; la distribución lateral cuenta operaciones por tarea. Los
indicadores muestran volumen, operaciones, usuarios y visitas por separado.
Debajo se incorpora un top de hasta diez operarios, ordenable por volumen,
operaciones o visitas y ligado a los mismos filtros. La productividad por hora
del ranking se activará cuando exista tiempo directo fiable por usuario y tarea.

## Hoja de ruta logística

Los puntos pendientes de conciliación, base central, capacidad, planificación,
calidad, embarques, Power BI y Android/PWA quedan conservados en
`ROADMAP_LOGISTICO.md` para desarrollarlos por etapas.

## Identidad visual

La interfaz utiliza la paleta institucional de Polo Oeste basada en verde,
gris y blanco. La marca compacta se encuentra en
`assets/img/polo-oeste-marca.png` y se utiliza tanto en la cabecera como en el
favicon del navegador. Los colores principales pueden ajustarse desde
`assets/css/variables.css`.

La pantalla de acceso incorpora un campo de puntos interactivo desarrollado
en JavaScript y Canvas, ubicado en `assets/js/dotfield.js`. El efecto responde
suavemente al cursor, reduce su densidad en pantallas pequeñas, respeta la
preferencia de movimiento reducido del dispositivo y se detiene mientras la
aplicación principal está visible.

## Exportaciones Excel

Las secciones Inicio, Personal, Usuarios, Gestión de embarques e Inasistencias
permiten descargar
archivos `.xlsx`. La exportación completa de Inicio crea hojas separadas para
el resumen y cada conjunto de datos disponible. Las hojas incluyen encabezados,
filtros, primera fila fija y anchos de columna adaptados al contenido.

Los archivos médicos adjuntos, las contraseñas derivadas y los datos internos
de autenticación no se incorporan a ninguna exportación. Los usuarios normales
solo exportan las inasistencias que pueden consultar en pantalla. La generación
se realiza localmente con JSZip, incluido en `assets/vendor`, por lo que no
requiere conexión a internet.
