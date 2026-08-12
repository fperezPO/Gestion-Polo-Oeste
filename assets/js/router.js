const PAGINAS_SOLO_ADMINISTRADOR = ["usuarios"];

async function cargarPagina(pagina) {
    const contenedor = document.getElementById("contenido");
    const usuario = obtenerUsuarioActual();

    if (!usuario) {
        mostrarPantallaAutenticacion();
        return;
    }

    if (
        PAGINAS_SOLO_ADMINISTRADOR.includes(pagina) &&
        !esAdministrador()
    ) {
        pagina = "inicio";
    }

    try {
        const respuesta = await fetch(
            `pages/${pagina}.html?v=20260809-3`,
            { cache: "no-store" }
        );

        if (!respuesta.ok) {
            throw new Error(`No se pudo cargar pages/${pagina}.html`);
        }

        contenedor.innerHTML = await respuesta.text();

        document.querySelectorAll("[data-page]").forEach((boton) => {
            boton.classList.toggle(
                "activo",
                boton.dataset.page === pagina
            );
        });

        if (typeof inicializarPagina === "function") {
            inicializarPagina(pagina);
        }
    } catch (error) {
        contenedor.innerHTML = `
            <section class="pagina">
                <h2>Error</h2>
                <p>No fue posible cargar la página.</p>
            </section>
        `;

        console.error(error);
    }
}
