const mongoose = require("mongoose");

const supportIds = [
    "631510830332248095", 
    "894309600029999104" 
];

const ticketSchema = new mongoose.Schema({
    userId: { type: String, required: true }, // ID del usuario que crea el ticket
    message: { type: String, required: true }, // Mensaje del ticket
    createdAt: { type: Date, default: Date.now }, // Fecha de creación
    closed: { type: Boolean, default: false }, // Estado del ticket
    chat: [{ username: String, message: String, timestamp: { type: Date, default: Date.now } }], // Array para almacenar los mensajes del chat
    supportIds: { type: [String], default: supportIds } // Array para almacenar las IDs de soporte, con valores por defecto
});

const Ticket = mongoose.model("Ticket", ticketSchema);
module.exports = Ticket;
