const CONFIGURACIONES_MAPA_CALOR = {
    Forum: {
        nombre: "Forum",
        pasillos: Array.from({ length: 20 }, (_, indice) => {
            return String.fromCharCode(65 + indice);
        }),
        tramoIzquierdo: { desde: 1, hasta: 80 },
        tramoDerecho: { desde: 91, hasta: 156 },
        zonasEspeciales: [
            {
                codigo: "PISO_Z",
                nombre: "Piso Z",
                descripcion: "Ubicaciones que comienzan por B"
            }
        ]
    },
    DirecTV: null,
    Decathlon: null,
    Libre: null
};

let filasMapaCalorCache = [];
let importacionesMapaCalorCache = [];
let tipoReporteMapaCalorCache = null;
let cacheInactividadMapa = { clave: "", resultado: null };
let estadoInactividadMapaActual = {
    habilitado: false,
    codigos: new Set(),
    ultimasFechas: new Map(),
    fechaLimite: "",
    fechaReferencia: ""
};
let referenciaDecathlonCache = null;
let promesaReferenciaDecathlon = null;
let visitasPorUbicacionMapaActual = new Map();
const RUTA_REFERENCIA_DECATHLON =
    "assets/data/ubicaciones-decathlon.json";
const UBICACIONES_ESPECIALES_DECATHLON = [
    "AVERIAS",
    "PISOX",
    "PISOY",
    "PISOZ",
    "JAULADT10",
    "JAULADT20",
    "JAULADT30"
];
const ZONAS_PICKING_DT_DECATHLON = [
    {
        codigo: "JAULADT10",
        nombre: "Jaula DT10",
        descripcion: "Ubicación operativa de picking DT"
    },
    {
        codigo: "JAULADT20",
        nombre: "Jaula DT20",
        descripcion: "Ubicación operativa de picking DT"
    },
    {
        codigo: "JAULADT30",
        nombre: "Jaula DT30",
        descripcion: "Ubicación operativa de picking DT"
    }
];
const MESES_INACTIVIDAD_MAPA = 3;
const CORREDORES_CENTRALES_DECATHLON = {
    Y: { despuesDe: 80, ancho: 10, desplazarModulos: false },
    Z: { despuesDe: 40, ancho: 10, desplazarModulos: true }
};

async function inicializarMapaCalor() {
    const selectorOperativaDatos = document.getElementById(
        "filtro-operativa-pickeos"
    );
    const contenedor = document.getElementById("mapa-calor-contenedor");

    if (!selectorOperativaDatos || !contenedor) {
        return;
    }

    contenedor.addEventListener("pointerover", mostrarDetalleCeldaMapa);
    actualizarControlesMapaDecathlon(
        selectorOperativaDatos.value || OPERATIVA_REPORTE_PREDETERMINADA
    );

    try {
        await cargarDatosMapaCalor();
        mostrarMapaCalor();
    } catch (error) {
        console.error(error);
        mostrarMensajeMapaCalor(
            "No fue posible leer los archivos guardados en Reportes.",
            "error"
        );
    }
}

async function cargarDatosMapaCalor() {
    const tipo = obtenerTipoReporteMapaCalor();
    const filasYaCargadas = tipo === TIPO_REPORTE_TRACE_WIS &&
        typeof filasTraceWisCache !== "undefined" &&
        Array.isArray(filasTraceWisCache)
        ? filasTraceWisCache
        : null;
    const [importaciones, filas] = await Promise.all([
        obtenerDatosAlmacenReportes(
            ALMACEN_IMPORTACIONES,
            "tipo",
            tipo
        ),
        filasYaCargadas || obtenerDatosAlmacenReportes(
            ALMACEN_FILAS_REPORTES,
            "tipo",
            tipo
        )
    ]);

    tipoReporteMapaCalorCache = tipo;
    importacionesMapaCalorCache = importaciones.map((importacion) => ({
        ...importacion,
        operativa: normalizarOperativaReporte(importacion.operativa)
    }));
    const operativasPorImportacion = new Map(
        importacionesMapaCalorCache.map((importacion) => [
            importacion.id,
            importacion.operativa
        ])
    );

    filasMapaCalorCache = filas.map((fila) => {
        const operativa = normalizarOperativaReporte(
            fila.operativa || operativasPorImportacion.get(fila.importacionId)
        );
        const filaNormalizada = {
            ...fila,
            usuario: fila.usuario || fila.colector || "",
            operativa
        };

        return {
            ...filaNormalizada,
            estadoProductivo: tipo === TIPO_REPORTE_TRACE_WIS &&
                typeof obtenerEstadoProductivoTraceWis === "function"
                ? obtenerEstadoProductivoTraceWis(filaNormalizada)
                : fila.estadoProductivo,
            ubicacionNormalizada: normalizarUbicacionDecathlon(
                fila.ubicacion
            ),
            codigoUbicacion: normalizarCodigoUbicacionMapa(
                fila.ubicacion,
                operativa
            )
        };
    });
    cacheInactividadMapa = { clave: "", resultado: null };
}

function obtenerTipoReporteMapaCalor() {
    if (
        typeof tipoReporteActivo !== "undefined" &&
        typeof CONFIGURACIONES_REPORTES !== "undefined" &&
        CONFIGURACIONES_REPORTES[tipoReporteActivo]
    ) {
        return tipoReporteActivo;
    }

    return TIPO_REPORTE_PICKEOS;
}

function obtenerNombreActividadMapa() {
    const tipo = tipoReporteMapaCalorCache || obtenerTipoReporteMapaCalor();

    if (
        typeof CONFIGURACIONES_REPORTES !== "undefined" &&
        CONFIGURACIONES_REPORTES[tipo]
    ) {
        return CONFIGURACIONES_REPORTES[tipo].nombre;
    }

    return tipo === TIPO_REPORTE_ALMACENAMIENTO
        ? NOMBRE_REPORTE_ALMACENAMIENTO
        : NOMBRE_REPORTE_PICKEOS;
}

function normalizarCodigoUbicacionMapa(
    valor,
    operativa = OPERATIVA_REPORTE_PREDETERMINADA
) {
    if (operativa === "Decathlon") {
        const ubicacion = normalizarUbicacionDecathlon(valor);

        if (UBICACIONES_ESPECIALES_DECATHLON.includes(ubicacion)) {
            return ubicacion;
        }

        const coincidencia = ubicacion.match(
            /^([XYZ])(\d{2})(\d{3})(\d{2})/
        );

        return coincidencia
            ? `${coincidencia[1]}.${coincidencia[2]}.${coincidencia[3]}`
            : "";
    }

    const texto = String(valor ?? "")
        .trim()
        .toUpperCase()
        .replace(/[\s_\-/]+/g, ".")
        .replace(/\.{2,}/g, ".");

    if (
        operativa === OPERATIVA_REPORTE_PREDETERMINADA &&
        texto.startsWith("B")
    ) {
        return "PISO_Z";
    }

    const frenteModulo = texto.slice(0, 7);
    const coincidencia = frenteModulo.match(/^A\.([A-Z])\.(\d{3})$/);

    if (!coincidencia) {
        return "";
    }

    const numero = Number(coincidencia[2]);

    if (!Number.isInteger(numero) || numero < 1 || numero > 999) {
        return "";
    }

    return `A.${coincidencia[1]}.${String(numero).padStart(3, "0")}`;
}

function normalizarUbicacionDecathlon(valor) {
    return String(valor ?? "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
}

async function asegurarReferenciaMapaDecathlon() {
    if (referenciaDecathlonCache) {
        return referenciaDecathlonCache;
    }

    if (promesaReferenciaDecathlon) {
        return promesaReferenciaDecathlon;
    }

    promesaReferenciaDecathlon = fetch(RUTA_REFERENCIA_DECATHLON)
        .then((respuesta) => {
            if (!respuesta.ok) {
                throw new Error(
                    `No se pudo cargar ${RUTA_REFERENCIA_DECATHLON}.`
                );
            }

            return respuesta.json();
        })
        .then((referencia) => prepararReferenciaMapaDecathlon(referencia))
        .finally(() => {
            promesaReferenciaDecathlon = null;
        });

    return promesaReferenciaDecathlon;
}

function prepararReferenciaMapaDecathlon(referencia) {
    if (
        !referencia ||
        !Array.isArray(referencia.tipos) ||
        !Array.isArray(referencia.frentes) ||
        !referencia.ubicaciones
    ) {
        throw new Error("La referencia de ubicaciones Decathlon no es válida.");
    }

    const ubicaciones = new Map(Object.entries(referencia.ubicaciones));
    const frentesDetalle = new Map();
    const tiposPorNivel = new Map();

    referencia.frentes.forEach(([codigo, tipos]) => {
        frentesDetalle.set(codigo, {
            codigo,
            piso: codigo.split(".")[0],
            calle: codigo.split(".")[1],
            modulo: codigo.split(".")[2],
            tipos: new Set(tipos),
            alturas: new Set(),
            ubicaciones: 0
        });
    });

    ubicaciones.forEach((tipo, ubicacion) => {
        if (UBICACIONES_ESPECIALES_DECATHLON.includes(ubicacion)) {
            return;
        }

        const coincidencia = ubicacion.match(
            /^([XYZ])(\d{2})(\d{3})(\d{2})/
        );

        if (!coincidencia) {
            return;
        }

        const codigo = `${coincidencia[1]}.${coincidencia[2]}.` +
            coincidencia[3];
        const nivel = ubicacion.slice(0, 8);
        const detalle = frentesDetalle.get(codigo) || {
            codigo,
            piso: coincidencia[1],
            calle: coincidencia[2],
            modulo: coincidencia[3],
            tipos: new Set(),
            alturas: new Set(),
            ubicaciones: 0
        };

        if (Number.isInteger(tipo)) {
            detalle.tipos.add(tipo);

            if (!tiposPorNivel.has(nivel)) {
                tiposPorNivel.set(nivel, new Set());
            }
            tiposPorNivel.get(nivel).add(tipo);
        }

        detalle.alturas.add(coincidencia[4]);
        detalle.ubicaciones += 1;
        frentesDetalle.set(codigo, detalle);
    });

    const zonasEspecialesReferencia = referencia.zonasEspeciales.map((zona) => ({
        codigo: zona.codigo,
        nombre: zona.codigo,
        piso: zona.piso || "",
        tipos: Number.isInteger(zona.tipo) ? [zona.tipo] : [],
        descripcion: zona.codigo === "AVERIAS"
            ? "Zona especial de averías"
            : `Zona especial del piso ${zona.piso || ""}`.trim()
    }));
    const codigosZonasReferencia = new Set(
        zonasEspecialesReferencia.map((zona) => zona.codigo)
    );
    const zonasEspeciales = [
        ...zonasEspecialesReferencia,
        ...ZONAS_PICKING_DT_DECATHLON
            .filter((zona) => !codigosZonasReferencia.has(zona.codigo))
            .map((zona) => ({
                ...zona,
                piso: "",
                tipos: []
            }))
    ];

    referenciaDecathlonCache = {
        ...referencia,
        ubicacionesMapa: ubicaciones,
        frentesDetalle,
        tiposPorNivel
    };
    CONFIGURACIONES_MAPA_CALOR.Decathlon = {
        nombre: "Decathlon",
        tipoMapa: "decathlon",
        referencia: referenciaDecathlonCache,
        zonasEspeciales,
        codigos: [
            ...frentesDetalle.keys(),
            ...zonasEspeciales.map((zona) => zona.codigo)
        ]
    };
    cargarTiposUbicacionMapaDecathlon();
    return referenciaDecathlonCache;
}

function cargarTiposUbicacionMapaDecathlon() {
    const selector = document.getElementById(
        "filtro-tipo-ubicacion-mapa"
    );

    if (!selector || !referenciaDecathlonCache) {
        return;
    }

    const seleccionado = selector.value || "Todos";
    selector.innerHTML = "";
    const todos = document.createElement("option");
    todos.value = "Todos";
    todos.textContent = "Todos los tipos";
    selector.appendChild(todos);

    referenciaDecathlonCache.tipos.forEach((tipo, indice) => {
        const opcion = document.createElement("option");
        opcion.value = String(indice);
        opcion.textContent = tipo.replace(/^MZ Decathlon\s*/i, "");
        selector.appendChild(opcion);
    });

    selector.value = [...selector.options].some((opcion) => {
        return opcion.value === seleccionado;
    }) ? seleccionado : "Todos";
}

function actualizarControlesMapaDecathlon(operativa) {
    const controles = document.getElementById(
        "controles-decathlon-mapa"
    );

    if (controles) {
        controles.hidden = operativa !== "Decathlon";
    }

    if (operativa === "Decathlon") {
        cargarTiposUbicacionMapaDecathlon();
    }
}

function mostrarCargaMapaDecathlon() {
    const titulo = document.getElementById("titulo-plano-mapa");
    const estado = document.getElementById("estado-fuente-mapa");
    const contenedor = document.getElementById("mapa-calor-contenedor");
    const encabezadoForum = document.getElementById(
        "encabezado-forum-mapa"
    );

    if (titulo) {
        titulo.textContent = "Cargando mapa de Decathlon…";
    }

    if (estado) {
        estado.textContent = "Preparando 11.545 ubicaciones y sus tipos.";
    }

    if (contenedor) {
        contenedor.innerHTML = "";
    }

    if (encabezadoForum) {
        encabezadoForum.hidden = true;
    }

    mostrarMensajeMapaCalor(
        "Cargando la estructura de pisos, calles y módulos…",
        ""
    );
}

function mostrarErrorReferenciaMapaDecathlon() {
    CONFIGURACIONES_MAPA_CALOR.Decathlon = null;
    mostrarMensajeMapaCalor(
        "No fue posible cargar la referencia de ubicaciones Decathlon.",
        "error"
    );
}

function obtenerTiposUbicacionDecathlon(ubicacion, codigoFrente = "") {
    if (!referenciaDecathlonCache) {
        return [];
    }

    const normalizada = normalizarUbicacionDecathlon(ubicacion);
    const tipoExacto = referenciaDecathlonCache.ubicacionesMapa.get(
        normalizada
    );

    if (Number.isInteger(tipoExacto)) {
        return [tipoExacto];
    }

    const porNivel = referenciaDecathlonCache.tiposPorNivel.get(
        normalizada.slice(0, 8)
    );

    if (porNivel) {
        return [...porNivel];
    }

    const detalle = referenciaDecathlonCache.frentesDetalle.get(
        codigoFrente
    );
    return detalle ? [...detalle.tipos] : [];
}

function obtenerFilasMapaFiltradas() {
    const tipoReporte = obtenerTipoReporteMapaCalor();
    const esTraceWis = tipoReporte === TIPO_REPORTE_TRACE_WIS;
    const operativa = obtenerValorMapa("filtro-operativa-pickeos");
    const usuario = obtenerValorMapa("filtro-usuario-pickeos") || "Todos";
    const desde = obtenerValorMapa("filtro-desde-reportes");
    const hasta = obtenerValorMapa("filtro-hasta-reportes");
    const pisoDecathlon = obtenerValorMapa("filtro-piso-mapa") || "Todos";
    const tipoDecathlon = obtenerValorMapa(
        "filtro-tipo-ubicacion-mapa"
    ) || "Todos";
    const operacionTrace = esTraceWis
        ? obtenerValorMapa("filtro-operacion-trace-wis") ||
            TODAS_OPERACIONES_TRACE_WIS
        : TODAS_OPERACIONES_TRACE_WIS;
    const texto = normalizarTextoReporte(
        obtenerValorMapa("filtro-texto-pickeos")
    );

    if (desde && hasta && desde > hasta) {
        return [];
    }

    return filasMapaCalorCache.filter((fila) => {
        const esProductivo = !esTraceWis || (
            typeof esMovimientoUbicacionMapaTraceWis === "function" &&
            esMovimientoUbicacionMapaTraceWis(fila)
        );
        const coincideOperacion = !esTraceWis ||
            operacionTrace === TODAS_OPERACIONES_TRACE_WIS ||
            obtenerClaveOperacionTraceWis(fila) === operacionTrace;
        const coincideTexto = !texto || normalizarTextoReporte([
            fila.ubicacion,
            fila.producto,
            fila.descripcion,
            fila.aplicacion,
            fila.descripcionAplicacion,
            fila.usuario
        ].join(" ")).includes(texto);

        const coincideDecathlon = operativa !== "Decathlon" || (
            coincidePisoMapaDecathlon(
                fila.codigoUbicacion,
                pisoDecathlon
            ) &&
            coincideTipoMapaDecathlon(
                fila,
                tipoDecathlon
            )
        );

        return esProductivo &&
            coincideOperacion &&
            fila.operativa === operativa &&
            Boolean(fila.codigoUbicacion) &&
            coincideDecathlon &&
            (usuario === "Todos" || fila.usuario === usuario) &&
            (!desde || fila.fechaDia >= desde) &&
            (!hasta || fila.fechaDia <= hasta) &&
            coincideTexto;
    });
}

function obtenerFilasMetricaMapaFiltradas() {
    const tipoReporte = obtenerTipoReporteMapaCalor();
    const esTraceWis = tipoReporte === TIPO_REPORTE_TRACE_WIS;
    const operativa = obtenerValorMapa("filtro-operativa-pickeos");
    const usuario = obtenerValorMapa("filtro-usuario-pickeos") || "Todos";
    const desde = obtenerValorMapa("filtro-desde-reportes");
    const hasta = obtenerValorMapa("filtro-hasta-reportes");
    const operacionTrace = esTraceWis
        ? obtenerValorMapa("filtro-operacion-trace-wis") ||
            TODAS_OPERACIONES_TRACE_WIS
        : TODAS_OPERACIONES_TRACE_WIS;
    const texto = normalizarTextoReporte(
        obtenerValorMapa("filtro-texto-pickeos")
    );

    if (desde && hasta && desde > hasta) {
        return [];
    }

    return filasMapaCalorCache.filter((fila) => {
        const aportaAlMapa = !esTraceWis || (
            typeof esMovimientoUbicacionMapaTraceWis === "function" &&
            esMovimientoUbicacionMapaTraceWis(fila)
        );
        const coincideOperacion = !esTraceWis ||
            operacionTrace === TODAS_OPERACIONES_TRACE_WIS ||
            obtenerClaveOperacionTraceWis(fila) === operacionTrace;
        const coincideTexto = !texto || normalizarTextoReporte([
            fila.ubicacion,
            fila.producto,
            fila.descripcion,
            fila.aplicacion,
            fila.descripcionAplicacion,
            fila.usuario
        ].join(" ")).includes(texto);

        return aportaAlMapa &&
            coincideOperacion &&
            fila.operativa === operativa &&
            (usuario === "Todos" || fila.usuario === usuario) &&
            (!desde || fila.fechaDia >= desde) &&
            (!hasta || fila.fechaDia <= hasta) &&
            coincideTexto;
    });
}

function coincidePisoMapaDecathlon(codigo, piso) {
    if (piso === "Todos" || codigo === "AVERIAS") {
        return true;
    }

    if (codigo.startsWith("PISO")) {
        return codigo === `PISO${piso}`;
    }

    return codigo.startsWith(`${piso}.`);
}

function coincideTipoMapaDecathlon(fila, tipo) {
    if (tipo === "Todos") {
        return true;
    }

    const indiceTipo = Number(tipo);
    return obtenerTiposUbicacionDecathlon(
        fila.ubicacionNormalizada || fila.ubicacion,
        fila.codigoUbicacion
    ).includes(indiceTipo);
}

function calcularInactividadMapa(configuracion, operativa) {
    const fechaReferencia = obtenerValorMapa("filtro-hasta-reportes") ||
        obtenerFechaActualMapa();
    const fechaLimite = restarMesesFechaMapa(
        fechaReferencia,
        MESES_INACTIVIDAD_MAPA
    );
    const tipoReporte = obtenerTipoReporteMapaCalor();
    const esTraceWis = tipoReporte === TIPO_REPORTE_TRACE_WIS;
    const operacionTrace = esTraceWis
        ? obtenerValorMapa("filtro-operacion-trace-wis") ||
            TODAS_OPERACIONES_TRACE_WIS
        : TODAS_OPERACIONES_TRACE_WIS;
    const pisoDecathlon = obtenerValorMapa("filtro-piso-mapa") || "Todos";
    const tipoDecathlon = obtenerValorMapa(
        "filtro-tipo-ubicacion-mapa"
    ) || "Todos";
    const claveCache = [
        tipoReporte,
        operativa,
        operacionTrace,
        pisoDecathlon,
        tipoDecathlon,
        fechaReferencia,
        filasMapaCalorCache.length
    ].join("|");

    if (!configuracion) {
        return {
            habilitado: false,
            motivo: "sin-plano",
            codigos: new Set(),
            ultimasFechas: new Map(),
            fechaLimite,
            fechaReferencia,
            fechaMasAntigua: ""
        };
    }

    if (
        cacheInactividadMapa.clave === claveCache &&
        cacheInactividadMapa.resultado
    ) {
        return cacheInactividadMapa.resultado;
    }

    const ultimasFechas = new Map();
    let fechaMasAntigua = "";

    filasMapaCalorCache.forEach((fila) => {
        if (
            fila.operativa !== operativa ||
            !fila.codigoUbicacion ||
            !fila.fechaDia ||
            fila.fechaDia > fechaReferencia
        ) {
            return;
        }

        if (
            esTraceWis && (
                !esMovimientoUbicacionMapaTraceWis(fila) ||
                (
                    operacionTrace !== TODAS_OPERACIONES_TRACE_WIS &&
                    obtenerClaveOperacionTraceWis(fila) !== operacionTrace
                )
            )
        ) {
            return;
        }

        if (
            operativa === "Decathlon" && (
                !coincidePisoMapaDecathlon(
                    fila.codigoUbicacion,
                    pisoDecathlon
                ) ||
                !coincideTipoMapaDecathlon(fila, tipoDecathlon)
            )
        ) {
            return;
        }

        if (!fechaMasAntigua || fila.fechaDia < fechaMasAntigua) {
            fechaMasAntigua = fila.fechaDia;
        }

        const ultima = ultimasFechas.get(fila.codigoUbicacion);

        if (!ultima || fila.fechaDia > ultima) {
            ultimasFechas.set(fila.codigoUbicacion, fila.fechaDia);
        }
    });

    const historialSuficiente = Boolean(
        configuracion &&
        fechaMasAntigua &&
        fechaMasAntigua <= fechaLimite
    );
    const codigos = new Set();

    if (historialSuficiente) {
        obtenerCodigosVisiblesMapa(configuracion)
            .filter((codigo) => {
                return esUbicacionCandidataInactividadMapa(
                    codigo,
                    configuracion
                );
            })
            .forEach((codigo) => {
                const ultima = ultimasFechas.get(codigo);

                if (!ultima || ultima <= fechaLimite) {
                    codigos.add(codigo);
                }
            });
    }

    const resultado = {
        habilitado: historialSuficiente,
        codigos,
        ultimasFechas,
        fechaLimite,
        fechaReferencia,
        fechaMasAntigua
    };
    cacheInactividadMapa = { clave: claveCache, resultado };
    return resultado;
}

function esUbicacionCandidataInactividadMapa(codigo, configuracion) {
    if (esZonaPisoMapa(codigo, configuracion)) {
        return false;
    }

    return !(configuracion?.zonasEspeciales || []).some((zona) => {
        return zona.codigo === codigo;
    });
}

function obtenerFechaActualMapa() {
    const hoy = new Date();
    return [
        hoy.getFullYear(),
        String(hoy.getMonth() + 1).padStart(2, "0"),
        String(hoy.getDate()).padStart(2, "0")
    ].join("-");
}

function restarMesesFechaMapa(valor, meses) {
    const [ano, mes, dia] = String(valor).split("-").map(Number);
    const primerDiaDestino = new Date(ano, mes - 1 - meses, 1);
    const ultimoDiaDestino = new Date(
        primerDiaDestino.getFullYear(),
        primerDiaDestino.getMonth() + 1,
        0
    ).getDate();
    const fecha = new Date(
        primerDiaDestino.getFullYear(),
        primerDiaDestino.getMonth(),
        Math.min(dia, ultimoDiaDestino)
    );
    return [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, "0"),
        String(fecha.getDate()).padStart(2, "0")
    ].join("-");
}

function mostrarMapaCalor() {
    const operativa = obtenerValorMapa("filtro-operativa-pickeos") ||
        OPERATIVA_REPORTE_PREDETERMINADA;
    actualizarControlesMapaDecathlon(operativa);

    if (operativa === "Decathlon" && !referenciaDecathlonCache) {
        mostrarCargaMapaDecathlon();
        asegurarReferenciaMapaDecathlon()
            .then(() => mostrarMapaCalor())
            .catch((error) => {
                console.error(error);
                mostrarErrorReferenciaMapaDecathlon();
            });
        return;
    }

    const configuracion = CONFIGURACIONES_MAPA_CALOR[operativa];
    const filas = obtenerFilasMapaFiltradas();
    const filasMetrica = obtenerFilasMetricaMapaFiltradas();
    const conteos = sumarMetricaPorUbicacion(filas);
    visitasPorUbicacionMapaActual = contarVisitasPorUbicacion(filas);
    const totalMetrica = obtenerTipoReporteMapaCalor() ===
        TIPO_REPORTE_TRACE_WIS
        ? sumarUnidadesMapa(filasMetrica)
        : filasMetrica.length;
    estadoInactividadMapaActual = periodoMapaCalorEsValido()
        ? calcularInactividadMapa(configuracion, operativa)
        : {
            habilitado: false,
            codigos: new Set(),
            ultimasFechas: new Map(),
            fechaLimite: "",
            fechaReferencia: ""
        };
    const titulo = document.getElementById("titulo-plano-mapa");
    const detalle = document.getElementById("detalle-ubicacion-mapa");
    const actividad = obtenerNombreActividadMapa();
    const contextoOperacion = obtenerDescripcionOperacionMapa();
    const contextoDecathlon = operativa === "Decathlon"
        ? ` · ${obtenerDescripcionFiltrosMapaDecathlon()}`
        : "";
    const esTraceWis = obtenerTipoReporteMapaCalor() ===
        TIPO_REPORTE_TRACE_WIS;
    const tituloMetricaTrace = obtenerTituloMetricaMapaTraceWis(
        filasMetrica
    );

    if (titulo) {
        titulo.textContent = `Mapa de ${actividad.toLowerCase()} · ` +
            `${operativa}${contextoDecathlon}${contextoOperacion}`;
    }

    if (detalle) {
        detalle.textContent = configuracion
            ? `Pasá el cursor para consultar ${esTraceWis
                ? "las unidades"
                : "los movimientos"} de ${actividad.toLowerCase()}.`
            : "Los datos están clasificados; falta incorporar el plano físico.";
    }

    actualizarTexto(
        "titulo-total-visitas-mapa",
        esTraceWis ? tituloMetricaTrace : "Movimientos"
    );
    actualizarTexto(
        "detalle-total-visitas-mapa",
        esTraceWis
            ? obtenerDetalleTotalUnidadesMapa()
            : "Registros con ubicación"
    );
    actualizarTexto(
        "titulo-ubicaciones-visitadas-mapa",
        "Visitas registradas"
    );
    actualizarTexto(
        "detalle-ubicaciones-visitadas-mapa",
        esTraceWis
            ? "Cada movimiento en una ubicación cuenta como una visita"
            : "Cada registro con ubicación cuenta como una visita"
    );
    actualizarTexto(
        "titulo-ubicacion-maxima-mapa",
        esTraceWis ? "Mayor volumen" : "Mayor frecuencia"
    );

    actualizarResumenMapaCalor(
        filas,
        conteos,
        configuracion,
        totalMetrica,
        visitasPorUbicacionMapaActual
    );
    actualizarEstadoFuenteMapa(filas, conteos, configuracion, operativa);
    actualizarIndicadorInactividadMapa(estadoInactividadMapaActual);

    if (!periodoMapaCalorEsValido()) {
        mostrarMensajeMapaCalor(
            "La fecha desde no puede ser posterior a la fecha hasta.",
            "error"
        );
        renderizarPlanoMapaCalor(configuracion, new Map(), operativa);
        return;
    }

    mostrarMensajeMapaCalor("", "");
    renderizarPlanoMapaCalor(configuracion, conteos, operativa);
}

function actualizarIndicadorInactividadMapa(estadoInactividad) {
    const indicador = document.getElementById("estado-inactividad-mapa");

    if (!indicador) {
        return;
    }

    if (!estadoInactividad.fechaLimite) {
        indicador.textContent = "Inactividad de 3 meses";
        indicador.title = "Seleccioná un período válido para evaluar.";
        return;
    }

    if (estadoInactividad.motivo === "sin-plano") {
        indicador.textContent = "Inactividad · plano pendiente";
        indicador.title =
            "La operativa todavía no tiene un plano físico configurado.";
        return;
    }

    if (!estadoInactividad.habilitado) {
        indicador.textContent = "Inactividad · historial insuficiente";
        indicador.title =
            `Se necesitan movimientos desde el ` +
            `${formatearFechaMapa(estadoInactividad.fechaLimite)} o antes.`;
        return;
    }

    indicador.textContent =
        `${estadoInactividad.codigos.size.toLocaleString("es-UY")} ` +
        "ubicaciones sin movimiento en 3 meses";
    indicador.title =
        `Sin movimientos posteriores al ` +
        `${formatearFechaMapa(estadoInactividad.fechaLimite)}. ` +
        "Candidatas a reubicación.";
}

function obtenerTituloMetricaMapaTraceWis(filas) {
    const categorias = new Set(
        filas.map((fila) => {
            return typeof obtenerCategoriaVolumenTraceWis === "function"
                ? obtenerCategoriaVolumenTraceWis(fila)
                : "ninguno";
        }).filter((categoria) => categoria && categoria !== "ninguno")
    );

    if (categorias.size !== 1) {
        return "Unidades representadas";
    }

    const categoria = [...categorias][0];
    const titulos = {
        facturable: "Volumen facturable",
        picking: "Unidades de picking",
        operativo: "Unidades operativas"
    };
    return titulos[categoria] || "Unidades representadas";
}

function obtenerDescripcionOperacionMapa() {
    if (obtenerTipoReporteMapaCalor() !== TIPO_REPORTE_TRACE_WIS) {
        return "";
    }

    const operacion = obtenerValorMapa(
        "filtro-operacion-trace-wis"
    ) || TODAS_OPERACIONES_TRACE_WIS;
    return operacion === TODAS_OPERACIONES_TRACE_WIS
        ? " · Todas las operaciones"
        : ` · ${obtenerEtiquetaClaveOperacionTraceWis(operacion)}`;
}

function obtenerDetalleTotalUnidadesMapa() {
    const operacion = obtenerValorMapa(
        "filtro-operacion-trace-wis"
    ) || TODAS_OPERACIONES_TRACE_WIS;

    if (operacion === TODAS_OPERACIONES_TRACE_WIS) {
        return "Valor absoluto de movimientos habilitados para el mapa";
    }

    return `${obtenerEtiquetaClaveOperacionTraceWis(operacion)} · ` +
        "unidades de actividad en valor absoluto";
}

function obtenerDescripcionFiltrosMapaDecathlon() {
    const piso = obtenerValorMapa("filtro-piso-mapa") || "Todos";
    const tipo = obtenerValorMapa("filtro-tipo-ubicacion-mapa") || "Todos";
    const partes = [piso === "Todos" ? "Todos los pisos" : `Piso ${piso}`];

    if (
        tipo !== "Todos" &&
        referenciaDecathlonCache?.tipos[Number(tipo)]
    ) {
        partes.push(
            referenciaDecathlonCache.tipos[Number(tipo)]
                .replace(/^MZ Decathlon\s*/i, "")
        );
    }

    return partes.join(" · ");
}

function sumarMetricaPorUbicacion(filas) {
    const conteos = new Map();

    filas.forEach((fila) => {
        const valor = obtenerValorFilaMapa(fila);

        if (!valor) {
            return;
        }

        conteos.set(
            fila.codigoUbicacion,
            (conteos.get(fila.codigoUbicacion) || 0) + valor
        );
    });

    return conteos;
}

function contarVisitasPorUbicacion(filas) {
    const visitas = new Map();

    filas.forEach((fila) => {
        visitas.set(
            fila.codigoUbicacion,
            (visitas.get(fila.codigoUbicacion) || 0) + 1
        );
    });

    return visitas;
}

function obtenerValorFilaMapa(fila) {
    if (obtenerTipoReporteMapaCalor() !== TIPO_REPORTE_TRACE_WIS) {
        return 1;
    }

    const movimiento = Number(fila.movimiento ?? fila.cantidad ?? 0);
    return Number.isFinite(movimiento) ? Math.abs(movimiento) : 0;
}

function sumarUnidadesMapa(filas) {
    return filas.reduce((total, fila) => {
        const movimiento = Number(fila.movimiento ?? fila.cantidad ?? 0);
        return total + (Number.isFinite(movimiento)
            ? Math.abs(movimiento)
            : 0);
    }, 0);
}

function obtenerEtiquetaMetricaMapa(enUbicacion = false) {
    if (obtenerTipoReporteMapaCalor() === TIPO_REPORTE_TRACE_WIS) {
        return enUbicacion ? "unidades en ubicación" : "unidades";
    }

    return "movimientos";
}

function formatearVisitasMapa(cantidad) {
    return `${cantidad.toLocaleString("es-UY")} ` +
        (cantidad === 1 ? "visita" : "visitas");
}

function describirValorCeldaMapa(valor, visitas) {
    const metrica = `${valor.toLocaleString("es-UY")} ` +
        obtenerEtiquetaMetricaMapa();

    if (obtenerTipoReporteMapaCalor() !== TIPO_REPORTE_TRACE_WIS) {
        return metrica;
    }

    return `${metrica} · ${formatearVisitasMapa(visitas)}`;
}

function actualizarResumenMapaCalor(
    filas,
    conteos,
    configuracion,
    totalMetrica = filas.length,
    visitasPorUbicacion = contarVisitasPorUbicacion(filas)
) {
    const maximo = [...conteos.entries()]
        .filter(([codigo]) => {
            return !esZonaPisoMapa(codigo, configuracion);
        })
        .sort((a, b) => b[1] - a[1])[0];
    const codigosPlano = configuracion
        ? obtenerCodigosVisiblesMapa(configuracion)
        : [];
    const visitadasEnPlano = configuracion
        ? codigosPlano.filter((codigo) => conteos.has(codigo)).length
        : 0;
    const cobertura = configuracion && codigosPlano.length
        ? (visitadasEnPlano / codigosPlano.length) * 100
        : null;
    const totalVisitas = [...visitasPorUbicacion.values()]
        .reduce((total, cantidad) => total + cantidad, 0);

    actualizarTexto(
        "total-visitas-mapa",
        totalMetrica.toLocaleString("es-UY")
    );
    actualizarTexto(
        "ubicaciones-visitadas-mapa",
        totalVisitas.toLocaleString("es-UY")
    );
    actualizarTexto(
        "ubicacion-maxima-mapa",
        maximo
            ? obtenerEtiquetaCodigoMapa(maximo[0], configuracion)
            : "—"
    );
    actualizarTexto(
        "visitas-maxima-mapa",
        maximo
            ? `${maximo[1].toLocaleString("es-UY")} ` +
                obtenerEtiquetaMetricaMapa(true)
            : "Sin actividad"
    );
    actualizarTexto(
        "cobertura-mapa",
        cobertura === null
            ? "Pendiente"
            : `${cobertura.toLocaleString("es-UY", {
                maximumFractionDigits: 1
            })}%`
    );
}

function esZonaPisoMapa(codigo, configuracion) {
    const codigoNormalizado = normalizarTextoReporte(codigo);
    const etiquetaNormalizada = normalizarTextoReporte(
        obtenerEtiquetaCodigoMapa(codigo, configuracion)
    );
    return codigoNormalizado.startsWith("piso") ||
        etiquetaNormalizada.startsWith("piso");
}

function actualizarEstadoFuenteMapa(filas, conteos, configuracion, operativa) {
    const estado = document.getElementById("estado-fuente-mapa");

    if (!estado) {
        return;
    }

    const archivos = new Set(filas.map((fila) => fila.importacionId));
    const esTraceWis = obtenerTipoReporteMapaCalor() ===
        TIPO_REPORTE_TRACE_WIS;
    const totalMapa = [...conteos.values()].reduce((total, valor) => {
        return total + valor;
    }, 0);
    const totalVisitas = [...visitasPorUbicacionMapaActual.values()]
        .reduce((total, cantidad) => total + cantidad, 0);
    let texto = `${obtenerNombreActividadMapa()} · ` +
        `${(esTraceWis ? totalMapa : filas.length).toLocaleString("es-UY")} ` +
        `${obtenerEtiquetaMetricaMapa(esTraceWis)} · ` +
        (esTraceWis ? `${formatearVisitasMapa(totalVisitas)} · ` : "") +
        `${archivos.size.toLocaleString("es-UY")} archivos · ` +
        describirPeriodoMapaCalor();

    if (esTraceWis) {
        texto += obtenerDescripcionOperacionMapa();
    }

    if (configuracion) {
        const codigosPlano = new Set(obtenerCodigosVisiblesMapa(
            configuracion
        ));
        const fueraDelPlano = [...conteos.keys()].filter((codigo) => {
            return !codigosPlano.has(codigo);
        }).length;

        if (fueraDelPlano) {
            texto += ` · ${fueraDelPlano} ubicaciones fuera del plano`;
        }

        if (configuracion.tipoMapa === "decathlon") {
            texto += ` · ${obtenerDescripcionFiltrosMapaDecathlon()}`;
        }
    } else {
        texto = `${texto} · Plano de ${operativa} pendiente`;
    }

    estado.textContent = texto;
}

function renderizarPlanoMapaCalor(configuracion, conteos, operativa) {
    const contenedor = document.getElementById("mapa-calor-contenedor");
    const scroll = document.getElementById("mapa-calor-scroll");
    const vacio = document.getElementById("mapa-calor-vacio");
    const encabezadoForum = document.getElementById(
        "encabezado-forum-mapa"
    );

    if (!contenedor || !scroll || !vacio) {
        return;
    }

    contenedor.innerHTML = "";

    if (!configuracion) {
        scroll.hidden = true;
        vacio.hidden = false;

        if (encabezadoForum) {
            encabezadoForum.hidden = true;
        }
        vacio.innerHTML = operativa === TODAS_LAS_OPERATIVAS
            ? `
                <strong>Seleccioná una operativa</strong>
                <span>
                    Cada operativa tiene su propio plano. Elegí una para ver su
                    mapa de calor con los mismos filtros del reporte.
                </span>
            `
            : `
                <strong>Plano de ${operativa} pendiente</strong>
                <span>
                    Los reportes ya se conservan con esta operativa. Para dibujar
                    el mapa necesitamos su distribución de pasillos y ubicaciones.
                </span>
            `;
        return;
    }

    vacio.hidden = true;
    scroll.hidden = false;
    const esDecathlon = configuracion.tipoMapa === "decathlon";
    contenedor.classList.toggle("plano-calor-decathlon", esDecathlon);

    if (encabezadoForum) {
        encabezadoForum.hidden = esDecathlon;
    }

    const referencia = obtenerReferenciaEscalaMapa(configuracion, conteos);
    const totalVisitas = [...conteos.values()].reduce((total, cantidad) => {
        return total + cantidad;
    }, 0);

    if (esDecathlon) {
        renderizarPlanoMapaDecathlon(
            contenedor,
            configuracion,
            conteos,
            referencia,
            totalVisitas
        );
        return;
    }

    (configuracion.zonasEspeciales || []).forEach((zona) => {
        contenedor.appendChild(crearZonaEspecialMapa(
            zona,
            conteos,
            referencia,
            totalVisitas
        ));
    });

    configuracion.pasillos.forEach((pasillo) => {
        contenedor.appendChild(crearFilaPasilloMapa(
            pasillo,
            configuracion,
            conteos,
            referencia,
            totalVisitas
        ));
    });
}

function renderizarPlanoMapaDecathlon(
    contenedor,
    configuracion,
    conteos,
    referenciaEscala,
    totalVisitas
) {
    const codigosVisibles = new Set(
        obtenerCodigosVisiblesMapa(configuracion)
    );

    const zonasEspecialesVisibles = configuracion.zonasEspeciales
        .filter((zona) => codigosVisibles.has(zona.codigo));

    if (zonasEspecialesVisibles.length) {
        contenedor.appendChild(crearZonaConsolidadaMapa(
            zonasEspecialesVisibles,
            conteos,
            referenciaEscala,
            totalVisitas
        ));
    }

    ["X", "Y", "Z"].forEach((piso) => {
        const frentes = [...referenciaDecathlonCache.frentesDetalle.values()]
            .filter((detalle) => {
                return detalle.piso === piso &&
                    codigosVisibles.has(detalle.codigo);
            })
            .sort((a, b) => {
                return a.calle.localeCompare(b.calle, "es", {
                    numeric: true
                }) || a.modulo.localeCompare(b.modulo, "es", {
                    numeric: true
                });
            });

        if (!frentes.length) {
            return;
        }

        contenedor.appendChild(crearPisoMapaDecathlon(
            piso,
            frentes,
            conteos,
            referenciaEscala,
            totalVisitas
        ));
    });
}

function crearPisoMapaDecathlon(
    piso,
    frentes,
    conteos,
    referenciaEscala,
    totalVisitas
) {
    const nombresPisos = {
        X: "Piso cero",
        Y: "Segundo piso",
        Z: "Tercer piso"
    };
    const seccion = document.createElement("section");
    seccion.className = "piso-mapa-decathlon";
    const cabecera = document.createElement("div");
    cabecera.className = "cabecera-piso-decathlon";
    const titulo = document.createElement("h4");
    titulo.textContent = `Piso ${piso} · ${nombresPisos[piso]}`;
    const calles = new Set(frentes.map((detalle) => detalle.calle));
    const resumen = document.createElement("span");
    resumen.textContent = `${calles.size} calles · ` +
        `${frentes.length.toLocaleString("es-UY")} módulos`;
    cabecera.append(titulo, resumen);
    seccion.appendChild(cabecera);

    const maximoModulo = Math.max(
        ...[...referenciaDecathlonCache.frentesDetalle.values()]
            .filter((detalle) => detalle.piso === piso)
            .map((detalle) => Number(detalle.modulo))
    );
    const corredorCentral = CORREDORES_CENTRALES_DECATHLON[piso] || null;
    const columnasPlano = obtenerColumnasPlanoMapaDecathlon(
        piso,
        maximoModulo
    );
    const porCalle = new Map();

    frentes.forEach((detalle) => {
        if (!porCalle.has(detalle.calle)) {
            porCalle.set(detalle.calle, []);
        }
        porCalle.get(detalle.calle).push(detalle);
    });

    porCalle.forEach((modulos, calle) => {
        const fila = document.createElement("div");
        fila.className = "fila-calle-decathlon";
        const etiqueta = document.createElement("strong");
        etiqueta.textContent = `Calle ${calle}`;
        const cuadricula = document.createElement("div");
        cuadricula.className = "modulos-calle-decathlon";
        cuadricula.dataset.piso = piso;
        cuadricula.style.setProperty(
            "--modulos-decathlon",
            String(columnasPlano)
        );
        cuadricula.style.minWidth = `${columnasPlano * 4}px`;

        if (corredorCentral) {
            const corredor = document.createElement("span");
            corredor.className = "corredor-central-decathlon";
            corredor.setAttribute("aria-hidden", "true");
            corredor.style.gridColumn =
                `${corredorCentral.despuesDe + 1} / ` +
                `span ${corredorCentral.ancho}`;
            cuadricula.appendChild(corredor);
        }

        modulos.forEach((detalle) => {
            const celda = crearCeldaMapaDecathlon(
                detalle,
                conteos,
                referenciaEscala,
                totalVisitas
            );
            const numeroModulo = Number(detalle.modulo);
            celda.style.gridColumn = String(
                obtenerColumnaModuloMapaDecathlon(piso, numeroModulo)
            );
            cuadricula.appendChild(celda);
        });

        fila.append(etiqueta, cuadricula);
        seccion.appendChild(fila);
    });

    return seccion;
}

function obtenerColumnasPlanoMapaDecathlon(piso, maximoModulo) {
    const corredor = CORREDORES_CENTRALES_DECATHLON[piso];
    return maximoModulo + (
        corredor?.desplazarModulos ? corredor.ancho : 0
    );
}

function obtenerColumnaModuloMapaDecathlon(piso, numeroModulo) {
    const corredor = CORREDORES_CENTRALES_DECATHLON[piso];
    const desplazamiento = corredor?.desplazarModulos &&
        numeroModulo > corredor.despuesDe
        ? corredor.ancho
        : 0;
    return numeroModulo + desplazamiento;
}

function crearCeldaMapaDecathlon(
    detalle,
    conteos,
    referenciaEscala,
    totalVisitas
) {
    const valor = conteos.get(detalle.codigo) || 0;
    const visitas = visitasPorUbicacionMapaActual.get(detalle.codigo) || 0;
    const porcentaje = totalVisitas ? (valor / totalVisitas) * 100 : 0;
    const celda = document.createElement("span");
    const tipos = [...detalle.tipos].map((indice) => {
        return referenciaDecathlonCache.tipos[indice]
            .replace(/^MZ Decathlon\s*/i, "");
    });
    const alturas = [...detalle.alturas].sort((a, b) => Number(a) - Number(b));
    const etiqueta = `Piso ${detalle.piso} · Calle ${detalle.calle} · ` +
        `Módulo ${detalle.modulo}`;
    celda.className = "celda-calor celda-decathlon";
    celda.dataset.nivel = String(calcularNivelMapa(
        valor,
        referenciaEscala
    ));
    celda.dataset.codigo = detalle.codigo;
    celda.dataset.etiqueta = etiqueta;
    celda.dataset.valor = String(valor);
    celda.dataset.visitas = String(visitas);
    celda.dataset.porcentaje = porcentaje.toLocaleString("es-UY", {
        maximumFractionDigits: 1
    });
    celda.dataset.detalle = `${alturas.length} alturas · ` +
        `${detalle.ubicaciones.toLocaleString("es-UY")} ubicaciones · ` +
        `${tipos.join(", ") || "Sin tipo"}`;
    celda.title = `${etiqueta}: ${describirValorCeldaMapa(valor, visitas)} ` +
        `· ${celda.dataset.detalle}`;
    aplicarEstadoInactividadCelda(celda, detalle.codigo);
    return celda;
}

function crearZonaEspecialMapa(zona, conteos, referencia, totalVisitas) {
    const bloque = document.createElement("div");
    const valor = conteos.get(zona.codigo) || 0;
    const visitas = visitasPorUbicacionMapaActual.get(zona.codigo) || 0;
    const porcentaje = totalVisitas ? (valor / totalVisitas) * 100 : 0;
    bloque.className = "zona-especial-mapa";

    const etiqueta = document.createElement("strong");
    etiqueta.textContent = zona.nombre;
    bloque.appendChild(etiqueta);

    const celda = document.createElement("span");
    celda.className = "celda-calor celda-especial-calor";
    celda.dataset.nivel = String(calcularNivelMapa(valor, referencia));
    celda.dataset.codigo = zona.codigo;
    celda.dataset.etiqueta = zona.nombre;
    celda.dataset.valor = String(valor);
    celda.dataset.visitas = String(visitas);
    celda.dataset.porcentaje = porcentaje.toLocaleString("es-UY", {
        maximumFractionDigits: 1
    });
    const tiposZona = (zona.tipos || []).map((indice) => {
        return referenciaDecathlonCache?.tipos[indice]
            ?.replace(/^MZ Decathlon\s*/i, "");
    }).filter(Boolean);
    celda.dataset.detalle = tiposZona.length
        ? `Tipo: ${tiposZona.join(", ")}`
        : zona.descripcion;
    celda.title = `${zona.nombre}: ` +
        describirValorCeldaMapa(valor, visitas);
    bloque.appendChild(celda);

    const detalle = document.createElement("span");
    detalle.textContent = `${describirValorCeldaMapa(valor, visitas)} · ` +
        zona.descripcion;
    bloque.appendChild(detalle);
    return bloque;
}

function resumirZonasEspecialesMapa(zonas, conteos) {
    const zonasConMetrica = zonas.map((zona) => {
        return {
            ...zona,
            valor: conteos.get(zona.codigo) || 0,
            visitas: visitasPorUbicacionMapaActual.get(zona.codigo) || 0
        };
    });
    const detallesActivos = zonasConMetrica.filter((zona) => {
        return zona.valor || zona.visitas;
    });

    return {
        valor: zonasConMetrica.reduce(
            (total, zona) => total + zona.valor,
            0
        ),
        visitas: zonasConMetrica.reduce(
            (total, zona) => total + zona.visitas,
            0
        ),
        detalles: detallesActivos.length ? detallesActivos : zonasConMetrica
    };
}

function crearZonaConsolidadaMapa(
    zonas,
    conteos,
    referencia,
    totalVisitas
) {
    const resumen = resumirZonasEspecialesMapa(zonas, conteos);
    const porcentaje = totalVisitas
        ? (resumen.valor / totalVisitas) * 100
        : 0;
    const bloque = document.createElement("div");
    bloque.className = "zona-especial-mapa zona-especial-consolidada";

    const etiqueta = document.createElement("strong");
    etiqueta.textContent = "Fuera del plano";
    bloque.appendChild(etiqueta);

    const celda = document.createElement("span");
    celda.className = "celda-calor celda-especial-calor";
    celda.dataset.nivel = String(calcularNivelMapa(
        resumen.valor,
        referencia
    ));
    celda.dataset.codigo = resumen.detalles
        .map((zona) => zona.codigo)
        .join(", ");
    celda.dataset.etiqueta = "Ubicaciones fuera del plano";
    celda.dataset.valor = String(resumen.valor);
    celda.dataset.visitas = String(resumen.visitas);
    celda.dataset.porcentaje = porcentaje.toLocaleString("es-UY", {
        maximumFractionDigits: 1
    });
    celda.dataset.detalle = `${resumen.detalles.length} ubicaciones ` +
        "consolidadas";
    celda.title = "Ubicaciones fuera del plano: " +
        describirValorCeldaMapa(resumen.valor, resumen.visitas);
    bloque.appendChild(celda);

    const total = document.createElement("span");
    total.textContent = describirValorCeldaMapa(
        resumen.valor,
        resumen.visitas
    );
    bloque.appendChild(total);

    const detalle = document.createElement("details");
    detalle.className = "detalle-zonas-especiales";

    const tituloDetalle = document.createElement("summary");
    tituloDetalle.textContent = "Ver detalle por ubicación";
    detalle.appendChild(tituloDetalle);

    const lista = document.createElement("div");
    lista.className = "lista-detalle-zonas";
    resumen.detalles.forEach((zona) => {
        const fila = document.createElement("div");
        fila.className = "fila-detalle-zona";

        const nombre = document.createElement("strong");
        nombre.textContent = zona.nombre || zona.codigo;
        fila.appendChild(nombre);

        const codigo = document.createElement("span");
        codigo.textContent = zona.codigo;
        fila.appendChild(codigo);

        const metrica = document.createElement("span");
        metrica.textContent = describirValorCeldaMapa(
            zona.valor,
            zona.visitas
        );
        fila.appendChild(metrica);
        lista.appendChild(fila);
    });
    detalle.appendChild(lista);
    bloque.appendChild(detalle);
    return bloque;
}

function crearFilaPasilloMapa(
    pasillo,
    configuracion,
    conteos,
    referencia,
    totalVisitas
) {
    const fila = document.createElement("div");
    fila.className = "fila-pasillo-calor";

    const etiqueta = document.createElement("strong");
    etiqueta.className = "etiqueta-pasillo-calor";
    etiqueta.textContent = `A.${pasillo}`;
    fila.appendChild(etiqueta);
    fila.appendChild(crearTramoMapa(
        pasillo,
        configuracion.tramoIzquierdo,
        conteos,
        referencia,
        totalVisitas
    ));

    const calle = document.createElement("span");
    calle.className = "calle-central-mapa";
    calle.setAttribute("aria-hidden", "true");
    fila.appendChild(calle);

    fila.appendChild(crearTramoMapa(
        pasillo,
        configuracion.tramoDerecho,
        conteos,
        referencia,
        totalVisitas
    ));
    return fila;
}

function crearTramoMapa(pasillo, tramo, conteos, referencia, totalVisitas) {
    const zona = document.createElement("div");
    zona.className = "tramo-pasillo-calor";

    [tramo.desde, tramo.desde + 1].forEach((inicio) => {
        const banda = document.createElement("div");
        banda.className = "banda-pasillo-calor";
        const numeros = [];

        for (let numero = inicio; numero <= tramo.hasta; numero += 2) {
            numeros.push(numero);
        }

        banda.style.setProperty("--columnas-mapa", numeros.length);
        numeros.forEach((numero) => {
            const codigo = `A.${pasillo}.${String(numero).padStart(3, "0")}`;
            const valor = conteos.get(codigo) || 0;
            const visitas = visitasPorUbicacionMapaActual.get(codigo) || 0;
            const celda = document.createElement("span");
            const porcentaje = totalVisitas
                ? (valor / totalVisitas) * 100
                : 0;
            celda.className = "celda-calor";
            celda.dataset.nivel = String(calcularNivelMapa(
                valor,
                referencia
            ));
            celda.dataset.codigo = codigo;
            celda.dataset.etiqueta = codigo;
            celda.dataset.valor = String(valor);
            celda.dataset.visitas = String(visitas);
            celda.dataset.porcentaje = porcentaje.toLocaleString("es-UY", {
                maximumFractionDigits: 1
            });
            celda.title = `${codigo}: ` +
                describirValorCeldaMapa(valor, visitas);
            aplicarEstadoInactividadCelda(celda, codigo);
            banda.appendChild(celda);
        });

        zona.appendChild(banda);
    });

    return zona;
}

function obtenerCodigosConfiguracionMapa(configuracion) {
    if (configuracion.codigos) {
        return configuracion.codigos;
    }

    const codigos = (configuracion.zonasEspeciales || []).map((zona) => {
        return zona.codigo;
    });

    configuracion.pasillos.forEach((pasillo) => {
        [configuracion.tramoIzquierdo, configuracion.tramoDerecho]
            .forEach((tramo) => {
                for (
                    let numero = tramo.desde;
                    numero <= tramo.hasta;
                    numero += 1
                ) {
                    codigos.push(
                        `A.${pasillo}.${String(numero).padStart(3, "0")}`
                    );
                }
            });
    });

    configuracion.codigos = codigos;
    return codigos;
}

function obtenerCodigosVisiblesMapa(configuracion) {
    const codigos = obtenerCodigosConfiguracionMapa(configuracion);

    if (configuracion.tipoMapa !== "decathlon") {
        return codigos;
    }

    const piso = obtenerValorMapa("filtro-piso-mapa") || "Todos";
    const tipo = obtenerValorMapa("filtro-tipo-ubicacion-mapa") || "Todos";
    const indiceTipo = tipo === "Todos" ? null : Number(tipo);

    return codigos.filter((codigo) => {
        const zona = configuracion.zonasEspeciales.find((item) => {
            return item.codigo === codigo;
        });

        if (zona) {
            const coincidePiso = piso === "Todos" ||
                !zona.piso ||
                zona.piso === piso;
            const coincideTipo = indiceTipo === null ||
                zona.tipos.includes(indiceTipo);
            return coincidePiso && coincideTipo;
        }

        const detalle = referenciaDecathlonCache?.frentesDetalle.get(codigo);

        if (!detalle) {
            return false;
        }

        return (piso === "Todos" || detalle.piso === piso) &&
            (indiceTipo === null || detalle.tipos.has(indiceTipo));
    });
}

function obtenerEtiquetaCodigoMapa(codigo, configuracion) {
    const zona = (configuracion?.zonasEspeciales || []).find((item) => {
        return item.codigo === codigo;
    });
    return zona ? zona.nombre : codigo;
}

function obtenerReferenciaEscalaMapa(configuracion, conteos) {
    const valores = obtenerCodigosVisiblesMapa(configuracion)
        .map((codigo) => conteos.get(codigo) || 0)
        .filter((valor) => valor > 0)
        .sort((a, b) => a - b);

    if (!valores.length) {
        return 1;
    }

    const indicePercentil = Math.min(
        valores.length - 1,
        Math.floor(valores.length * 0.95)
    );
    return Math.max(1, valores[indicePercentil]);
}

function calcularNivelMapa(visitas, referencia) {
    if (!visitas) {
        return 0;
    }

    const proporcion = Math.min(1, visitas / Math.max(1, referencia));
    return Math.max(1, Math.ceil(Math.sqrt(proporcion) * 5));
}

function aplicarEstadoInactividadCelda(celda, codigo) {
    const estado = estadoInactividadMapaActual;

    if (!estado.habilitado || !estado.codigos.has(codigo)) {
        return;
    }

    const ultimaActividad = estado.ultimasFechas.get(codigo) || "";
    const detalleInactividad = ultimaActividad
        ? `Último movimiento: ${formatearFechaMapa(ultimaActividad)}`
        : "Sin movimientos registrados en el historial";
    celda.dataset.inactiva = "true";
    celda.dataset.ultimaActividad = ultimaActividad;
    celda.dataset.detalleInactividad = detalleInactividad;
    celda.title += ` · ${detalleInactividad} · Candidata a reubicación`;
}

function mostrarDetalleCeldaMapa(evento) {
    const celda = evento.target.closest(".celda-calor");
    const detalle = document.getElementById("detalle-ubicacion-mapa");

    if (!celda || !detalle) {
        return;
    }

    if (celda.dataset.inactiva === "true") {
        detalle.textContent =
            `${celda.dataset.etiqueta || celda.dataset.codigo} · ` +
            "Sin movimientos en los últimos 3 meses · " +
            `${celda.dataset.detalleInactividad} · ` +
            "Candidata a reubicación";
        return;
    }

    const valor = Number(celda.dataset.valor || 0);
    const visitas = Number(celda.dataset.visitas || 0);
    const etiquetaMovimientos = obtenerEtiquetaMetricaMapa(true);
    detalle.textContent = `${celda.dataset.etiqueta || celda.dataset.codigo} · ` +
        `${valor.toLocaleString("es-UY")} ${etiquetaMovimientos}` +
        (obtenerTipoReporteMapaCalor() === TIPO_REPORTE_TRACE_WIS
            ? ` · ${formatearVisitasMapa(visitas)}`
            : "") +
        " · " +
        `${celda.dataset.porcentaje}% del período` +
        (celda.dataset.detalle ? ` · ${celda.dataset.detalle}` : "");
}

function periodoMapaCalorEsValido() {
    const desde = obtenerValorMapa("filtro-desde-reportes");
    const hasta = obtenerValorMapa("filtro-hasta-reportes");
    return !(desde && hasta && desde > hasta);
}

function describirPeriodoMapaCalor() {
    const desde = obtenerValorMapa("filtro-desde-reportes");
    const hasta = obtenerValorMapa("filtro-hasta-reportes");

    if (desde && hasta) {
        return `${formatearFechaMapa(desde)} al ${formatearFechaMapa(hasta)}`;
    }

    if (desde) {
        return `Desde ${formatearFechaMapa(desde)}`;
    }

    if (hasta) {
        return `Hasta ${formatearFechaMapa(hasta)}`;
    }

    return "Sin límite de fechas";
}

function formatearFechaMapa(valor) {
    const [ano, mes, dia] = valor.split("-");
    return `${dia}/${mes}/${ano}`;
}

function obtenerValorMapa(id) {
    const control = document.getElementById(id);
    return control ? control.value.trim() : "";
}

function mostrarMensajeMapaCalor(texto, tipo) {
    const mensaje = document.getElementById("mensaje-mapa-calor");

    if (!mensaje) {
        return;
    }

    mensaje.textContent = texto;
    mensaje.className = `mensaje${tipo ? ` ${tipo}` : ""}`;
}
