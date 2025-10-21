function showSection(sectionId) {
    console.log('Mostrando sección:', sectionId);  // Nueva línea de depuración

    // Ocultar todas las secciones de contenido
    const contents = document.querySelectorAll('.content');
    contents.forEach(content => {
        content.classList.add('hidden');
    });

    // Mostrar la sección de contenido correspondiente al ID especificado
    const section = document.getElementById(sectionId);
    if (section) {  // Comprobar si la sección existe
        section.classList.remove('hidden');
    } else {
        console.error('No se encontró la sección:', sectionId);  // Mensaje de error si la sección no existe
    }
}

// Función para cambiar de página
function changePage(page) {
    // Hacer una solicitud AJAX para obtener las listas de reproducción de la página seleccionada
    fetch(`/user/<%= userData.Id %>?page=${page}`)
        .then(response => response.text())
        .then(html => {
            // Reemplazar el contenido de la lista de reproducción y la paginación
            const parser = new DOMParser();
            const newDocument = parser.parseFromString(html, 'text/html');
            const newPlaylist = newDocument.querySelector('.playlist');
            const newPagination = newDocument.querySelector('.pagination');
            const oldPlaylist = document.querySelector('.playlist');
            const oldPagination = document.querySelector('.pagination');
            oldPlaylist.parentNode.replaceChild(newPlaylist, oldPlaylist);
            oldPagination.parentNode.replaceChild(newPagination, oldPagination);
            
            // Volver a adjuntar eventos de clic a los contenedores de lista de reproducción
            newPlaylist.querySelectorAll('.playlist-item').forEach(item => {
                item.addEventListener('click', () => {
                    const content = item.querySelector('.playlist-content');
                    const button = item.querySelector('.toggle-button');
                    // Mostrar u ocultar el contenido de la lista de reproducción
                    content.style.display = content.style.display === 'none' ? 'block' : 'none';
                });
            });
        })
        .catch(error => console.error('Error al cambiar de página:', error));
}
