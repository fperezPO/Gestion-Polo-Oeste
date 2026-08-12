const TODOS_LOS_ESTADOS_EMBARQUE = "Todos";
const ESTADO_EMBARQUE_PROXIMO = "Próximo a arribar";
const ESTADO_EMBARQUE_LLEGADA = "Llegada confirmada";
const ESTADO_EMBARQUE_CONTROL = "Control / ingreso confirmado";
const ESTADO_EMBARQUE_CROSSDOCKING = "Crossdocking confirmado";
const ESTADO_EMBARQUE_ALMACENAMIENTO = "Almacenamiento confirmado";
const ESTADO_EMBARQUE_FINALIZADO = "Proceso finalizado";
const ESTADO_EMBARQUE_DEMORADO = "Demorado";
const HORAS_META_CONTROL_EMBARQUE = 48;
const HORAS_META_CROSSDOCKING_EMBARQUE = 48;
const HORAS_META_ALMACENAMIENTO_EMBARQUE = 72;
const CUMPLIMIENTO_EMBARQUE_EN_META = "en-meta";
const CUMPLIMIENTO_EMBARQUE_FUERA_META = "fuera-meta";
const CUMPLIMIENTO_EMBARQUE_PENDIENTE = "pendiente";
const CUMPLIMIENTO_EMBARQUE_VENCIDO = "vencido";
const CUMPLIMIENTO_EMBARQUE_NO_INICIADO = "no-iniciado";
const ESTADOS_EMBARQUE = [
    ESTADO_EMBARQUE_PROXIMO,
    ESTADO_EMBARQUE_LLEGADA,
    ESTADO_EMBARQUE_CONTROL,
    ESTADO_EMBARQUE_CROSSDOCKING,
    ESTADO_EMBARQUE_ALMACENAMIENTO,
    ESTADO_EMBARQUE_FINALIZADO,
    ESTADO_EMBARQUE_DEMORADO
];

function inicializarEmbarques() {
    const administrador = esAdministrador();
    const formulario = document.getElementById("form-embarque");
    const tabla = document.getElementById("tabla-embarques");
    const cancelar = document.getElementById("cancelar-edicion-embarque");

    document.querySelectorAll("[data-requiere-admin-embarques]")
        .forEach((elemento) => {
            elemento.hidden = !administrador;
        });

    const aviso = document.getElementById("aviso-embarques-lectura");

    if (aviso) {
        aviso.hidden = administrador;
    }

    cargarOpcionesOperativas(
        document.getElementById("operativa-embarque")
    );
    cargarOpcionesFiltroOperativas(
        document.getElementById("filtro-operativa-embarques")
    );
    cargarOpcionesEstadosEmbarque(
        document.getElementById("filtro-estado-embarques")
    );
    mostrarEmbarques();

    if (formulario && administrador) {
        formulario.addEventListener("submit", guardarEmbarqueDesdeFormulario);
    }

    if (cancelar && administrador) {
        cancelar.addEventListener("click", limpiarFormularioEmbarque);
    }

    [
        "fecha-llegada-embarque",
        "fecha-control-ingreso-embarque",
        "fecha-crossdocking-embarque",
        "fecha-almacenamiento-embarque"
    ].forEach((id) => {
        const control = document.getElementById(id);

        if (control && administrador) {
            control.addEventListener("change", actualizarVistaPreviaMetasEmbarque);
        }
    });

    [
        "filtro-operativa-embarques",
        "filtro-estado-embarques",
        "filtro-desde-embarques",
        "filtro-hasta-embarques"
    ].forEach((id) => {
        const control = document.getElementById(id);

        if (control) {
            control.addEventListener("change", mostrarEmbarques);
        }
    });

    if (tabla && administrador) {
        tabla.addEventListener("click", (evento) => {
            const botonEditar = evento.target.closest(
                "[data-editar-embarque]"
            );
            const botonEliminar = evento.target.closest(
                "[data-eliminar-embarque]"
            );

            if (botonEditar) {
                editarEmbarque(botonEditar.dataset.editarEmbarque);
            }

            if (botonEliminar) {
                eliminarEmbarque(botonEliminar.dataset.eliminarEmbarque);
            }
        });
    }
}

function cargarOpcionesEstadosEmbarque(selector) {
    if (!selector) {
        return;
    }

    agregarOpcion(selector, TODOS_LOS_ESTADOS_EMBARQUE, "Todos los estados");
    ESTADOS_EMBARQUE.forEach((estado) => {
        agregarOpcion(selector, estado, estado);
    });
}

function guardarEmbarqueDesdeFormulario(evento) {
    evento.preventDefault();

    if (!esAdministrador()) {
        return;
    }

    const id = valorCampoEmbarque("embarque-id");
    const referencia = valorCampoEmbarque("referencia-embarque");
    const operativa = valorCampoEmbarque("operativa-embarque");
    const origen = valorCampoEmbarque("origen-embarque");
    const tipoCarga = valorCampoEmbarque("tipo-carga-embarque");
    const bultos = numeroCampoEmbarque("bultos-embarque");
    const pallets = numeroCampoEmbarque("pallets-embarque");
    const eta = valorCampoEmbarque("fecha-estimada-embarque");
    const fechaLlegada = valorCampoEmbarque("fecha-llegada-embarque");
    const fechaControlIngreso = valorCampoEmbarque(
        "fecha-control-ingreso-embarque"
    );
    const fechaCrossdocking = valorCampoEmbarque(
        "fecha-crossdocking-embarque"
    );
    const fechaAlmacenamiento = valorCampoEmbarque(
        "fecha-almacenamiento-embarque"
    );
    const observaciones = valorCampoEmbarque("observaciones-embarque");
    const embarques = obtenerEmbarques();

    if (!validarFechasEmbarque({
        fechaLlegada,
        fechaControlIngreso,
        fechaCrossdocking,
        fechaAlmacenamiento
    })) {
        return;
    }

    const referenciaDuplicada = embarques.some((embarque) => {
        return embarque.id !== id &&
            String(embarque.referencia || "").toLowerCase() ===
                referencia.toLowerCase();
    });

    if (referenciaDuplicada) {
        mostrarMensajeEmbarques(
            "Ya existe un embarque con esa referencia.",
            "error"
        );
        return;
    }

    const existente = embarques.find((embarque) => embarque.id === id);
    const ahora = new Date().toISOString();
    const registro = {
        id: existente ? existente.id : generarId(),
        referencia,
        operativa,
        origen,
        tipoCarga,
        bultos,
        pallets,
        eta,
        fechaLlegada,
        fechaControlIngreso,
        fechaCrossdocking,
        fechaAlmacenamiento,
        // Alias heredados para conservar compatibilidad con datos y exportaciones.
        fechaEstimada: eta,
        fechaConfirmada: fechaLlegada,
        fechaIngreso: fechaControlIngreso,
        fechaFinalizacion: fechaAlmacenamiento,
        observaciones,
        creadoPor: existente
            ? existente.creadoPor
            : obtenerUsuarioActual().id,
        fechaRegistro: existente ? existente.fechaRegistro : ahora,
        fechaActualizacion: ahora
    };
    const actualizados = existente
        ? embarques.map((embarque) => {
            return embarque.id === id ? registro : embarque;
        })
        : [...embarques, registro];

    if (!guardarEmbarques(actualizados)) {
        mostrarMensajeEmbarques(
            "No fue posible guardar el embarque.",
            "error"
        );
        return;
    }

    limpiarFormularioEmbarque();
    mostrarEmbarques();
    mostrarMensajeEmbarques(
        existente
            ? "Embarque actualizado correctamente."
            : "Embarque registrado correctamente.",
        "exito"
    );
}

function validarFechasEmbarque({
    fechaLlegada,
    fechaControlIngreso,
    fechaCrossdocking,
    fechaAlmacenamiento
}) {
    if (
        fechaControlIngreso &&
        !fechaLlegada
    ) {
        mostrarMensajeEmbarques(
            "Para confirmar el control / ingreso primero debés indicar la llegada.",
            "error"
        );
        return false;
    }

    if (
        fechaLlegada &&
        fechaControlIngreso &&
        obtenerFechaHoraEmbarque(fechaControlIngreso) <
            obtenerFechaHoraEmbarque(fechaLlegada)
    ) {
        mostrarMensajeEmbarques(
            "El control / ingreso no puede ser anterior a la llegada.",
            "error"
        );
        return false;
    }

    const hitosPosteriores = [
        [fechaCrossdocking, "crossdocking"],
        [fechaAlmacenamiento, "almacenamiento"]
    ];

    for (const [fechaHito, nombreHito] of hitosPosteriores) {
        if (fechaHito && !fechaControlIngreso) {
            mostrarMensajeEmbarques(
                `Para confirmar ${nombreHito} primero debés indicar el ` +
                    "control / ingreso.",
                "error"
            );
            return false;
        }

        if (
            fechaHito &&
            fechaControlIngreso &&
            obtenerFechaHoraEmbarque(fechaHito) <
                obtenerFechaHoraEmbarque(fechaControlIngreso)
        ) {
            mostrarMensajeEmbarques(
                `La confirmación de ${nombreHito} no puede ser anterior al ` +
                    "control / ingreso.",
                "error"
            );
            return false;
        }
    }

    return true;
}

function actualizarVistaPreviaMetasEmbarque() {
    const salida = document.getElementById("vista-previa-metas-embarque");

    if (!salida) {
        return;
    }

    const fechaLlegada = valorCampoEmbarque("fecha-llegada-embarque");
    const fechaControl = valorCampoEmbarque("fecha-control-ingreso-embarque");

    if (!fechaLlegada) {
        salida.textContent =
            "Confirmá la llegada para calcular los vencimientos.";
        return;
    }

    const limiteControl = sumarHorasEmbarque(
        fechaLlegada,
        HORAS_META_CONTROL_EMBARQUE
    );
    const partes = [
        `Control hasta ${formatearFechaHoraEmbarque(limiteControl)}`
    ];

    if (fechaControl) {
        partes.push(
            `Crossdocking hasta ${formatearFechaHoraEmbarque(sumarHorasEmbarque(
                fechaControl,
                HORAS_META_CROSSDOCKING_EMBARQUE
            ))}`,
            `almacenamiento hasta ${formatearFechaHoraEmbarque(sumarHorasEmbarque(
                fechaControl,
                HORAS_META_ALMACENAMIENTO_EMBARQUE
            ))}`
        );
    } else {
        partes.push(
            "los vencimientos de crossdocking y almacenamiento se calcularán " +
                "al confirmar el control"
        );
    }

    salida.textContent = partes.join(" · ");
}

function obtenerEtaEmbarque(embarque) {
    return embarque.eta || embarque.fechaEstimada || "";
}

function obtenerLlegadaEmbarque(embarque) {
    return embarque.fechaLlegada || embarque.fechaConfirmada || "";
}

function obtenerControlIngresoEmbarque(embarque) {
    return embarque.fechaControlIngreso || embarque.fechaIngreso || "";
}

function obtenerCrossdockingEmbarque(embarque) {
    return embarque.fechaCrossdocking || "";
}

function obtenerAlmacenamientoEmbarque(embarque) {
    return embarque.fechaAlmacenamiento || embarque.fechaFinalizacion || "";
}

function obtenerFechaHoraEmbarque(valor) {
    if (valor instanceof Date) {
        return valor;
    }

    if (!valor) {
        return null;
    }

    const texto = String(valor).trim();
    const fecha = new Date(texto.length === 10 ? `${texto}T00:00:00` : texto);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function sumarHorasEmbarque(valor, horas) {
    const fecha = obtenerFechaHoraEmbarque(valor);

    if (!fecha) {
        return null;
    }

    return new Date(fecha.getTime() + horas * 60 * 60 * 1000);
}

function evaluarMetaEmbarque(fechaBase, fechaReal, horasMeta) {
    const base = obtenerFechaHoraEmbarque(fechaBase);

    if (!base) {
        return {
            estado: CUMPLIMIENTO_EMBARQUE_NO_INICIADO,
            etiqueta: "Aún no inicia",
            limite: null
        };
    }

    const limite = sumarHorasEmbarque(base, horasMeta);
    const real = obtenerFechaHoraEmbarque(fechaReal);

    if (real) {
        const enMeta = real <= limite;
        return {
            estado: enMeta
                ? CUMPLIMIENTO_EMBARQUE_EN_META
                : CUMPLIMIENTO_EMBARQUE_FUERA_META,
            etiqueta: enMeta ? "En meta" : "Fuera de meta",
            limite
        };
    }

    const vencido = new Date() > limite;
    return {
        estado: vencido
            ? CUMPLIMIENTO_EMBARQUE_VENCIDO
            : CUMPLIMIENTO_EMBARQUE_PENDIENTE,
        etiqueta: vencido ? "Vencido" : "Pendiente",
        limite
    };
}

function obtenerMetasEmbarque(embarque) {
    const llegada = obtenerLlegadaEmbarque(embarque);
    const control = obtenerControlIngresoEmbarque(embarque);

    return {
        control: evaluarMetaEmbarque(
            llegada,
            control,
            HORAS_META_CONTROL_EMBARQUE
        ),
        crossdocking: evaluarMetaEmbarque(
            control,
            obtenerCrossdockingEmbarque(embarque),
            HORAS_META_CROSSDOCKING_EMBARQUE
        ),
        almacenamiento: evaluarMetaEmbarque(
            control,
            obtenerAlmacenamientoEmbarque(embarque),
            HORAS_META_ALMACENAMIENTO_EMBARQUE
        )
    };
}

function embarqueTieneMetaVencida(embarque) {
    return Object.values(obtenerMetasEmbarque(embarque)).some((meta) => {
        return meta.estado === CUMPLIMIENTO_EMBARQUE_VENCIDO ||
            meta.estado === CUMPLIMIENTO_EMBARQUE_FUERA_META;
    });
}

function formatearFechaHoraEmbarque(valor) {
    const fecha = obtenerFechaHoraEmbarque(valor);

    if (!fecha) {
        return "Pendiente";
    }

    return fecha.toLocaleString("es-UY", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function valorFechaHoraLocalEmbarque(valor) {
    const fecha = obtenerFechaHoraEmbarque(valor);

    if (!fecha) {
        return "";
    }

    const ano = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    const hora = String(fecha.getHours()).padStart(2, "0");
    const minuto = String(fecha.getMinutes()).padStart(2, "0");
    return `${ano}-${mes}-${dia}T${hora}:${minuto}`;
}

function obtenerFechaDiaEmbarque(valor) {
    const texto = String(valor || "");
    return texto ? texto.slice(0, 10) : "";
}

function valorCampoEmbarque(id) {
    const control = document.getElementById(id);
    return control ? control.value.trim() : "";
}

function numeroCampoEmbarque(id) {
    const valor = Number(valorCampoEmbarque(id));
    return Number.isFinite(valor) && valor >= 0 ? valor : 0;
}

function obtenerEstadoEmbarque(embarque) {
    const crossdocking = obtenerCrossdockingEmbarque(embarque);
    const almacenamiento = obtenerAlmacenamientoEmbarque(embarque);
    const registroHeredado = !Object.prototype.hasOwnProperty.call(
        embarque,
        "fechaCrossdocking"
    );

    if (
        almacenamiento &&
        (crossdocking || (registroHeredado && embarque.fechaFinalizacion))
    ) {
        return ESTADO_EMBARQUE_FINALIZADO;
    }

    if (almacenamiento) {
        return ESTADO_EMBARQUE_ALMACENAMIENTO;
    }

    if (crossdocking) {
        return ESTADO_EMBARQUE_CROSSDOCKING;
    }

    if (obtenerControlIngresoEmbarque(embarque)) {
        return ESTADO_EMBARQUE_CONTROL;
    }

    if (obtenerLlegadaEmbarque(embarque)) {
        return ESTADO_EMBARQUE_LLEGADA;
    }

    const eta = obtenerFechaHoraEmbarque(obtenerEtaEmbarque(embarque));

    if (eta && eta < new Date()) {
        return ESTADO_EMBARQUE_DEMORADO;
    }

    return ESTADO_EMBARQUE_PROXIMO;
}

function fechaHoyLocal() {
    const fecha = new Date();
    const ano = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function mostrarEmbarques() {
    const tabla = document.getElementById("tabla-embarques");

    if (!tabla) {
        return;
    }

    const embarques = obtenerEmbarques();
    const operativa = valorCampoEmbarque("filtro-operativa-embarques") ||
        TODAS_LAS_OPERATIVAS;
    const estado = valorCampoEmbarque("filtro-estado-embarques") ||
        TODOS_LOS_ESTADOS_EMBARQUE;
    const desde = valorCampoEmbarque("filtro-desde-embarques");
    const hasta = valorCampoEmbarque("filtro-hasta-embarques");
    const filtrados = embarques.filter((embarque) => {
        if (
            operativa !== TODAS_LAS_OPERATIVAS &&
            normalizarOperativa(embarque.operativa) !== operativa
        ) {
            return false;
        }

        if (
            estado !== TODOS_LOS_ESTADOS_EMBARQUE &&
            obtenerEstadoEmbarque(embarque) !== estado
        ) {
            return false;
        }

        const fechaEta = obtenerFechaDiaEmbarque(obtenerEtaEmbarque(embarque));

        if (desde && fechaEta < desde) {
            return false;
        }

        if (hasta && fechaEta > hasta) {
            return false;
        }

        return true;
    }).sort(compararEmbarques);

    tabla.innerHTML = "";
    actualizarResumenEmbarques(embarques);

    const detalle = document.getElementById("resultado-filtro-embarques");

    if (detalle) {
        const palabra = filtrados.length === 1 ? "embarque" : "embarques";
        detalle.textContent = `${filtrados.length} ${palabra}`;
    }

    if (filtrados.length === 0) {
        agregarFilaVacia(tabla, 13, "No hay embarques para mostrar.");
        return;
    }

    filtrados.forEach((embarque) => {
        const fila = document.createElement("tr");
        fila.appendChild(crearCelda(embarque.referencia));
        fila.appendChild(crearCelda(normalizarOperativa(embarque.operativa)));
        fila.appendChild(crearCelda(embarque.origen));
        fila.appendChild(crearCelda(embarque.tipoCarga));
        fila.appendChild(crearCelda(formatearVolumenEmbarque(embarque)));
        fila.appendChild(crearCelda(formatearFechaHoraEmbarque(
            obtenerEtaEmbarque(embarque)
        )));
        fila.appendChild(crearCelda(formatearFechaHoraEmbarque(
            obtenerLlegadaEmbarque(embarque)
        )));
        const metas = obtenerMetasEmbarque(embarque);
        fila.appendChild(crearCeldaHitoEmbarque(
            obtenerControlIngresoEmbarque(embarque),
            metas.control
        ));
        fila.appendChild(crearCeldaHitoEmbarque(
            obtenerCrossdockingEmbarque(embarque),
            metas.crossdocking
        ));
        fila.appendChild(crearCeldaHitoEmbarque(
            obtenerAlmacenamientoEmbarque(embarque),
            metas.almacenamiento
        ));
        fila.appendChild(crearCeldaEstadoEmbarque(embarque));
        fila.appendChild(crearCelda(embarque.observaciones || "—"));
        fila.appendChild(crearCeldaAccionesEmbarque(embarque));
        tabla.appendChild(fila);
    });
}

function compararEmbarques(a, b) {
    const finalizadoA = obtenerEstadoEmbarque(a) ===
        ESTADO_EMBARQUE_FINALIZADO;
    const finalizadoB = obtenerEstadoEmbarque(b) ===
        ESTADO_EMBARQUE_FINALIZADO;

    if (finalizadoA !== finalizadoB) {
        return finalizadoA ? 1 : -1;
    }

    const fechaA = obtenerEtaEmbarque(a);
    const fechaB = obtenerEtaEmbarque(b);

    return finalizadoA
        ? fechaB.localeCompare(fechaA)
        : fechaA.localeCompare(fechaB);
}

function actualizarResumenEmbarques(embarques) {
    const hoy = new Date(`${fechaHoyLocal()}T00:00:00`);
    const activos = embarques.filter((embarque) => {
        return obtenerEstadoEmbarque(embarque) !== ESTADO_EMBARQUE_FINALIZADO;
    });
    const proximos = activos.filter((embarque) => {
        const eta = obtenerFechaHoraEmbarque(obtenerEtaEmbarque(embarque));

        if (!eta) {
            return false;
        }

        const diferencia = Math.round((eta - hoy) / 86400000);
        return diferencia >= 0 && diferencia <= 7;
    });
    const demorados = embarques.filter(embarqueTieneMetaVencida);
    const finalizados = embarques.filter((embarque) => {
        return obtenerEstadoEmbarque(embarque) === ESTADO_EMBARQUE_FINALIZADO;
    });

    actualizarTexto("total-embarques", activos.length);
    actualizarTexto("total-embarques-proximos", proximos.length);
    actualizarTexto("total-embarques-demorados", demorados.length);
    actualizarTexto("total-embarques-finalizados", finalizados.length);
}

function crearCeldaEstadoEmbarque(embarque) {
    const celda = document.createElement("td");
    const insignia = document.createElement("span");
    const estado = obtenerEstadoEmbarque(embarque);
    const clases = {
        [ESTADO_EMBARQUE_PROXIMO]: "estado-proximo",
        [ESTADO_EMBARQUE_LLEGADA]: "estado-confirmado",
        [ESTADO_EMBARQUE_CONTROL]: "estado-almacenaje",
        [ESTADO_EMBARQUE_CROSSDOCKING]: "estado-almacenaje",
        [ESTADO_EMBARQUE_ALMACENAMIENTO]: "estado-almacenaje",
        [ESTADO_EMBARQUE_FINALIZADO]: "estado-finalizado",
        [ESTADO_EMBARQUE_DEMORADO]: "estado-demorado"
    };
    insignia.className = `insignia ${clases[estado]}`;
    insignia.textContent = estado;
    celda.appendChild(insignia);
    return celda;
}

function crearCeldaHitoEmbarque(fechaReal, meta) {
    const celda = document.createElement("td");
    const contenedor = document.createElement("div");
    contenedor.className = "detalle-hito-embarque";

    const fecha = document.createElement("strong");
    fecha.textContent = formatearFechaHoraEmbarque(fechaReal);
    const estado = document.createElement("span");
    estado.className =
        `insignia insignia-meta-embarque meta-${meta.estado}`;
    estado.textContent = meta.etiqueta;
    contenedor.append(fecha, estado);

    if (meta.limite) {
        const limite = document.createElement("small");
        limite.textContent =
            `Meta: ${formatearFechaHoraEmbarque(meta.limite)}`;
        contenedor.appendChild(limite);
    }

    celda.appendChild(contenedor);
    return celda;
}

function crearCeldaAccionesEmbarque(embarque) {
    const celda = document.createElement("td");

    if (!esAdministrador()) {
        celda.textContent = "Solo lectura";
        return celda;
    }

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "boton-secundario";
    editar.textContent = "Editar";
    editar.dataset.editarEmbarque = embarque.id;

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "boton-eliminar";
    eliminar.textContent = "Eliminar";
    eliminar.dataset.eliminarEmbarque = embarque.id;

    const contenedor = document.createElement("div");
    contenedor.className = "acciones-formulario";
    contenedor.append(editar, eliminar);
    celda.appendChild(contenedor);
    return celda;
}

function formatearVolumenEmbarque(embarque) {
    const partes = [];

    if (embarque.bultos) {
        partes.push(`${embarque.bultos} bultos`);
    }

    if (embarque.pallets) {
        partes.push(`${embarque.pallets} pallets`);
    }

    return partes.length ? partes.join(" / ") : "Sin estimación";
}

function editarEmbarque(embarqueId) {
    const embarque = obtenerEmbarques().find((item) => {
        return item.id === embarqueId;
    });

    if (!embarque || !esAdministrador()) {
        return;
    }

    asignarValorEmbarque("embarque-id", embarque.id);
    asignarValorEmbarque("referencia-embarque", embarque.referencia);
    asignarValorEmbarque("operativa-embarque", embarque.operativa);
    asignarValorEmbarque("origen-embarque", embarque.origen);
    asignarValorEmbarque("tipo-carga-embarque", embarque.tipoCarga);
    asignarValorEmbarque("bultos-embarque", embarque.bultos || "");
    asignarValorEmbarque("pallets-embarque", embarque.pallets || "");
    asignarValorEmbarque(
        "fecha-estimada-embarque",
        valorFechaHoraLocalEmbarque(obtenerEtaEmbarque(embarque))
    );
    asignarValorEmbarque(
        "fecha-llegada-embarque",
        valorFechaHoraLocalEmbarque(obtenerLlegadaEmbarque(embarque))
    );
    asignarValorEmbarque(
        "fecha-control-ingreso-embarque",
        valorFechaHoraLocalEmbarque(obtenerControlIngresoEmbarque(embarque))
    );
    asignarValorEmbarque(
        "fecha-crossdocking-embarque",
        valorFechaHoraLocalEmbarque(obtenerCrossdockingEmbarque(embarque))
    );
    asignarValorEmbarque(
        "fecha-almacenamiento-embarque",
        valorFechaHoraLocalEmbarque(obtenerAlmacenamientoEmbarque(embarque))
    );
    asignarValorEmbarque(
        "observaciones-embarque",
        embarque.observaciones
    );

    actualizarTexto("titulo-form-embarque", "Actualizar embarque");
    const cancelar = document.getElementById("cancelar-edicion-embarque");

    if (cancelar) {
        cancelar.hidden = false;
    }

    actualizarVistaPreviaMetasEmbarque();

    document.getElementById("form-embarque").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function asignarValorEmbarque(id, valor) {
    const control = document.getElementById(id);

    if (control) {
        control.value = valor || "";
    }
}

function limpiarFormularioEmbarque() {
    const formulario = document.getElementById("form-embarque");

    if (formulario) {
        formulario.reset();
    }

    asignarValorEmbarque("embarque-id", "");
    actualizarTexto("titulo-form-embarque", "Registrar embarque");

    const cancelar = document.getElementById("cancelar-edicion-embarque");

    if (cancelar) {
        cancelar.hidden = true;
    }

    actualizarVistaPreviaMetasEmbarque();
}

function eliminarEmbarque(embarqueId) {
    if (!esAdministrador()) {
        return;
    }

    if (!confirm("¿Querés eliminar este embarque?")) {
        return;
    }

    const embarques = obtenerEmbarques();
    const actualizados = embarques.filter((embarque) => {
        return embarque.id !== embarqueId;
    });

    if (!guardarEmbarques(actualizados)) {
        mostrarMensajeEmbarques(
            "No fue posible eliminar el embarque.",
            "error"
        );
        return;
    }

    mostrarEmbarques();
    mostrarMensajeEmbarques("Embarque eliminado correctamente.", "exito");
}

function mostrarMensajeEmbarques(texto, tipo) {
    mostrarMensajeTemporal("mensaje-embarques", texto, tipo);
}
