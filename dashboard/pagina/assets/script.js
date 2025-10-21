const toggleButtons = document.querySelectorAll('.toggle-button');
const descriptions = document.querySelectorAll('.descripcion');

toggleButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
        const description = descriptions[index];
        const isOpen = description.style.display === 'block';

        // Ocultar todas las descripciones
        descriptions.forEach((desc) => {
            desc.style.display = 'none';
        });

        // Si la descripción está cerrada, ábrela; de lo contrario, déjala cerrada
        if (!isOpen) {
            description.style.display = 'block';
        }
    });
});
