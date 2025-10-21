const mongoose = require('mongoose');

const PostulacionSchema = new mongoose.Schema({
    userID: String,  // La ID del usuario de Discord
    rolSeleccionado: String,  // Rol seleccionado (Soporte, Mod Jr, Mod)
    fechaPostulacion: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Postulacion', PostulacionSchema);
