const ROL_ADMINISTRADOR = "administrador";
const ROL_NORMAL = "normal";
const ITERACIONES_CLAVE = 120000;

function normalizarNombreUsuario(nombreUsuario) {
    return nombreUsuario.trim().toLowerCase();
}

function validarNombreUsuario(nombreUsuario) {
    return /^[a-z0-9._-]{3,30}$/i.test(nombreUsuario);
}

function nombreUsuarioDisponible(nombreUsuario, usuarioIdIgnorado = null) {
    const nombreNormalizado = normalizarNombreUsuario(nombreUsuario);

    return !obtenerUsuarios().some((usuario) => {
        return usuario.id !== usuarioIdIgnorado &&
            usuario.nombreUsuario === nombreNormalizado;
    });
}

function bytesABase64(bytes) {
    let textoBinario = "";

    bytes.forEach((byte) => {
        textoBinario += String.fromCharCode(byte);
    });

    return btoa(textoBinario);
}

function base64ABytes(textoBase64) {
    const textoBinario = atob(textoBase64);
    return Uint8Array.from(textoBinario, (caracter) => {
        return caracter.charCodeAt(0);
    });
}

async function derivarClave(contrasena, saltBase64) {
    const codificador = new TextEncoder();
    const materialClave = await crypto.subtle.importKey(
        "raw",
        codificador.encode(contrasena),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: base64ABytes(saltBase64),
            iterations: ITERACIONES_CLAVE,
            hash: "SHA-256"
        },
        materialClave,
        256
    );

    return bytesABase64(new Uint8Array(bits));
}

async function crearRegistroUsuario({
    nombre,
    nombreUsuario,
    contrasena,
    rol = ROL_NORMAL,
    operarioId = null
}) {
    const usuarioNormalizado = normalizarNombreUsuario(nombreUsuario);

    if (!validarNombreUsuario(usuarioNormalizado)) {
        throw new Error(
            "El usuario debe tener entre 3 y 30 caracteres y usar solo letras, números, punto, guion o guion bajo."
        );
    }

    if (!nombreUsuarioDisponible(usuarioNormalizado)) {
        throw new Error("Ese nombre de usuario ya está registrado.");
    }

    if (contrasena.length < 8) {
        throw new Error("La contraseña debe tener al menos 8 caracteres.");
    }

    if (![ROL_ADMINISTRADOR, ROL_NORMAL].includes(rol)) {
        throw new Error("El rol seleccionado no es válido.");
    }

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltBase64 = bytesABase64(salt);
    const hashClave = await derivarClave(contrasena, saltBase64);

    return {
        id: generarId(),
        nombre,
        nombreUsuario: usuarioNormalizado,
        hashClave,
        salt: saltBase64,
        rol,
        operarioId,
        activo: true,
        fechaRegistro: new Date().toISOString()
    };
}

async function autenticarUsuario(nombreUsuario, contrasena) {
    const usuarioNormalizado = normalizarNombreUsuario(nombreUsuario);
    const usuario = obtenerUsuarios().find((item) => {
        return item.nombreUsuario === usuarioNormalizado;
    });

    if (!usuario || !usuario.activo) {
        return null;
    }

    const hashIngresado = await derivarClave(
        contrasena,
        usuario.salt
    );

    return hashIngresado === usuario.hashClave ? usuario : null;
}

function obtenerUsuarioActual() {
    const sesion = obtenerSesionGuardada();

    if (!sesion) {
        return null;
    }

    const usuario = obtenerUsuarios().find((item) => {
        return item.id === sesion.usuarioId && item.activo;
    });

    if (!usuario) {
        borrarSesion();
        return null;
    }

    return usuario;
}

function esAdministrador() {
    const usuario = obtenerUsuarioActual();
    return Boolean(usuario && usuario.rol === ROL_ADMINISTRADOR);
}

async function inicializarAutenticacion() {
    const formularioInicial = document.getElementById(
        "form-configuracion-inicial"
    );
    const formularioLogin = document.getElementById("form-login");
    const botonCerrarSesion = document.getElementById("cerrar-sesion");

    formularioInicial.addEventListener(
        "submit",
        registrarAdministradorInicial
    );
    formularioLogin.addEventListener("submit", iniciarSesion);
    botonCerrarSesion.addEventListener("click", cerrarSesion);

    const usuarioActual = obtenerUsuarioActual();

    if (usuarioActual) {
        mostrarAplicacion(usuarioActual);
        return;
    }

    mostrarPantallaAutenticacion();
}

function mostrarPantallaAutenticacion() {
    const hayUsuarios = obtenerUsuarios().length > 0;
    const pantalla = document.getElementById("pantalla-autenticacion");
    const aplicacion = document.getElementById("aplicacion");
    const configuracion = document.getElementById(
        "configuracion-inicial"
    );
    const login = document.getElementById("inicio-sesion");

    aplicacion.hidden = true;
    pantalla.hidden = false;
    configuracion.hidden = hayUsuarios;
    login.hidden = !hayUsuarios;

    document.getElementById("mensaje-login").textContent = "";
}

function mostrarAplicacion(usuario) {
    document.getElementById("pantalla-autenticacion").hidden = true;
    document.getElementById("aplicacion").hidden = false;
    document.getElementById("usuario-sesion").textContent = usuario.nombre;
    document.getElementById("rol-sesion").textContent =
        usuario.rol === ROL_ADMINISTRADOR
            ? "Administrador"
            : "Usuario";

    iniciarAplicacion();
}

async function registrarAdministradorInicial(evento) {
    evento.preventDefault();

    const nombre = document.getElementById("nombre-admin").value.trim();
    const nombreUsuario = document
        .getElementById("usuario-admin")
        .value
        .trim();
    const contrasena = document.getElementById("clave-admin").value;
    const confirmacion = document.getElementById(
        "confirmar-clave-admin"
    ).value;

    if (obtenerUsuarios().length > 0) {
        mostrarPantallaAutenticacion();
        return;
    }

    if (contrasena !== confirmacion) {
        mostrarMensajeAutenticacion(
            "mensaje-configuracion",
            "Las contraseñas no coinciden.",
            "error"
        );
        return;
    }

    try {
        const administrador = await crearRegistroUsuario({
            nombre,
            nombreUsuario,
            contrasena,
            rol: ROL_ADMINISTRADOR
        });

        if (!guardarUsuarios([administrador])) {
            throw new Error("No fue posible guardar el administrador.");
        }

        guardarSesion(administrador.id);
        evento.target.reset();
        mostrarAplicacion(administrador);
    } catch (error) {
        mostrarMensajeAutenticacion(
            "mensaje-configuracion",
            error.message,
            "error"
        );
    }
}

async function iniciarSesion(evento) {
    evento.preventDefault();

    const boton = evento.target.querySelector("button[type='submit']");
    const nombreUsuario = document
        .getElementById("usuario-login")
        .value;
    const contrasena = document.getElementById("clave-login").value;

    boton.disabled = true;

    try {
        const usuario = await autenticarUsuario(
            nombreUsuario,
            contrasena
        );

        if (!usuario) {
            mostrarMensajeAutenticacion(
                "mensaje-login",
                "Usuario o contraseña incorrectos.",
                "error"
            );
            return;
        }

        guardarSesion(usuario.id);
        evento.target.reset();
        mostrarAplicacion(usuario);
    } catch (error) {
        console.error(error);
        mostrarMensajeAutenticacion(
            "mensaje-login",
            "No fue posible iniciar sesión.",
            "error"
        );
    } finally {
        boton.disabled = false;
    }
}

function cerrarSesion() {
    borrarSesion();
    document.getElementById("form-login").reset();
    document.getElementById("contenido").innerHTML = "";
    mostrarPantallaAutenticacion();
}

function mostrarMensajeAutenticacion(id, texto, tipo) {
    const mensaje = document.getElementById(id);
    mensaje.textContent = texto;
    mensaje.className = `mensaje ${tipo}`;
}
