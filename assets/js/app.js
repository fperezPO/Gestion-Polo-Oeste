let eventosAplicacionConfigurados = false;

document.addEventListener("DOMContentLoaded", () => {
    inicializarAutenticacion();
});

function iniciarAplicacion() {
    aplicarPermisosNavegacion();

    if (!eventosAplicacionConfigurados) {
        const botones = document.querySelectorAll("[data-page]");

        botones.forEach((boton) => {
            boton.addEventListener("click", () => {
                cargarPagina(boton.dataset.page);
            });
        });

        eventosAplicacionConfigurados = true;
    }

    cargarPagina("inicio");
}

function aplicarPermisosNavegacion() {
    document.querySelectorAll("[data-admin-only='true']")
        .forEach((elemento) => {
            elemento.hidden = !esAdministrador();
        });
}
