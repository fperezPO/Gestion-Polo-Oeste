const TIPO_REPORTE_PICKEOS = "pickeos_diarios";
const NOMBRE_REPORTE_PICKEOS = "Pickeos diarios";
const TIPO_REPORTE_ALMACENAMIENTO = "almacenamiento_diario";
const NOMBRE_REPORTE_ALMACENAMIENTO = "Almacenamiento diario";
const TIPO_REPORTE_TRACE_WIS = "trace_stock_wis";
const NOMBRE_REPORTE_TRACE_WIS = "Trace de stock WIS";
const TODAS_OPERACIONES_TRACE_WIS = "Todas";
const SIN_DESCRIPCION_APLICACION = "__sin_descripcion__";
const SEPARADOR_OPERACION_TRACE_WIS = "\u001f";
const NOMBRE_BASE_REPORTES = "gestion_personal_reportes";
const VERSION_BASE_REPORTES = 2;
const ALMACEN_IMPORTACIONES = "importaciones";
const ALMACEN_FILAS_REPORTES = "filas";
const TAMANO_MAXIMO_REPORTE = 25 * 1024 * 1024;
const MAXIMO_FILAS_REPORTE = 100000;
const FILAS_POR_PAGINA_PREDETERMINADAS = 25;
const OPERATIVA_REPORTE_PREDETERMINADA = "Forum";
const PLANTILLA_PICKEOS =
    "assets/templates/plantilla-pickeos-diarios.xlsx";
const PLANTILLA_ALMACENAMIENTO =
    "assets/templates/plantilla-almacenamiento-diario.xlsx";
const PLANTILLA_TRACE_WIS =
    "assets/templates/plantilla-trace-stock-wis.xlsx";
const ENCABEZADOS_PICKEOS = [
    { nombre: "Ubicación", clave: "ubicacion" },
    { nombre: "Producto", clave: "producto" },
    { nombre: "Descripción", clave: "descripcion" },
    { nombre: "Cantidad preparada", clave: "cantidad" },
    { nombre: "Fecha y hora", clave: "fechaHora" },
    { nombre: "Usuario", clave: "usuario", alias: ["Colector"] }
];
const ENCABEZADOS_ALMACENAMIENTO = [
    { nombre: "Ubicación", clave: "ubicacion" },
    { nombre: "Producto", clave: "producto" },
    { nombre: "Descripción", clave: "descripcion" },
    { nombre: "Cantidad almacenada", clave: "cantidad" },
    { nombre: "Fecha y hora", clave: "fechaHora" },
    { nombre: "Usuario", clave: "usuario", alias: ["Colector"] }
];
const ENCABEZADOS_TRACE_WIS = [
    { nombre: "Fecha y hora", clave: "fechaHora", alias: ["Alta"] },
    {
        nombre: "Nombre de usuario",
        clave: "usuario",
        alias: ["Usuario"]
    },
    { nombre: "Aplicación", clave: "aplicacion" },
    {
        nombre: "Descripción de aplicación",
        clave: "descripcionAplicacion",
        alias: ["Desc. Aplicación", "Descripción aplicación"]
    },
    {
        nombre: "Producto",
        clave: "producto",
        alias: ["Cód. Prod.", "Código de producto"]
    },
    {
        nombre: "Descripción de producto",
        clave: "descripcion",
        alias: ["Desc. Prod", "Desc. Producto", "Descripción"]
    },
    { nombre: "Ubicación", clave: "ubicacion" },
    { nombre: "Movimiento", clave: "movimiento" }
];
const CONFIGURACIONES_REPORTES = {
    [TIPO_REPORTE_PICKEOS]: {
        tipo: TIPO_REPORTE_PICKEOS,
        nombre: NOMBRE_REPORTE_PICKEOS,
        plantilla: PLANTILLA_PICKEOS,
        nombrePlantilla: "Plantilla pickeos diarios.xlsx",
        palabrasNombre: ["pickeo", "diari"],
        nombreEsperado: "Pickeos diarios - AAAA-MM-DD.xlsx",
        encabezados: ENCABEZADOS_PICKEOS,
        requiereUbicacion: false,
        encabezadoCantidad: "Cantidad preparada",
        prefijoExportacion: "pickeos-diarios",
        descripcionSelector:
            "Preparación diaria por ubicación, producto y usuario.",
        tituloLineas: "Líneas de pickeo",
        tituloUnidades: "Unidades preparadas",
        tituloConsolidado: "Pickeos consolidados"
    },
    [TIPO_REPORTE_ALMACENAMIENTO]: {
        tipo: TIPO_REPORTE_ALMACENAMIENTO,
        nombre: NOMBRE_REPORTE_ALMACENAMIENTO,
        plantilla: PLANTILLA_ALMACENAMIENTO,
        nombrePlantilla: "Plantilla almacenamiento diario.xlsx",
        palabrasNombre: ["almacenamiento", "diari"],
        nombreEsperado: "Almacenamiento diario - AAAA-MM-DD.xlsx",
        encabezados: ENCABEZADOS_ALMACENAMIENTO,
        requiereUbicacion: true,
        encabezadoCantidad: "Cantidad almacenada",
        prefijoExportacion: "almacenamiento-diario",
        descripcionSelector:
            "Mercadería almacenada por ubicación, producto y usuario.",
        tituloLineas: "Líneas almacenadas",
        tituloUnidades: "Unidades almacenadas",
        tituloConsolidado: "Almacenamiento consolidado"
    },
    [TIPO_REPORTE_TRACE_WIS]: {
        tipo: TIPO_REPORTE_TRACE_WIS,
        nombre: NOMBRE_REPORTE_TRACE_WIS,
        plantilla: PLANTILLA_TRACE_WIS,
        nombrePlantilla: "Plantilla movimientos WIS.xlsx",
        palabrasNombre: ["movimiento"],
        nombreEsperado: "Movimientos WIS - AAAA-MM-DD.xlsx",
        encabezados: ENCABEZADOS_TRACE_WIS,
        requiereUbicacion: true,
        encabezadoCantidad: "Movimiento",
        prefijoExportacion: "trace-stock-wis",
        descripcionSelector:
            "Movimientos WIS clasificados por aplicación y operación.",
        tituloLineas: "Operaciones de trabajo",
        tituloUnidades: "Volumen facturable",
        tituloConsolidado: "Trace de stock WIS consolidado",
        mostrarMapa: true,
        resumenValorAbsoluto: true,
        maximoFilas: 250000,
        etiquetaBusqueda: "Producto, ubicación o aplicación",
        descripcionPeriodo:
            "El rango se aplica al Trace WIS. El mapa utiliza solo los " +
            "movimientos habilitados por el catálogo de reglas."
    }
};

let importacionesReportesCache = [];
let filasPickeosCache = [];
let filasAlmacenamientoCache = [];
let filasTraceWisCache = [];
let filasTraceWisCargadas = false;
let temporizadorMensajeReportes = null;
let paginaPickeosActual = 1;
let detallePickeosVisible = false;
let tipoReporteActivo = TIPO_REPORTE_PICKEOS;
let promesaModuloReglasTraceWis = null;

function asegurarModuloReglasTraceWis() {
    if (typeof globalThis.evaluarMovimientoTraceWis === "function") {
        return Promise.resolve();
    }

    if (promesaModuloReglasTraceWis) {
        return promesaModuloReglasTraceWis;
    }

    promesaModuloReglasTraceWis = new Promise((resolve, reject) => {
        const ruta = "assets/js/reglas-trace.js";
        const existente = Array.from(document.scripts).find((script) => {
            return script.src && script.src.endsWith(`/${ruta}`);
        });
        const script = existente || document.createElement("script");

        const finalizar = () => {
            if (typeof globalThis.evaluarMovimientoTraceWis === "function") {
                resolve();
                return;
            }

            reject(new Error(
                "reglas-trace.js se cargó, pero no publicó " +
                "evaluarMovimientoTraceWis."
            ));
        };

        if (existente) {
            if (typeof globalThis.evaluarMovimientoTraceWis === "function") {
                resolve();
            } else {
                existente.addEventListener("load", finalizar, { once: true });
                existente.addEventListener("error", () => reject(new Error(
                    `No se pudo cargar ${ruta}.`
                )), { once: true });
            }
            return;
        }

        script.src = ruta;
        script.async = false;
        script.addEventListener("load", finalizar, { once: true });
        script.addEventListener("error", () => reject(new Error(
            `No se pudo cargar ${ruta}.`
        )), { once: true });
        document.head.appendChild(script);
    }).catch((error) => {
        promesaModuloReglasTraceWis = null;
        throw error;
    });

    return promesaModuloReglasTraceWis;
}

function evaluarMovimientoTraceWisDisponible(fila) {
    const evaluar = globalThis.evaluarMovimientoTraceWis;

    if (typeof evaluar !== "function") {
        throw new Error(
            "El evaluador Trace WIS no está disponible. " +
            "Verificá la carga de assets/js/reglas-trace.js."
        );
    }

    return evaluar(fila);
}

function obtenerEstadoProductivoTraceWisDisponible(fila) {
    const obtenerEstado = globalThis.obtenerEstadoProductivoTraceWis;

    if (typeof obtenerEstado !== "function") {
        throw new Error("El módulo de reglas Trace WIS no está disponible.");
    }

    return obtenerEstado(fila);
}

function describirEstadoProductivoTraceWisDisponible(fila) {
    const describir = globalThis.describirEstadoProductivoTraceWis;

    if (typeof describir !== "function") {
        throw new Error("El módulo de reglas Trace WIS no está disponible.");
    }

    return describir(fila);
}

if (typeof globalThis.addEventListener === "function") {
    globalThis.addEventListener("reglas-trace-actualizadas", () => {
        if (!document.getElementById("selector-tipo-reporte")) {
            return;
        }

        mostrarReporteActivo();
        mostrarHistorialImportaciones();

        if (typeof actualizarMapaCalorDesdeReportes === "function") {
            actualizarMapaCalorDesdeReportes().catch(console.error);
        }
    });
}

async function inicializarReportes() {
    await asegurarModuloReglasTraceWis();

    const administrador = esAdministrador();
    const filtrosDesdeInicio = obtenerFiltrosReportesDesdeInicio();

    if (
        filtrosDesdeInicio &&
        CONFIGURACIONES_REPORTES[filtrosDesdeInicio.tipo]
    ) {
        tipoReporteActivo = filtrosDesdeInicio.tipo;
    }

    const archivo = document.getElementById("archivo-reporte-excel");
    const menu = document.getElementById("menu-excel-reportes");
    const tablaImportaciones = document.getElementById(
        "tabla-importaciones-reportes"
    );

    const aviso = document.getElementById("aviso-reportes-lectura");

    if (aviso) {
        aviso.hidden = administrador;
    }

    document.querySelectorAll("[data-requiere-admin-reportes]")
        .forEach((control) => {
            control.disabled = !administrador;
            control.title = administrador
                ? ""
                : "Solo los administradores pueden importar archivos";
        });

    cargarOperativasReportes();
    configurarDetalleMovimientosPickeos();
    configurarSelectorTipoReporte();

    if (menu) {
        menu.addEventListener("click", manejarAccionMenuReportes);
    }

    if (archivo && administrador) {
        archivo.addEventListener("change", manejarArchivoReporte);
    }

    [
        "filtro-desde-reportes",
        "filtro-hasta-reportes",
        "filtro-usuario-pickeos",
        "filtro-operativa-pickeos",
        "filtro-operacion-trace-wis",
        "filtro-piso-mapa",
        "filtro-tipo-ubicacion-mapa",
        "filtro-texto-pickeos"
    ].forEach((id) => {
        const control = document.getElementById(id);

        if (control) {
            control.addEventListener(
                id === "filtro-texto-pickeos" ? "input" : "change",
                () => {
                    paginaPickeosActual = 1;

                    if (id === "filtro-operativa-pickeos") {
                        actualizarOpcionesUsuarios();
                        actualizarOpcionesOperacionesTraceWis();
                    }

                    mostrarReporteActivo();
                }
            );
        }
    });

    const mesFacturacion = document.getElementById(
        "mes-facturacion-reportes"
    );

    if (mesFacturacion && !mesFacturacion.value) {
        mesFacturacion.value = obtenerMesFacturacionActual();
    }

    const aplicarCiclo = document.getElementById(
        "aplicar-ciclo-facturacion"
    );
    const limpiarPeriodo = document.getElementById(
        "limpiar-periodo-reportes"
    );

    if (aplicarCiclo) {
        aplicarCiclo.addEventListener(
            "click",
            aplicarCicloFacturacionReportes
        );
    }

    if (limpiarPeriodo) {
        limpiarPeriodo.addEventListener(
            "click",
            limpiarPeriodoReportes
        );
    }

    if (tablaImportaciones && administrador) {
        tablaImportaciones.addEventListener("click", (evento) => {
            const boton = evento.target.closest(
                "[data-eliminar-importacion]"
            );

            if (boton) {
                eliminarImportacionReporte(
                    boton.dataset.eliminarImportacion
                );
            }
        });
    }

    configurarDialogoOperativaImportacion();

    try {
        await actualizarDatosReportes();
        aplicarFiltrosReportesDesdeInicio(filtrosDesdeInicio);
        await asegurarModuloMapaCalor();
    } catch (error) {
        console.error(error);
        mostrarMensajeReportes(
            "No fue posible abrir el almacenamiento de reportes.",
            "error"
        );
    }
}

function obtenerFiltrosReportesDesdeInicio() {
    const filtros = globalThis.filtrosReportesDesdeInicio;
    return filtros && typeof filtros === "object" ? filtros : null;
}

function aplicarFiltrosReportesDesdeInicio(filtros) {
    if (!filtros) {
        return;
    }

    globalThis.filtrosReportesDesdeInicio = null;
    asignarValorFiltroReporte(
        "filtro-desde-reportes",
        String(filtros.desde || "")
    );
    asignarValorFiltroReporte(
        "filtro-hasta-reportes",
        String(filtros.hasta || "")
    );

    const operativa = OPERATIVAS.includes(filtros.operativa)
        ? filtros.operativa
        : TODAS_LAS_OPERATIVAS;
    asignarValorFiltroReporte("filtro-operativa-pickeos", operativa);
    asignarValorFiltroReporte("filtro-texto-pickeos", "");
    paginaPickeosActual = 1;
    actualizarOpcionesUsuarios();
    actualizarOpcionesOperacionesTraceWis();

    const selectorOperacion = document.getElementById(
        "filtro-operacion-trace-wis"
    );
    const operacion = String(filtros.operacion || "");

    if (
        selectorOperacion &&
        operacion &&
        operacion !== TODAS_OPERACIONES_TRACE_WIS &&
        [...selectorOperacion.options].some((opcion) => {
            return opcion.value === operacion;
        })
    ) {
        selectorOperacion.value = operacion;
    }

    mostrarReporteActivo();
    mostrarHistorialImportaciones();
}

function configurarDetalleMovimientosPickeos() {
    const alternar = document.getElementById("alternar-detalle-pickeos");
    const anterior = document.getElementById("pagina-anterior-pickeos");
    const siguiente = document.getElementById("pagina-siguiente-pickeos");
    const cantidad = document.getElementById("filas-por-pagina-pickeos");

    paginaPickeosActual = 1;
    detallePickeosVisible = false;

    if (alternar) {
        alternar.addEventListener("click", () => {
            detallePickeosVisible = !detallePickeosVisible;
            renderizarDetalleMovimientosPickeos(
                obtenerFilasFiltradasReporteActivo()
            );
        });
    }

    if (anterior) {
        anterior.addEventListener("click", () => {
            paginaPickeosActual = Math.max(1, paginaPickeosActual - 1);
            renderizarDetalleMovimientosPickeos(
                obtenerFilasFiltradasReporteActivo()
            );
        });
    }

    if (siguiente) {
        siguiente.addEventListener("click", () => {
            paginaPickeosActual += 1;
            renderizarDetalleMovimientosPickeos(
                obtenerFilasFiltradasReporteActivo()
            );
        });
    }

    if (cantidad) {
        cantidad.value = String(FILAS_POR_PAGINA_PREDETERMINADAS);
        cantidad.addEventListener("change", () => {
            paginaPickeosActual = 1;
            renderizarDetalleMovimientosPickeos(
                obtenerFilasFiltradasReporteActivo()
            );
        });
    }
}

function configurarSelectorTipoReporte() {
    const selector = document.getElementById("selector-tipo-reporte");

    if (selector) {
        selector.value = tipoReporteActivo;
        selector.addEventListener("change", async () => {
            await seleccionarTipoReporte(selector.value);
        });
    }
    actualizarInterfazTipoReporte();
}

async function seleccionarTipoReporte(tipo) {
    if (!CONFIGURACIONES_REPORTES[tipo] || tipo === tipoReporteActivo) {
        return;
    }

    tipoReporteActivo = tipo;
    paginaPickeosActual = 1;
    detallePickeosVisible = false;
    actualizarInterfazTipoReporte();

    if (tipoReporteActivo === TIPO_REPORTE_TRACE_WIS) {
        try {
            await cargarFilasTraceWisSiNecesario();
        } catch (error) {
            console.error(error);
            mostrarMensajeReportes(
                "No fue posible cargar los movimientos del Trace WIS.",
                "error"
            );
        }
    }

    actualizarOpcionesUsuarios();
    actualizarOpcionesOperacionesTraceWis();

    if (obtenerConfiguracionReporteActivo().mostrarMapa !== false) {
        try {
            await actualizarMapaCalorDesdeReportes();
        } catch (error) {
            console.error(error);
            mostrarMensajeReportes(
                "No fue posible actualizar el mapa de calor.",
                "error"
            );
        }
    }

    mostrarReporteActivo();
    mostrarHistorialImportaciones();
}

function actualizarInterfazTipoReporte() {
    const configuracion = obtenerConfiguracionReporteActivo();

    const selectorTipo = document.getElementById("selector-tipo-reporte");

    if (selectorTipo) {
        selectorTipo.value = tipoReporteActivo;
    }

    actualizarTexto(
        "descripcion-tipo-reporte-seleccionado",
        configuracion.descripcionSelector || configuracion.nombreEsperado
    );

    actualizarTexto("detalle-plantilla-reporte", configuracion.nombre);
    actualizarTexto(
        "detalle-importar-reporte",
        `Validar ${configuracion.nombre}`
    );
    actualizarTexto(
        "detalle-exportar-reporte",
        `${configuracion.nombre} filtrado`
    );
    actualizarTexto("titulo-lineas-reporte", configuracion.tituloLineas);
    actualizarTexto("titulo-unidades-reporte", configuracion.tituloUnidades);
    actualizarTexto(
        "titulo-datos-consolidados",
        configuracion.tituloConsolidado
    );
    actualizarTexto(
        "titulo-detalle-reporte",
        `Detalle de ${configuracion.nombre.toLowerCase()}`
    );
    actualizarTexto(
        "titulo-dialogo-importacion",
        `¿A qué operativa pertenece ${configuracion.nombre}?`
    );
    actualizarTexto(
        "detalle-dialogo-importacion",
        `La selección vinculará ${configuracion.nombre.toLowerCase()} ` +
            "con una operativa y no podrá cambiarse después de la carga."
    );
    actualizarTexto(
        "descripcion-periodo-reportes",
        configuracion.descripcionPeriodo ||
            "Este rango se aplica al reporte seleccionado. El mapa de " +
            "calor utiliza los movimientos del reporte activo."
    );
    actualizarTexto(
        "etiqueta-filtro-texto-reportes",
        "Producto, ubicación o aplicación"
    );

    const esTraceWis = configuracion.tipo === TIPO_REPORTE_TRACE_WIS;
    const tarjetaPicking = document.getElementById(
        "tarjeta-picking-reportes"
    );

    if (tarjetaPicking) {
        tarjetaPicking.hidden = !esTraceWis;
    }

    actualizarTexto(
        "detalle-archivos-resumen",
        esTraceWis
            ? "Cargas que aportan a facturación, picking, trabajo o mapa"
            : "Cargas dentro de la selección"
    );
    actualizarTexto(
        "detalle-lineas-resumen",
        esTraceWis
            ? "Una fila por operación habilitada"
            : "Movimientos consolidados"
    );
    actualizarTexto(
        "detalle-unidades-resumen",
        esTraceWis
            ? "Unidades cobrables en valor absoluto"
            : "Suma de cantidades"
    );
    actualizarTexto(
        "detalle-usuarios-resumen",
        esTraceWis
            ? "Usuarios con actividad contabilizada"
            : "Usuarios identificados"
    );
    actualizarTexto(
        "detalle-visitas-resumen",
        esTraceWis
            ? "Una por movimiento habilitado con ubicación"
            : "Una por registro con ubicación"
    );
    actualizarTexto(
        "detalle-productividad-resumen",
        "Requiere horas directas por usuario y actividad"
    );
    actualizarTexto(
        "nota-metricas-reportes",
        esTraceWis
            ? "El volumen facturable incluye solo recepción, almacenamiento " +
                "y expedición. Picking se muestra por separado; trabajo y " +
                "visitas siguen las reglas del catálogo de Actividades."
            : "El volumen suma cantidades; el trabajo cuenta registros y " +
                "las visitas requieren ubicación. La productividad por " +
                "hora necesita horas fiables por tarea."
    );
    actualizarTexto(
        "descripcion-detalle-reporte",
        esTraceWis
            ? "El detalle conserva movimientos incluidos, excluidos y pendientes."
            : "Consultá los registros filtrados solo cuando los necesites."
    );

    const campoDescripcion = document.getElementById(
        "campo-filtro-operacion-trace-wis"
    );

    if (campoDescripcion) {
        campoDescripcion.hidden = !esTraceWis;
    }

    const mapa = document.getElementById("bloque-mapa-reportes");

    if (mapa) {
        mapa.hidden = configuracion.mostrarMapa === false;
    }

    actualizarEncabezadosTablaReporte(configuracion);
}

function actualizarEncabezadosTablaReporte(configuracion) {
    const fila = document.getElementById("encabezados-tabla-reporte");

    if (!fila) {
        return;
    }

    fila.innerHTML = "";
    obtenerEncabezadosDetalleReporte(configuracion).forEach((texto) => {
        const encabezado = document.createElement("th");
        encabezado.textContent = texto;
        fila.appendChild(encabezado);
    });
}

function obtenerEncabezadosDetalleReporte(configuracion) {
    if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
        return [
            "Operativa",
            "Fecha y hora",
            "Nombre de usuario",
            "Aplicación",
            "Descripción de aplicación",
            "Producto",
            "Descripción de producto",
            "Ubicación",
            "Movimiento",
            "Signo",
            "Actividad logística",
            "Categoría de volumen",
            "Unidades facturables",
            "Unidades de picking",
            "Operación de trabajo",
            "Participa en mapa",
            "Visible en Inicio",
            "Estado de regla",
            "Regla aplicada",
            "Archivo de origen"
        ];
    }

    return [
        "Operativa",
        "Ubicación",
        "Producto",
        "Descripción",
        configuracion.encabezadoCantidad,
        "Fecha y hora",
        "Usuario",
        "Archivo de origen"
    ];
}

function obtenerConfiguracionReporteActivo() {
    return CONFIGURACIONES_REPORTES[tipoReporteActivo] ||
        CONFIGURACIONES_REPORTES[TIPO_REPORTE_PICKEOS];
}

async function asegurarModuloMapaCalor() {
    if (typeof inicializarMapaCalor === "function") {
        await inicializarMapaCalor();
        return;
    }

    await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/js/mapa-calor.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error(
            "No se pudo cargar assets/js/mapa-calor.js."
        ));
        document.head.appendChild(script);
    });

    if (typeof inicializarMapaCalor !== "function") {
        throw new Error("El módulo del mapa de calor no se inició.");
    }

    await inicializarMapaCalor();
}

function cargarOperativasReportes() {
    const selectorImportacion = document.getElementById(
        "operativa-importacion-reportes"
    );
    const selectorFiltro = document.getElementById(
        "filtro-operativa-pickeos"
    );

    if (selectorImportacion) {
        selectorImportacion.innerHTML = "";
        OPERATIVAS.forEach((operativa) => {
            agregarOpcion(selectorImportacion, operativa, operativa);
        });
        selectorImportacion.value = OPERATIVA_REPORTE_PREDETERMINADA;
    }

    if (selectorFiltro) {
        selectorFiltro.innerHTML = "";
        agregarOpcion(selectorFiltro, TODAS_LAS_OPERATIVAS, "Todas");
        OPERATIVAS.forEach((operativa) => {
            agregarOpcion(selectorFiltro, operativa, operativa);
        });
        selectorFiltro.value = OPERATIVA_REPORTE_PREDETERMINADA;
    }
}

function normalizarOperativaReporte(operativa) {
    return OPERATIVAS.includes(operativa)
        ? operativa
        : OPERATIVA_REPORTE_PREDETERMINADA;
}

function obtenerOperativaImportacionReporte() {
    return normalizarOperativaReporte(
        obtenerValorReporte("operativa-importacion-reportes")
    );
}

function configurarDialogoOperativaImportacion() {
    const dialogo = document.getElementById(
        "dialogo-operativa-importacion"
    );
    const archivo = document.getElementById("archivo-reporte-excel");
    const cancelar = document.querySelector(
        "[data-cancelar-operativa-importacion]"
    );

    if (archivo && dialogo) {
        archivo.addEventListener("change", () => {
            if (archivo.files.length) {
                dialogo.close();
            }
        });
    }

    if (cancelar && dialogo) {
        cancelar.addEventListener("click", () => dialogo.close());
    }
}

function solicitarOperativaImportacion() {
    const dialogo = document.getElementById(
        "dialogo-operativa-importacion"
    );

    const archivo = document.getElementById("archivo-reporte-excel");

    if (archivo) {
        archivo.value = "";
    }

    if (dialogo && typeof dialogo.showModal === "function") {
        dialogo.showModal();
        return;
    }

    const seleccion = window.prompt(
        `Indicá la operativa para ${obtenerConfiguracionReporteActivo()
            .nombre}: Forum, DirecTV, Decathlon o Libre.`,
        OPERATIVA_REPORTE_PREDETERMINADA
    );

    if (!seleccion) {
        return;
    }

    const operativa = OPERATIVAS.find((item) => {
        return normalizarTextoReporte(item) ===
            normalizarTextoReporte(seleccion);
    });

    if (!operativa) {
        mostrarMensajeReportes("La operativa indicada no es válida.", "error");
        return;
    }

    asignarValorFiltroReporte("operativa-importacion-reportes", operativa);
    abrirSelectorArchivoReporte();
}

function abrirSelectorArchivoReporte() {
    const archivo = document.getElementById("archivo-reporte-excel");

    if (archivo) {
        archivo.value = "";
        archivo.click();
    }
}

async function manejarAccionMenuReportes(evento) {
    const boton = evento.target.closest("[data-accion-reporte]");

    if (!boton || boton.disabled) {
        return;
    }

    const menu = document.getElementById("menu-excel-reportes");

    if (menu) {
        menu.open = false;
    }

    switch (boton.dataset.accionReporte) {
        case "descargar-plantilla":
            descargarPlantillaReporteActivo();
            break;

        case "importar": {
            if (!esAdministrador()) {
                return;
            }
            solicitarOperativaImportacion();
            break;
        }

        case "exportar":
            await exportarReporteActivo();
            break;
    }
}

function descargarPlantillaReporteActivo() {
    const configuracion = obtenerConfiguracionReporteActivo();
    const enlace = document.createElement("a");
    enlace.href = configuracion.plantilla;
    enlace.download = configuracion.nombrePlantilla;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    mostrarMensajeReportes(
        `Plantilla de ${configuracion.nombre} descargada.`,
        "exito"
    );
}

async function manejarArchivoReporte(evento) {
    const archivo = evento.target.files[0] || null;

    if (!archivo || !esAdministrador()) {
        return;
    }

    bloquearAccionesReportes(true);
    mostrarMensajeReportes(
        `Validando ${archivo.name}...`,
        ""
    );

    try {
        const configuracion = obtenerConfiguracionReporteActivo();
        validarArchivoReporte(archivo, configuracion);
        const operativa = obtenerOperativaImportacionReporte();
        const firma = crearFirmaArchivoReporte(archivo);
        const existente = importacionesReportesCache.some((importacion) => {
            return importacion.firmaArchivo === firma;
        });

        if (existente) {
            throw new Error(
                "Este mismo archivo ya fue importado anteriormente."
            );
        }

        const filas = await leerReporteDesdeXlsx(archivo, configuracion);
        const importacion = crearImportacionReporte(
            archivo,
            firma,
            filas,
            operativa,
            configuracion
        );
        await guardarImportacionReporte(importacion, filas);
        await actualizarDatosReportes();
        await actualizarMapaCalorDesdeReportes();
        mostrarMensajeReportes(
            `${archivo.name}: ${filas.length.toLocaleString("es-UY")} ` +
                `registros importados para ${operativa}.`,
            "exito"
        );
    } catch (error) {
        console.warn(error.message || error);
        mostrarMensajeReportes(
            error.message || "No fue posible importar el archivo.",
            "error"
        );
    } finally {
        evento.target.value = "";
        bloquearAccionesReportes(false);
    }
}

function validarArchivoReporte(archivo, configuracion) {
    if (!archivo.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("El archivo debe estar en formato .xlsx.");
    }

    if (archivo.size > TAMANO_MAXIMO_REPORTE) {
        throw new Error("El archivo supera el máximo permitido de 25 MB.");
    }

    const nombre = normalizarTextoReporte(archivo.name);

    const coincideNombre = configuracion.palabrasNombre.every((palabra) => {
        return nombre.includes(palabra);
    });

    if (!coincideNombre) {
        throw new Error(
            `El nombre no corresponde a ${configuracion.nombre}. ` +
            `Usá el formato “${configuracion.nombreEsperado}”.`
        );
    }
}

async function leerReporteDesdeXlsx(archivo, configuracion) {
    if (typeof JSZip !== "function") {
        throw new Error("No se encontró el lector de archivos Excel.");
    }

    const zip = await JSZip.loadAsync(archivo);
    const compartidos = await leerTextosCompartidosXlsx(zip);
    const rutaHoja = await obtenerRutaPrimeraHojaXlsx(zip);
    const hoja = zip.file(rutaHoja);

    if (!hoja) {
        throw new Error("El Excel no contiene una hoja de datos válida.");
    }

    const xml = await hoja.async("string");

    if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
        return convertirXmlXlsxEnTraceWis(
            xml,
            compartidos,
            configuracion
        );
    }

    const filasCrudas = convertirHojaXlsxEnFilas(xml, compartidos);

    if (filasCrudas.length < 2) {
        throw new Error(
            "La plantilla no contiene datos. Conservá los encabezados y " +
            "agregá al menos una fila."
        );
    }

    return convertirFilasCrudasEnReporte(filasCrudas, configuracion);
}

async function leerTextosCompartidosXlsx(zip) {
    const archivo = zip.file("xl/sharedStrings.xml");

    if (!archivo) {
        return [];
    }

    const xml = await archivo.async("string");
    const textos = [];
    const expresion = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
    let coincidencia;

    while ((coincidencia = expresion.exec(xml))) {
        textos.push(extraerTextosXmlReporte(coincidencia[1]));
    }

    return textos;
}

async function obtenerRutaPrimeraHojaXlsx(zip) {
    const libro = zip.file("xl/workbook.xml");
    const relaciones = zip.file("xl/_rels/workbook.xml.rels");

    if (!libro || !relaciones) {
        return "xl/worksheets/sheet1.xml";
    }

    const documentoLibro = parsearXmlReporte(
        await libro.async("string"),
        "libro"
    );
    const primeraHoja = documentoLibro.getElementsByTagName("sheet")[0];
    const relacionId = primeraHoja
        ? primeraHoja.getAttribute("r:id")
        : "";
    const documentoRelaciones = parsearXmlReporte(
        await relaciones.async("string"),
        "relaciones del libro"
    );
    const relacion = Array.from(
        documentoRelaciones.getElementsByTagName("Relationship")
    ).find((item) => item.getAttribute("Id") === relacionId);
    const destino = relacion ? relacion.getAttribute("Target") : "";

    if (!destino) {
        return "xl/worksheets/sheet1.xml";
    }

    return normalizarRutaInternaXlsx(destino);
}

function normalizarRutaInternaXlsx(destino) {
    const rutaInicial = destino.startsWith("/")
        ? destino.slice(1)
        : destino.startsWith("xl/")
            ? destino
            : `xl/${destino}`;
    const partes = [];

    rutaInicial.split("/").forEach((parte) => {
        if (parte === "..") {
            partes.pop();
        } else if (parte && parte !== ".") {
            partes.push(parte);
        }
    });

    return partes.join("/");
}

function convertirHojaXlsxEnFilas(xml, compartidos) {
    return Array.from(iterarFilasXlsxReporte(xml, compartidos));
}

function* iterarFilasXlsxReporte(xml, compartidos) {
    const expresionFilas = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
    let coincidenciaFila;

    while ((coincidenciaFila = expresionFilas.exec(xml))) {
        const valores = [];
        const atributosFila = coincidenciaFila[1] || "";
        const contenidoFila = coincidenciaFila[2] || "";
        const expresionCeldas = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
        let coincidenciaCelda;

        while ((coincidenciaCelda = expresionCeldas.exec(contenidoFila))) {
            const atributosCelda = coincidenciaCelda[1] || "";
            const referencia = obtenerAtributoXmlReporte(
                atributosCelda,
                "r"
            ) || "A1";
            const columna = indiceColumnaXlsx(referencia);
            valores[columna] = obtenerValorCeldaXlsxDesdeXml(
                atributosCelda,
                coincidenciaCelda[2] || "",
                compartidos
            );
        }

        if (valores.some((valor) => String(valor ?? "").trim() !== "")) {
            yield {
                numero: Number(obtenerAtributoXmlReporte(
                    atributosFila,
                    "r"
                )) || 0,
                valores
            };
        }
    }
}

function obtenerValorCeldaXlsxDesdeXml(
    atributos,
    contenido,
    compartidos
) {
    const tipo = obtenerAtributoXmlReporte(atributos, "t") || "";

    if (tipo === "inlineStr") {
        return extraerTextosXmlReporte(contenido);
    }

    const coincidenciaValor = contenido.match(
        /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/
    );
    const valor = coincidenciaValor
        ? decodificarTextoXmlReporte(coincidenciaValor[1])
        : "";

    if (tipo === "s") {
        return compartidos[Number(valor)] ?? "";
    }

    if (tipo === "b") {
        return valor === "1" ? "Sí" : "No";
    }

    if (
        (!tipo || tipo === "n") &&
        valor !== "" &&
        Number.isFinite(Number(valor))
    ) {
        return Number(valor);
    }

    return valor;
}

function extraerTextosXmlReporte(contenido) {
    const textos = [];
    const expresion = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let coincidencia;

    while ((coincidencia = expresion.exec(contenido))) {
        textos.push(decodificarTextoXmlReporte(coincidencia[1]));
    }

    return textos.join("");
}

function obtenerAtributoXmlReporte(atributos, nombre) {
    const expresion = new RegExp(
        `(?:^|\\s)${nombre}="([^"]*)"`,
        "i"
    );
    const coincidencia = atributos.match(expresion);
    return coincidencia
        ? decodificarTextoXmlReporte(coincidencia[1])
        : "";
}

function decodificarTextoXmlReporte(valor) {
    return String(valor ?? "")
        .replace(/&#x([0-9a-f]+);/gi, (_, codigo) => {
            return String.fromCodePoint(parseInt(codigo, 16));
        })
        .replace(/&#(\d+);/g, (_, codigo) => {
            return String.fromCodePoint(Number(codigo));
        })
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, "\"")
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&");
}

function indiceColumnaXlsx(referencia) {
    const letras = (referencia.match(/[A-Z]+/i) || ["A"])[0]
        .toUpperCase();
    let indice = 0;

    for (const letra of letras) {
        indice = indice * 26 + letra.charCodeAt(0) - 64;
    }

    return indice - 1;
}

function convertirFilasCrudasEnReporte(filas, configuracion) {
    const encabezados = filas[0].valores.map((valor) => {
        return String(valor ?? "").trim();
    });
    const indices = validarEncabezadosReporte(encabezados, configuracion);

    if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
        return convertirFilasCrudasEnTraceWis(
            filas,
            indices,
            configuracion
        );
    }

    const errores = [];
    const datos = filas.slice(1).map((fila) => {
        const cantidad = normalizarNumeroReporte(
            fila.valores[indices.cantidad]
        );
        const fecha = normalizarFechaHoraReporte(
            fila.valores[indices.fechaHora]
        );
        const ubicacion = textoCeldaReporte(fila, indices.ubicacion);
        const producto = textoCeldaReporte(fila, indices.producto);
        const usuario = textoCeldaReporte(fila, indices.usuario);

        if (
            !producto ||
            !Number.isFinite(cantidad) ||
            cantidad < 0 ||
            !fecha ||
            !usuario ||
            (configuracion.requiereUbicacion && !ubicacion)
        ) {
            errores.push(fila.numero || "sin número");
            return null;
        }

        return {
            ubicacion,
            producto,
            descripcion: textoCeldaReporte(fila, indices.descripcion),
            cantidad,
            fechaHora: fecha.fechaHora,
            fechaDia: fecha.fechaDia,
            usuario
        };
    }).filter(Boolean);

    if (errores.length) {
        const muestra = errores.slice(0, 5).join(", ");
        throw new Error(
            `Hay datos incompletos o inválidos en las filas ${muestra}. ` +
            (configuracion.requiereUbicacion
                ? "Ubicación, producto, cantidad, fecha y usuario son obligatorios."
                : "Producto, cantidad, fecha y usuario son obligatorios.")
        );
    }

    if (!datos.length) {
        throw new Error(
            `El archivo no contiene filas válidas de ${configuracion.nombre}.`
        );
    }

    const maximoFilas = configuracion.maximoFilas || MAXIMO_FILAS_REPORTE;

    if (datos.length > maximoFilas) {
        throw new Error(
            `El archivo supera el límite de ${maximoFilas.toLocaleString("es-UY")} filas.`
        );
    }

    return datos;
}

function convertirFilasCrudasEnTraceWis(filas, indices, configuracion) {
    const errores = [];
    const datos = filas.slice(1).map((fila) => {
        const dato = convertirFilaCrudaTraceWis(fila, indices);

        if (!dato) {
            errores.push(fila.numero || "sin número");
        }

        return dato;
    }).filter(Boolean);

    validarResultadoTraceWis(datos, errores, configuracion);
    return datos;
}

function convertirXmlXlsxEnTraceWis(xml, compartidos, configuracion) {
    let indices = null;
    const datos = [];
    const errores = [];
    const maximoFilas = configuracion.maximoFilas || MAXIMO_FILAS_REPORTE;

    for (const fila of iterarFilasXlsxReporte(xml, compartidos)) {
        if (!indices) {
            const encabezados = fila.valores.map((valor) => {
                return String(valor ?? "").trim();
            });
            indices = validarEncabezadosReporte(
                encabezados,
                configuracion
            );
            continue;
        }

        const dato = convertirFilaCrudaTraceWis(fila, indices);

        if (!dato) {
            errores.push(fila.numero || "sin número");
        } else {
            datos.push(dato);
        }

        if (datos.length > maximoFilas) {
            throw new Error(
                `El archivo supera el límite de ${maximoFilas.toLocaleString("es-UY")} filas.`
            );
        }
    }

    if (!indices) {
        throw new Error("El Excel no contiene una hoja de datos válida.");
    }

    validarResultadoTraceWis(datos, errores, configuracion);
    return datos;
}

function convertirFilaCrudaTraceWis(fila, indices) {
    const fecha = normalizarFechaHoraReporte(
        fila.valores[indices.fechaHora]
    );
    const usuario = textoCeldaReporte(fila, indices.usuario);
    const aplicacion = textoCeldaReporte(fila, indices.aplicacion);
    const producto = textoCeldaReporte(fila, indices.producto);
    const ubicacion = textoCeldaReporte(fila, indices.ubicacion);
    const movimiento = normalizarNumeroReporte(
        fila.valores[indices.movimiento]
    );

    if (
        !fecha ||
        !usuario ||
        !aplicacion ||
        !producto ||
        !ubicacion ||
        !Number.isFinite(movimiento) ||
        movimiento === 0
    ) {
        return null;
    }

    return {
        fechaHora: fecha.fechaHora,
        fechaDia: fecha.fechaDia,
        usuario,
        aplicacion,
        descripcionAplicacion: textoCeldaReporte(
            fila,
            indices.descripcionAplicacion
        ),
        producto,
        descripcion: textoCeldaReporte(fila, indices.descripcion),
        ubicacion,
        movimiento,
        cantidad: movimiento
    };
}

function validarResultadoTraceWis(datos, errores, configuracion) {

    if (errores.length) {
        const muestra = errores.slice(0, 5).join(", ");
        throw new Error(
            `Hay datos incompletos o inválidos en las filas ${muestra}. ` +
            "Fecha y hora, nombre de usuario, aplicación, producto, " +
            "ubicación y un movimiento distinto de cero son obligatorios."
        );
    }

    if (!datos.length) {
        throw new Error(
            "El archivo no contiene movimientos válidos del Trace de stock WIS."
        );
    }

    const maximoFilas = configuracion.maximoFilas || MAXIMO_FILAS_REPORTE;

    if (datos.length > maximoFilas) {
        throw new Error(
            `El archivo supera el límite de ${maximoFilas.toLocaleString("es-UY")} filas.`
        );
    }
}

function validarEncabezadosReporte(encabezados, configuracion) {
    const noVacios = encabezados.filter((encabezado) => encabezado !== "");
    const esperados = configuracion.encabezados.length;
    const faltantes = configuracion.encabezados.filter((item) => {
        return !noVacios.some((encabezado) => {
            return coincideEncabezadoReporte(item, encabezado);
        });
    });

    if (faltantes.length || noVacios.length !== esperados) {
        const detalle = faltantes.length
            ? ` Faltan: ${faltantes.map((item) => item.nombre).join(", ")}.`
            : "";
        throw new Error(
            `Los encabezados no coinciden con la plantilla de ` +
            `${configuracion.nombre}.${detalle} Descargá la plantilla y ` +
            `respetá sus ${esperados} columnas.`
        );
    }

    const indices = {};

    configuracion.encabezados.forEach((item) => {
        indices[item.clave] = encabezados.findIndex((encabezado) => {
            return coincideEncabezadoReporte(item, encabezado);
        });
    });

    return indices;
}

function coincideEncabezadoReporte(definicion, encabezado) {
    const recibido = normalizarTextoReporte(encabezado);
    const nombresValidos = [
        definicion.nombre,
        ...(definicion.alias || [])
    ];
    return nombresValidos.some((nombre) => {
        return normalizarTextoReporte(nombre) === recibido;
    });
}

function textoCeldaReporte(fila, indice) {
    return String(fila.valores[indice] ?? "").trim();
}

function normalizarNumeroReporte(valor) {
    if (typeof valor === "number") {
        return valor;
    }

    let texto = String(valor ?? "").trim().replace(/\s/g, "");

    if (texto.includes(",") && texto.includes(".")) {
        texto = texto.lastIndexOf(",") > texto.lastIndexOf(".")
            ? texto.replace(/\./g, "").replace(",", ".")
            : texto.replace(/,/g, "");
    } else if (texto.includes(",")) {
        texto = texto.replace(",", ".");
    }

    const numero = Number(texto);
    return Number.isFinite(numero) ? numero : NaN;
}

function normalizarFechaHoraReporte(valor) {
    if (typeof valor === "number" && Number.isFinite(valor)) {
        const milisegundos = Math.round((valor - 25569) * 86400000);
        const fecha = new Date(milisegundos);

        if (!Number.isNaN(fecha.getTime())) {
            return crearFechaReporte(
                fecha.getUTCFullYear(),
                fecha.getUTCMonth() + 1,
                fecha.getUTCDate(),
                fecha.getUTCHours(),
                fecha.getUTCMinutes(),
                fecha.getUTCSeconds()
            );
        }
    }

    const texto = String(valor ?? "").trim();
    const iso = texto.match(
        /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/
    );

    if (iso) {
        return crearFechaReporte(
            Number(iso[1]),
            Number(iso[2]),
            Number(iso[3]),
            Number(iso[4] || 0),
            Number(iso[5] || 0),
            Number(iso[6] || 0)
        );
    }

    const local = texto.match(
        /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/
    );

    if (local) {
        let ano = Number(local[3]);
        ano = ano < 100 ? 2000 + ano : ano;
        return crearFechaReporte(
            ano,
            Number(local[2]),
            Number(local[1]),
            Number(local[4] || 0),
            Number(local[5] || 0),
            Number(local[6] || 0)
        );
    }

    return null;
}

function crearFechaReporte(ano, mes, dia, hora, minuto, segundo) {
    const fecha = new Date(ano, mes - 1, dia, hora, minuto, segundo);

    if (
        fecha.getFullYear() !== ano ||
        fecha.getMonth() !== mes - 1 ||
        fecha.getDate() !== dia
    ) {
        return null;
    }

    const fechaDia = [ano, mes, dia]
        .map((parte, indice) => {
            return indice === 0
                ? String(parte).padStart(4, "0")
                : String(parte).padStart(2, "0");
        })
        .join("-");
    const horario = [hora, minuto, segundo]
        .map((parte) => String(parte).padStart(2, "0"))
        .join(":");

    return {
        fechaDia,
        fechaHora: `${fechaDia}T${horario}`
    };
}

function parsearXmlReporte(xml, nombre) {
    const documento = new DOMParser().parseFromString(
        xml,
        "application/xml"
    );

    if (documento.getElementsByTagName("parsererror").length) {
        throw new Error(`El Excel contiene ${nombre} dañados.`);
    }

    return documento;
}

function crearFirmaArchivoReporte(archivo) {
    return `${archivo.name}|${archivo.size}|${archivo.lastModified}`;
}

function crearImportacionReporte(
    archivo,
    firma,
    filas,
    operativa,
    configuracion
) {
    const fechas = filas.map((fila) => fila.fechaDia).sort();
    let totalUnidadesPicking = 0;
    const totalUnidades = filas.reduce((total, fila) => {
        if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
            const evaluacion = evaluarMovimientoTraceWisDisponible({
                ...fila,
                operativa
            });
            totalUnidadesPicking += Number(
                evaluacion.unidadesPicking || 0
            );
            const unidades = Number(evaluacion.unidadesFacturables || 0);
            return total + (evaluacion.facturable && Number.isFinite(unidades)
                ? unidades
                : 0);
        }

        const cantidad = Number(fila.cantidad || 0);
        return total + (configuracion.resumenValorAbsoluto
            ? Math.abs(cantidad)
            : cantidad);
    }, 0);

    return {
        id: generarId(),
        tipo: configuracion.tipo,
        nombreTipo: configuracion.nombre,
        operativa: normalizarOperativaReporte(operativa),
        nombreArchivo: archivo.name,
        firmaArchivo: firma,
        tamanoArchivo: archivo.size,
        cantidadFilas: filas.length,
        totalUnidades,
        totalUnidadesPicking,
        fechaDesde: fechas[0],
        fechaHasta: fechas[fechas.length - 1],
        importadoPor: obtenerUsuarioActual().id,
        fechaImportacion: new Date().toISOString()
    };
}

function abrirBaseReportes() {
    return new Promise((resolve, reject) => {
        const solicitud = indexedDB.open(
            NOMBRE_BASE_REPORTES,
            VERSION_BASE_REPORTES
        );

        solicitud.onupgradeneeded = () => {
            const base = solicitud.result;
            const transaccion = solicitud.transaction;
            let importaciones;

            if (!base.objectStoreNames.contains(ALMACEN_IMPORTACIONES)) {
                importaciones = base.createObjectStore(
                    ALMACEN_IMPORTACIONES,
                    { keyPath: "id" }
                );
            } else {
                importaciones = transaccion.objectStore(
                    ALMACEN_IMPORTACIONES
                );
            }

            if (!importaciones.indexNames.contains("tipo")) {
                importaciones.createIndex("tipo", "tipo", { unique: false });
            }

            if (!importaciones.indexNames.contains("firmaArchivo")) {
                importaciones.createIndex(
                    "firmaArchivo",
                    "firmaArchivo",
                    { unique: false }
                );
            }

            let filas;

            if (!base.objectStoreNames.contains(ALMACEN_FILAS_REPORTES)) {
                filas = base.createObjectStore(
                    ALMACEN_FILAS_REPORTES,
                    { keyPath: "id" }
                );
            } else {
                filas = transaccion.objectStore(ALMACEN_FILAS_REPORTES);
            }

            if (!filas.indexNames.contains("tipo")) {
                filas.createIndex("tipo", "tipo", { unique: false });
            }

            if (!filas.indexNames.contains("importacionId")) {
                filas.createIndex("importacionId", "importacionId", {
                    unique: false
                });
            }
        };

        solicitud.onsuccess = () => resolve(solicitud.result);
        solicitud.onerror = () => reject(solicitud.error);
        solicitud.onblocked = () => reject(new Error(
            "La base de Reportes está abierta en otra pestaña. " +
            "Cerrala y recargá esta página para actualizarla."
        ));
    });
}

async function guardarImportacionReporte(importacion, filas) {
    const base = await abrirBaseReportes();

    return new Promise((resolve, reject) => {
        const transaccion = base.transaction(
            [ALMACEN_IMPORTACIONES, ALMACEN_FILAS_REPORTES],
            "readwrite"
        );
        transaccion.objectStore(ALMACEN_IMPORTACIONES).add(importacion);
        const almacenFilas = transaccion.objectStore(
            ALMACEN_FILAS_REPORTES
        );

        filas.forEach((fila, indice) => {
            almacenFilas.add({
                ...fila,
                id: `${importacion.id}-${indice + 1}`,
                importacionId: importacion.id,
                tipo: importacion.tipo,
                operativa: importacion.operativa,
                nombreArchivo: importacion.nombreArchivo
            });
        });

        transaccion.oncomplete = () => {
            base.close();
            resolve();
        };
        transaccion.onerror = () => {
            base.close();
            reject(transaccion.error);
        };
    });
}

async function obtenerDatosAlmacenReportes(almacen, indice, valor) {
    const base = await abrirBaseReportes();

    return new Promise((resolve, reject) => {
        const transaccion = base.transaction(almacen, "readonly");
        const objeto = transaccion.objectStore(almacen);
        const indiceDisponible = Boolean(
            indice && objeto.indexNames.contains(indice)
        );
        const solicitud = indiceDisponible
            ? objeto.index(indice).getAll(valor)
            : objeto.getAll();

        solicitud.onsuccess = () => {
            const resultados = solicitud.result || [];
            resolve(
                indice && !indiceDisponible
                    ? resultados.filter((registro) => {
                        return registro && registro[indice] === valor;
                    })
                    : resultados
            );
        };
        solicitud.onerror = () => {
            base.close();
            reject(solicitud.error);
        };
        transaccion.oncomplete = () => base.close();
        transaccion.onabort = () => {
            base.close();
            reject(transaccion.error);
        };
    });
}

async function actualizarDatosReportes() {
    const cargarTraceWis = tipoReporteActivo === TIPO_REPORTE_TRACE_WIS;
    const [
        importaciones,
        filasPickeos,
        filasAlmacenamiento,
        filasTraceWis
    ] =
        await Promise.all([
        obtenerDatosAlmacenReportes(
            ALMACEN_IMPORTACIONES,
            "",
            ""
        ),
        obtenerDatosAlmacenReportes(
            ALMACEN_FILAS_REPORTES,
            "tipo",
            TIPO_REPORTE_PICKEOS
        ),
        obtenerDatosAlmacenReportes(
            ALMACEN_FILAS_REPORTES,
            "tipo",
            TIPO_REPORTE_ALMACENAMIENTO
        ),
        cargarTraceWis
            ? obtenerDatosAlmacenReportes(
                ALMACEN_FILAS_REPORTES,
                "tipo",
                TIPO_REPORTE_TRACE_WIS
            )
            : Promise.resolve(null)
    ]);

    importacionesReportesCache = importaciones.map((importacion) => ({
        ...importacion,
        operativa: normalizarOperativaReporte(importacion.operativa)
    })).sort((a, b) => {
        return b.fechaImportacion.localeCompare(a.fechaImportacion);
    });
    const operativasPorImportacion = new Map(
        importacionesReportesCache.map((importacion) => [
            importacion.id,
            importacion.operativa
        ])
    );
    filasPickeosCache = normalizarFilasGuardadasReporte(
        filasPickeos,
        operativasPorImportacion
    );
    filasAlmacenamientoCache = normalizarFilasGuardadasReporte(
        filasAlmacenamiento,
        operativasPorImportacion
    );
    if (filasTraceWis) {
        filasTraceWisCache = normalizarFilasGuardadasReporte(
            filasTraceWis,
            operativasPorImportacion
        );
        filasTraceWisCargadas = true;
    }

    if (!document.getElementById("tabla-pickeos-diarios")) {
        return;
    }

    actualizarOpcionesUsuarios();
    actualizarOpcionesOperacionesTraceWis();
    mostrarReporteActivo();
    mostrarHistorialImportaciones();
}

async function cargarFilasTraceWisSiNecesario() {
    if (filasTraceWisCargadas) {
        return;
    }

    const filas = await obtenerDatosAlmacenReportes(
        ALMACEN_FILAS_REPORTES,
        "tipo",
        TIPO_REPORTE_TRACE_WIS
    );
    const operativasPorImportacion = new Map(
        importacionesReportesCache.map((importacion) => [
            importacion.id,
            importacion.operativa
        ])
    );
    filasTraceWisCache = normalizarFilasGuardadasReporte(
        filas,
        operativasPorImportacion
    );
    filasTraceWisCargadas = true;
}

function normalizarFilasGuardadasReporte(filas, operativasPorImportacion) {
    return filas.map((fila) => {
        const esTraceWis = fila.tipo === TIPO_REPORTE_TRACE_WIS;
        const cantidad = Number(
            esTraceWis
                ? fila.movimiento ?? fila.cantidad ?? 0
                : fila.cantidad ??
                    fila.cantidadPreparada ??
                    fila.cantidadAlmacenada ??
                    0
        );

        const movimiento = esTraceWis
            ? Number(fila.movimiento ?? cantidad)
            : fila.movimiento;

        const filaNormalizada = {
            ...fila,
            cantidad,
            movimiento,
            usuario: fila.usuario || fila.colector || "",
            operativa: normalizarOperativaReporte(
                fila.operativa ||
                operativasPorImportacion.get(fila.importacionId)
            )
        };

        return {
            ...filaNormalizada,
            estadoProductivo: esTraceWis
                ? obtenerEstadoProductivoTraceWisDisponible(filaNormalizada)
                : fila.estadoProductivo
        };
    }).sort((a, b) => {
        return String(b.fechaHora || "").localeCompare(
            String(a.fechaHora || "")
        );
    });
}

async function actualizarMapaCalorDesdeReportes() {
    if (obtenerConfiguracionReporteActivo().mostrarMapa === false) {
        return;
    }

    if (
        !document.getElementById("mapa-calor-contenedor") ||
        typeof cargarDatosMapaCalor !== "function"
    ) {
        return;
    }

    await cargarDatosMapaCalor();
    mostrarMapaCalor();
}

function actualizarOpcionesUsuarios() {
    const selector = document.getElementById("filtro-usuario-pickeos");

    if (!selector) {
        return;
    }

    const seleccionado = selector.value || "Todos";
    const operativa = obtenerValorReporte("filtro-operativa-pickeos") ||
        TODAS_LAS_OPERATIVAS;
    const filasActivas = obtenerFilasReporteActivo();
    const filasOperativa = operativa === TODAS_LAS_OPERATIVAS
        ? filasActivas
        : filasActivas.filter((fila) => fila.operativa === operativa);
    const usuarios = [...new Set(
        filasOperativa.map((fila) => fila.usuario).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "es"));
    selector.innerHTML = "";
    agregarOpcion(selector, "Todos", "Todos los usuarios");
    usuarios.forEach((usuario) => agregarOpcion(
        selector,
        usuario,
        usuario
    ));
    selector.value = usuarios.includes(seleccionado)
        ? seleccionado
        : "Todos";
}

function actualizarOpcionesOperacionesTraceWis() {
    const selector = document.getElementById(
        "filtro-operacion-trace-wis"
    );

    if (!selector || tipoReporteActivo !== TIPO_REPORTE_TRACE_WIS) {
        return;
    }

    const seleccionado = selector.value || TODAS_OPERACIONES_TRACE_WIS;
    const operativa = obtenerValorReporte("filtro-operativa-pickeos") ||
        TODAS_LAS_OPERATIVAS;
    const filasOperativa = operativa === TODAS_LAS_OPERATIVAS
        ? filasTraceWisCache
        : filasTraceWisCache.filter((fila) => {
            return fila.operativa === operativa;
        });
    const operaciones = new Map();

    filasOperativa.forEach((fila) => {
        const clave = obtenerClaveOperacionTraceWis(fila);

        if (!operaciones.has(clave)) {
            operaciones.set(clave, obtenerEtiquetaOperacionTraceWis(fila));
        }
    });
    const opciones = [...operaciones.entries()].sort((a, b) => {
        return a[1].localeCompare(b[1], "es", { numeric: true });
    });

    selector.innerHTML = "";
    agregarOpcion(
        selector,
        TODAS_OPERACIONES_TRACE_WIS,
        "Todas las operaciones"
    );
    opciones.forEach(([clave, etiqueta]) => {
        agregarOpcion(selector, clave, etiqueta);
    });
    selector.value = operaciones.has(seleccionado)
        ? seleccionado
        : TODAS_OPERACIONES_TRACE_WIS;
}

function obtenerValorDescripcionAplicacionWis(fila) {
    const descripcion = String(fila.descripcionAplicacion || "").trim();
    return descripcion || SIN_DESCRIPCION_APLICACION;
}

function obtenerClaveOperacionTraceWis(fila) {
    const aplicacion = String(fila.aplicacion || "").trim().toUpperCase();
    return `${aplicacion}${SEPARADOR_OPERACION_TRACE_WIS}` +
        obtenerValorDescripcionAplicacionWis(fila);
}

function obtenerEtiquetaOperacionTraceWis(fila) {
    const aplicacion = String(fila.aplicacion || "Sin aplicación")
        .trim()
        .toUpperCase();
    const descripcion = obtenerValorDescripcionAplicacionWis(fila);
    return `${aplicacion} · ${descripcion === SIN_DESCRIPCION_APLICACION
        ? "Sin descripción"
        : descripcion}`;
}

function obtenerEtiquetaClaveOperacionTraceWis(clave) {
    if (!clave || clave === TODAS_OPERACIONES_TRACE_WIS) {
        return "Todas las operaciones";
    }

    const [aplicacion, descripcion = SIN_DESCRIPCION_APLICACION] =
        clave.split(SEPARADOR_OPERACION_TRACE_WIS);
    return `${aplicacion} · ${descripcion === SIN_DESCRIPCION_APLICACION
        ? "Sin descripción"
        : descripcion}`;
}

function obtenerMesFacturacionActual() {
    const hoy = new Date();
    const desplazamiento = hoy.getDate() >= 21 ? 1 : 0;
    const cierre = new Date(
        hoy.getFullYear(),
        hoy.getMonth() + desplazamiento,
        1
    );
    return `${cierre.getFullYear()}-${String(
        cierre.getMonth() + 1
    ).padStart(2, "0")}`;
}

function aplicarCicloFacturacionReportes() {
    const mes = obtenerValorReporte("mes-facturacion-reportes");

    if (!/^\d{4}-\d{2}$/.test(mes)) {
        mostrarMensajeReportes(
            "Seleccioná un mes de facturación válido.",
            "error"
        );
        return;
    }

    const [ano, numeroMes] = mes.split("-").map(Number);
    const desde = new Date(ano, numeroMes - 2, 21);
    const hasta = new Date(ano, numeroMes - 1, 20);
    asignarValorFiltroReporte(
        "filtro-desde-reportes",
        formatearFechaInputReporte(desde)
    );
    asignarValorFiltroReporte(
        "filtro-hasta-reportes",
        formatearFechaInputReporte(hasta)
    );
    reiniciarPaginaDetallePickeos();
    mostrarReporteActivo();
    mostrarMensajeReportes(
        `Ciclo aplicado: ${formatearFechaExcel(
            formatearFechaInputReporte(desde)
        )} al ${formatearFechaExcel(
            formatearFechaInputReporte(hasta)
        )}.`,
        "exito"
    );
}

function limpiarPeriodoReportes() {
    asignarValorFiltroReporte("filtro-desde-reportes", "");
    asignarValorFiltroReporte("filtro-hasta-reportes", "");
    reiniciarPaginaDetallePickeos();
    mostrarReporteActivo();
    mostrarMensajeReportes(
        "Se muestran todos los datos, sin límite de fechas.",
        "exito"
    );
}

function asignarValorFiltroReporte(id, valor) {
    const control = document.getElementById(id);

    if (control) {
        control.value = valor;
    }
}

function formatearFechaInputReporte(fecha) {
    return [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, "0"),
        String(fecha.getDate()).padStart(2, "0")
    ].join("-");
}

function obtenerPeriodoReportes() {
    return {
        desde: obtenerValorReporte("filtro-desde-reportes"),
        hasta: obtenerValorReporte("filtro-hasta-reportes")
    };
}

function periodoReportesEsValido() {
    const { desde, hasta } = obtenerPeriodoReportes();
    return !(desde && hasta && desde > hasta);
}

function filtrarFilasPorPeriodoReporte(filas, campoFecha) {
    const { desde, hasta } = obtenerPeriodoReportes();

    if (!periodoReportesEsValido()) {
        return [];
    }

    return filas.filter((fila) => {
        const fecha = fila[campoFecha] || "";
        return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
    });
}

function describirPeriodoReportes() {
    const { desde, hasta } = obtenerPeriodoReportes();

    if (desde && hasta) {
        return `${formatearFechaExcel(desde)} al ${formatearFechaExcel(hasta)}`;
    }

    if (desde) {
        return `Desde ${formatearFechaExcel(desde)}`;
    }

    if (hasta) {
        return `Hasta ${formatearFechaExcel(hasta)}`;
    }

    return "Sin límite de fechas";
}

function actualizarResumenPickeos(filas) {
    const configuracion = obtenerConfiguracionReporteActivo();
    const metricas = calcularMetricasOperativasReporte(filas, configuracion);

    actualizarTexto(
        "total-importaciones-pickeos",
        metricas.importaciones.size.toLocaleString("es-UY")
    );
    actualizarTexto(
        "total-lineas-pickeos",
        metricas.operaciones.toLocaleString("es-UY")
    );
    actualizarTexto(
        "total-unidades-pickeos",
        metricas.unidades.toLocaleString("es-UY", {
            maximumFractionDigits: 2
        })
    );
    actualizarTexto(
        "total-unidades-picking-reportes",
        metricas.picking.toLocaleString("es-UY", {
            maximumFractionDigits: 2
        })
    );
    actualizarTexto(
        "total-usuarios-pickeos",
        metricas.usuarios.size.toLocaleString("es-UY")
    );
    actualizarTexto(
        "total-visitas-reportes",
        metricas.visitas.toLocaleString("es-UY")
    );
    actualizarTexto("total-productividad-reportes", "—");
}

function calcularMetricasOperativasReporte(filas, configuracion) {
    const esTraceWis = configuracion.tipo === TIPO_REPORTE_TRACE_WIS;
    const metricas = {
        unidades: 0,
        picking: 0,
        unidadesOperativas: 0,
        operaciones: 0,
        visitas: 0,
        usuarios: new Set(),
        importaciones: new Set()
    };

    filas.forEach((fila) => {
        let aportaActividad = true;

        if (esTraceWis) {
            const evaluacion = evaluarMovimientoTraceWisDisponible(fila);
            const cantidad = Number(
                evaluacion.unidadesFacturables ??
                Math.abs(Number(fila.movimiento ?? fila.cantidad ?? 0))
            );

            if (evaluacion.facturable && Number.isFinite(cantidad)) {
                metricas.unidades += cantidad;
            }

            const unidadesPicking = Number(
                evaluacion.unidadesPicking || 0
            );

            if (Number.isFinite(unidadesPicking)) {
                metricas.picking += unidadesPicking;
            }

            const unidadesOperativas = Number(
                evaluacion.unidadesOperativas || 0
            );

            if (Number.isFinite(unidadesOperativas)) {
                metricas.unidadesOperativas += unidadesOperativas;
            }

            if (evaluacion.cuentaOperacion) {
                metricas.operaciones += 1;
            }

            if (evaluacion.participaMapa && String(fila.ubicacion || "").trim()) {
                metricas.visitas += 1;
            }

            aportaActividad = Boolean(
                evaluacion.facturable ||
                evaluacion.unidadesPicking ||
                evaluacion.unidadesOperativas ||
                evaluacion.cuentaOperacion ||
                evaluacion.participaMapa
            );
        } else {
            const cantidad = Number(fila.cantidad || 0);

            if (Number.isFinite(cantidad)) {
                metricas.unidades += configuracion.resumenValorAbsoluto
                    ? Math.abs(cantidad)
                    : cantidad;
            }

            metricas.operaciones += 1;

            if (String(fila.ubicacion || "").trim()) {
                metricas.visitas += 1;
            }
        }

        if (!aportaActividad) {
            return;
        }

        if (fila.usuario) {
            metricas.usuarios.add(fila.usuario);
        }

        if (fila.importacionId) {
            metricas.importaciones.add(fila.importacionId);
        }
    });

    return metricas;
}

function obtenerPickeosFiltrados() {
    return obtenerFilasFiltradasReporte(filasPickeosCache);
}

function obtenerAlmacenamientoFiltrado() {
    return obtenerFilasFiltradasReporte(filasAlmacenamientoCache);
}

function obtenerTraceWisFiltrado() {
    return obtenerFilasFiltradasReporte(filasTraceWisCache);
}

function obtenerFilasReporteActivo() {
    if (tipoReporteActivo === TIPO_REPORTE_ALMACENAMIENTO) {
        return filasAlmacenamientoCache;
    }

    if (tipoReporteActivo === TIPO_REPORTE_TRACE_WIS) {
        return filasTraceWisCache;
    }

    return filasPickeosCache;
}

function obtenerFilasFiltradasReporteActivo() {
    if (tipoReporteActivo === TIPO_REPORTE_ALMACENAMIENTO) {
        return obtenerAlmacenamientoFiltrado();
    }

    if (tipoReporteActivo === TIPO_REPORTE_TRACE_WIS) {
        return obtenerTraceWisFiltrado();
    }

    return obtenerPickeosFiltrados();
}

function obtenerFilasFiltradasReporte(filas) {
    const usuario = obtenerValorReporte("filtro-usuario-pickeos") ||
        "Todos";
    const operativa = obtenerValorReporte("filtro-operativa-pickeos") ||
        TODAS_LAS_OPERATIVAS;
    const texto = normalizarTextoReporte(
        obtenerValorReporte("filtro-texto-pickeos")
    );
    const operacionTrace = tipoReporteActivo === TIPO_REPORTE_TRACE_WIS
        ? obtenerValorReporte("filtro-operacion-trace-wis") ||
            TODAS_OPERACIONES_TRACE_WIS
        : TODAS_OPERACIONES_TRACE_WIS;
    const pisoDecathlon = obtenerValorReporte("filtro-piso-mapa") ||
        "Todos";
    const tipoUbicacionDecathlon = obtenerValorReporte(
        "filtro-tipo-ubicacion-mapa"
    ) || "Todos";
    const filasDelPeriodo = filtrarFilasPorPeriodoReporte(
        filas,
        "fechaDia"
    );

    return filasDelPeriodo.filter((fila) => {
        if (
            operativa !== TODAS_LAS_OPERATIVAS &&
            fila.operativa !== operativa
        ) {
            return false;
        }

        if (usuario !== "Todos" && fila.usuario !== usuario) {
            return false;
        }

        if (
            operacionTrace !== TODAS_OPERACIONES_TRACE_WIS &&
            obtenerClaveOperacionTraceWis(fila) !== operacionTrace
        ) {
            return false;
        }

        if (
            operativa === "Decathlon" &&
            typeof normalizarCodigoUbicacionMapa === "function" &&
            typeof coincidePisoMapaDecathlon === "function" &&
            typeof coincideTipoMapaDecathlon === "function"
        ) {
            const codigoUbicacion = normalizarCodigoUbicacionMapa(
                fila.ubicacion,
                operativa
            );
            const filaMapa = {
                ...fila,
                codigoUbicacion,
                ubicacionNormalizada: typeof normalizarUbicacionDecathlon ===
                    "function"
                    ? normalizarUbicacionDecathlon(fila.ubicacion)
                    : fila.ubicacion
            };

            if (
                !coincidePisoMapaDecathlon(
                    codigoUbicacion,
                    pisoDecathlon
                ) ||
                !coincideTipoMapaDecathlon(
                    filaMapa,
                    tipoUbicacionDecathlon
                )
            ) {
                return false;
            }
        }

        if (texto) {
            const contenido = normalizarTextoReporte([
                fila.ubicacion,
                fila.producto,
                fila.descripcion,
                fila.aplicacion,
                fila.descripcionAplicacion,
                fila.usuario
            ].join(" "));

            if (!contenido.includes(texto)) {
                return false;
            }
        }

        return true;
    });
}

function mostrarReporteActivo() {
    const tabla = document.getElementById("tabla-pickeos-diarios");

    if (!tabla) {
        return;
    }

    const filtrados = obtenerFilasFiltradasReporteActivo();
    actualizarResumenPickeos(filtrados);

    if (
        obtenerConfiguracionReporteActivo().mostrarMapa !== false &&
        typeof mostrarMapaCalor === "function" &&
        document.getElementById("mapa-calor-contenedor")
    ) {
        mostrarMapaCalor();
    }

    const detalle = document.getElementById("resultado-filtro-pickeos");

    if (detalle) {
        if (!periodoReportesEsValido()) {
            detalle.textContent =
                "Rango inválido: la fecha desde supera la fecha hasta";
        } else {
            if (tipoReporteActivo === TIPO_REPORTE_TRACE_WIS) {
                detalle.textContent =
                    `${filtrados.length.toLocaleString("es-UY")} filas WIS · ` +
                    describirPeriodoReportes();
            } else {
                const cantidad =
                    `${filtrados.length.toLocaleString("es-UY")} registros`;
                detalle.textContent =
                    `${cantidad} · ${describirPeriodoReportes()}`;
            }
        }
    }

    renderizarDetalleMovimientosPickeos(filtrados);
}

function mostrarFilasPickeos() {
    if (tipoReporteActivo === TIPO_REPORTE_PICKEOS) {
        mostrarReporteActivo();
    }
}

function renderizarDetalleMovimientosPickeos(filtrados) {
    const tabla = document.getElementById("tabla-pickeos-diarios");
    const panel = document.getElementById("panel-detalle-pickeos");
    const alternar = document.getElementById("alternar-detalle-pickeos");
    const estado = document.getElementById("estado-paginacion-pickeos");
    const anterior = document.getElementById("pagina-anterior-pickeos");
    const siguiente = document.getElementById("pagina-siguiente-pickeos");
    const configuracion = obtenerConfiguracionReporteActivo();

    if (!tabla || !panel || !alternar) {
        return;
    }

    panel.hidden = !detallePickeosVisible;
    alternar.setAttribute("aria-expanded", String(detallePickeosVisible));
    alternar.textContent = detallePickeosVisible
        ? "Ocultar detalle"
        : `Ver detalle (${filtrados.length.toLocaleString("es-UY")})`;
    tabla.innerHTML = "";

    if (!detallePickeosVisible) {
        return;
    }

    const filasPorPagina = obtenerFilasPorPaginaPickeos();
    const totalPaginas = Math.max(
        1,
        Math.ceil(filtrados.length / filasPorPagina)
    );
    paginaPickeosActual = Math.min(paginaPickeosActual, totalPaginas);
    const inicio = (paginaPickeosActual - 1) * filasPorPagina;
    const visibles = filtrados.slice(inicio, inicio + filasPorPagina);

    if (estado) {
        const desde = filtrados.length ? inicio + 1 : 0;
        const hasta = Math.min(inicio + filasPorPagina, filtrados.length);
        estado.textContent = `Mostrando ${desde.toLocaleString("es-UY")}–` +
            `${hasta.toLocaleString("es-UY")} de ` +
            `${filtrados.length.toLocaleString("es-UY")} · ` +
            `Página ${paginaPickeosActual} de ${totalPaginas}`;
    }

    if (anterior) {
        anterior.disabled = paginaPickeosActual <= 1;
    }

    if (siguiente) {
        siguiente.disabled = paginaPickeosActual >= totalPaginas;
    }

    if (!visibles.length) {
        agregarFilaVacia(
            tabla,
            obtenerEncabezadosDetalleReporte(configuracion).length,
            `No hay datos de ${configuracion.nombre} ` +
                "para mostrar."
        );
        return;
    }

    visibles.forEach((fila) => {
        const elemento = document.createElement("tr");
        agregarCeldasDetalleReporte(elemento, fila, configuracion);
        tabla.appendChild(elemento);
    });
}

function agregarCeldasDetalleReporte(elemento, fila, configuracion) {
    if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
        const evaluacion = evaluarMovimientoTraceWisDisponible(fila);
        [
            fila.operativa,
            formatearFechaHoraPickeo(fila.fechaHora),
            fila.usuario,
            fila.aplicacion,
            fila.descripcionAplicacion || "—",
            fila.producto,
            fila.descripcion || "—",
            fila.ubicacion || "—",
            Number(fila.movimiento ?? fila.cantidad).toLocaleString(
                "es-UY",
                { maximumFractionDigits: 3 }
            ),
            evaluacion.signo || "—",
            evaluacion.actividad || "Sin clasificar",
            describirCategoriaVolumenTraceWis(evaluacion),
            Number(evaluacion.unidadesFacturables || 0).toLocaleString(
                "es-UY",
                { maximumFractionDigits: 3 }
            ),
            Number(evaluacion.unidadesPicking || 0).toLocaleString(
                "es-UY",
                { maximumFractionDigits: 3 }
            ),
            evaluacion.cuentaOperacion ? "Sí" : "No",
            evaluacion.participaMapa ? "Sí" : "No",
            evaluacion.visibleInicio ? "Sí" : "No"
        ].forEach((valor) => elemento.appendChild(crearCelda(valor)));
        elemento.appendChild(crearCeldaEstadoProductivoTraceWis(fila));
        elemento.appendChild(crearCelda(
            describirReglaAplicadaTraceWis(evaluacion)
        ));
        elemento.appendChild(crearCelda(fila.nombreArchivo));
        return;
    }

    [
        fila.operativa,
        fila.ubicacion || "—",
        fila.producto,
        fila.descripcion || "—",
        Number(fila.cantidad).toLocaleString("es-UY", {
            maximumFractionDigits: 2
        }),
        formatearFechaHoraPickeo(fila.fechaHora),
        fila.usuario,
        fila.nombreArchivo
    ].forEach((valor) => elemento.appendChild(crearCelda(valor)));
}

function crearCeldaEstadoProductivoTraceWis(fila) {
    const celda = document.createElement("td");
    const etiqueta = document.createElement("span");
    const estado = obtenerEstadoProductivoTraceWisDisponible(fila);
    etiqueta.className = `estado-productivo-wis estado-${estado}`;
    etiqueta.textContent = describirEstadoProductivoTraceWisDisponible(fila);
    celda.appendChild(etiqueta);
    return celda;
}

function describirReglaAplicadaTraceWis(evaluacion) {
    if (!evaluacion || !evaluacion.reglaId) {
        return "Sin regla configurada";
    }

    return `${evaluacion.reglaId} · v${evaluacion.version || 1}`;
}

function describirCategoriaVolumenTraceWis(evaluacion) {
    const etiquetas = {
        facturable: "Facturable",
        picking: "Picking",
        operativo: "Otro volumen operativo",
        ninguno: "No suma unidades"
    };
    const categoria = evaluacion && evaluacion.categoriaVolumen
        ? evaluacion.categoriaVolumen
        : evaluacion && evaluacion.facturable
            ? "facturable"
            : "ninguno";
    return etiquetas[categoria] || etiquetas.ninguno;
}

function obtenerFilasPorPaginaPickeos() {
    const selector = document.getElementById("filas-por-pagina-pickeos");
    const cantidad = Number(selector ? selector.value : 0);
    return [25, 50, 100].includes(cantidad)
        ? cantidad
        : FILAS_POR_PAGINA_PREDETERMINADAS;
}

function reiniciarPaginaDetallePickeos() {
    paginaPickeosActual = 1;
}

function mostrarHistorialImportaciones() {
    const tabla = document.getElementById("tabla-importaciones-reportes");

    if (!tabla) {
        return;
    }

    const usuarios = obtenerUsuarios();
    const volumenTracePorImportacion = new Map();

    if (filasTraceWisCargadas) {
        filasTraceWisCache.forEach((filaTrace) => {
            const evaluacion = evaluarMovimientoTraceWisDisponible(filaTrace);

            if (!evaluacion.facturable || !filaTrace.importacionId) {
                return;
            }

            volumenTracePorImportacion.set(
                filaTrace.importacionId,
                (volumenTracePorImportacion.get(filaTrace.importacionId) || 0) +
                    Number(evaluacion.unidadesFacturables || 0)
            );
        });
    }

    tabla.innerHTML = "";

    if (!importacionesReportesCache.length) {
        agregarFilaVacia(tabla, 9, "Todavía no se importaron archivos.");
        return;
    }

    importacionesReportesCache.forEach((importacion) => {
        const fila = document.createElement("tr");
        const usuario = usuarios.find((item) => {
            return item.id === importacion.importadoPor;
        });
        fila.appendChild(crearCelda(importacion.nombreArchivo));

        const tipo = document.createElement("td");
        const estado = document.createElement("span");
        const configuracion = CONFIGURACIONES_REPORTES[importacion.tipo];
        estado.className = "estado-importacion";
        estado.textContent = importacion.nombreTipo ||
            (configuracion ? configuracion.nombre : "Reporte operativo");
        tipo.appendChild(estado);
        fila.appendChild(tipo);

        fila.appendChild(crearCelda(importacion.operativa));

        fila.appendChild(crearCelda(
            formatearPeriodoImportacion(importacion)
        ));
        fila.appendChild(crearCelda(
            Number(importacion.cantidadFilas).toLocaleString("es-UY")
        ));
        fila.appendChild(crearCelda(
            Number(
                importacion.tipo === TIPO_REPORTE_TRACE_WIS &&
                filasTraceWisCargadas
                    ? volumenTracePorImportacion.get(importacion.id) || 0
                    : importacion.totalUnidades
            ).toLocaleString("es-UY", {
                maximumFractionDigits: 2
            })
        ));
        fila.appendChild(crearCelda(
            usuario ? usuario.nombreUsuario : "Usuario no disponible"
        ));
        fila.appendChild(crearCelda(
            formatearFechaHoraExcel(importacion.fechaImportacion)
        ));
        fila.appendChild(crearCeldaAccionesImportacion(importacion));
        tabla.appendChild(fila);
    });
}

function crearCeldaAccionesImportacion(importacion) {
    const celda = document.createElement("td");

    if (!esAdministrador()) {
        celda.textContent = "Solo lectura";
        return celda;
    }

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-eliminar";
    boton.textContent = "Eliminar carga";
    boton.dataset.eliminarImportacion = importacion.id;
    celda.appendChild(boton);
    return celda;
}

async function eliminarImportacionReporte(importacionId) {
    if (!esAdministrador()) {
        return;
    }

    const importacion = importacionesReportesCache.find((item) => {
        return item.id === importacionId;
    });

    if (!importacion) {
        return;
    }

    if (!confirm(
        `¿Querés eliminar ${importacion.nombreArchivo} y todos sus datos?`
    )) {
        return;
    }

    try {
        await eliminarImportacionDeBase(importacionId);

        if (importacion.tipo === TIPO_REPORTE_TRACE_WIS) {
            filasTraceWisCache = [];
            filasTraceWisCargadas = false;
        }

        await actualizarDatosReportes();
        await actualizarMapaCalorDesdeReportes();
        mostrarMensajeReportes(
            "La importación fue eliminada correctamente.",
            "exito"
        );
    } catch (error) {
        console.error(error);
        mostrarMensajeReportes(
            "No fue posible eliminar la importación.",
            "error"
        );
    }
}

async function eliminarImportacionDeBase(importacionId) {
    const base = await abrirBaseReportes();

    return new Promise((resolve, reject) => {
        const transaccion = base.transaction(
            [ALMACEN_IMPORTACIONES, ALMACEN_FILAS_REPORTES],
            "readwrite"
        );
        transaccion.objectStore(ALMACEN_IMPORTACIONES).delete(importacionId);
        const indice = transaccion.objectStore(ALMACEN_FILAS_REPORTES)
            .index("importacionId");
        const cursor = indice.openKeyCursor(IDBKeyRange.only(importacionId));

        cursor.onsuccess = () => {
            const resultado = cursor.result;

            if (resultado) {
                transaccion.objectStore(ALMACEN_FILAS_REPORTES)
                    .delete(resultado.primaryKey);
                resultado.continue();
            }
        };

        transaccion.oncomplete = () => {
            base.close();
            resolve();
        };
        transaccion.onerror = () => {
            base.close();
            reject(transaccion.error);
        };
    });
}

async function exportarReporteActivo() {
    const configuracion = obtenerConfiguracionReporteActivo();

    if (!periodoReportesEsValido()) {
        mostrarMensajeReportes(
            "La fecha desde no puede ser posterior a la fecha hasta.",
            "error"
        );
        return;
    }

    const filasFiltradas = obtenerFilasFiltradasReporteActivo();

    if (!filasFiltradas.length) {
        mostrarMensajeReportes(
            `No hay datos de ${configuracion.nombre} en el período ` +
                "seleccionado.",
            "error"
        );
        return;
    }

    if (typeof crearArchivoExcel !== "function") {
        mostrarMensajeReportes(
            "No se encontró el generador de archivos Excel.",
            "error"
        );
        return;
    }

    bloquearAccionesReportes(true);

    try {
        const filas = filasFiltradas.slice().sort((a, b) => {
            return a.fechaHora.localeCompare(b.fechaHora);
        }).map((fila) => crearFilaExportacionReporte(
            fila,
            configuracion
        ));
        const archivo = await crearArchivoExcel([{
            nombre: configuracion.nombre,
            filas: [
                obtenerEncabezadosDetalleReporte(configuracion),
                ...filas
            ]
        }]);
        const { desde, hasta } = obtenerPeriodoReportes();
        const operativa = obtenerValorReporte("filtro-operativa-pickeos");
        const segmentoOperativa = operativa &&
            operativa !== TODAS_LAS_OPERATIVAS
            ? `-${normalizarTextoReporte(operativa).replace(/ /g, "-")}`
            : "";
        const periodoArchivo = desde || hasta
            ? `${desde || "inicio"}-a-${hasta || "fin"}`
            : `consolidado-${fechaHoyLocal()}`;
        descargarArchivoExcel(
            archivo,
            `${configuracion.prefijoExportacion}${segmentoOperativa}-` +
                `${periodoArchivo}.xlsx`
        );
        mostrarMensajeReportes(
            `${filasFiltradas.length.toLocaleString("es-UY")} registros ` +
                `de ${configuracion.nombre} exportados.`,
            "exito"
        );
    } catch (error) {
        console.error(error);
        mostrarMensajeReportes(
            `No fue posible exportar ${configuracion.nombre}.`,
            "error"
        );
    } finally {
        bloquearAccionesReportes(false);
    }
}

function crearFilaExportacionReporte(fila, configuracion) {
    if (configuracion.tipo === TIPO_REPORTE_TRACE_WIS) {
        const evaluacion = evaluarMovimientoTraceWisDisponible(fila);
        return [
            fila.operativa,
            formatearFechaHoraPickeo(fila.fechaHora),
            fila.usuario,
            fila.aplicacion,
            fila.descripcionAplicacion,
            fila.producto,
            fila.descripcion,
            fila.ubicacion,
            Number(fila.movimiento ?? fila.cantidad),
            evaluacion.signo || "",
            evaluacion.actividad || "Sin clasificar",
            describirCategoriaVolumenTraceWis(evaluacion),
            Number(evaluacion.unidadesFacturables || 0),
            Number(evaluacion.unidadesPicking || 0),
            evaluacion.cuentaOperacion ? "Sí" : "No",
            evaluacion.participaMapa ? "Sí" : "No",
            evaluacion.visibleInicio ? "Sí" : "No",
            describirEstadoProductivoTraceWisDisponible(fila),
            describirReglaAplicadaTraceWis(evaluacion),
            fila.nombreArchivo
        ];
    }

    return [
        fila.operativa,
        fila.ubicacion,
        fila.producto,
        fila.descripcion,
        fila.cantidad,
        formatearFechaHoraPickeo(fila.fechaHora),
        fila.usuario,
        fila.nombreArchivo
    ];
}

function formatearPeriodoImportacion(importacion) {
    const desde = formatearFechaExcel(importacion.fechaDesde);
    const hasta = formatearFechaExcel(importacion.fechaHasta);
    return desde === hasta ? desde : `${desde} al ${hasta}`;
}

function formatearFechaHoraPickeo(valor) {
    if (!valor) {
        return "";
    }

    const [fecha, horario = "00:00:00"] = valor.split("T");
    const [ano, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${ano} ${horario.slice(0, 5)}`;
}

function obtenerValorReporte(id) {
    const control = document.getElementById(id);
    return control ? control.value.trim() : "";
}

function normalizarTextoReporte(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function bloquearAccionesReportes(bloquear) {
    document.querySelectorAll("[data-accion-reporte]").forEach((boton) => {
        const requiereAdmin = boton.hasAttribute(
            "data-requiere-admin-reportes"
        );
        boton.disabled = bloquear || (requiereAdmin && !esAdministrador());
    });

    document.querySelectorAll("[data-bloqueo-reportes]").forEach((control) => {
        control.disabled = bloquear || !esAdministrador();
    });

    const selectorTipo = document.getElementById("selector-tipo-reporte");

    if (selectorTipo) {
        selectorTipo.disabled = bloquear;
    }
}

function mostrarMensajeReportes(texto, tipo) {
    const mensaje = document.getElementById("mensaje-reportes");

    if (!mensaje) {
        return;
    }

    clearTimeout(temporizadorMensajeReportes);
    mensaje.textContent = texto;
    mensaje.className = `mensaje${tipo ? ` ${tipo}` : ""}`;

    if (tipo === "exito") {
        temporizadorMensajeReportes = setTimeout(() => {
            if (mensaje.isConnected) {
                mensaje.textContent = "";
                mensaje.className = "mensaje";
            }
        }, 5000);
    }
}
