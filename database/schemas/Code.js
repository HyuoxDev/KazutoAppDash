const mongoose = require("mongoose");

const CreateCode = mongoose.Schema({
    code: { type: String, required: true }, // Código premium único
    plan: { type: String, required: true }, // Nivel del plan (bronze, silver, gold)
    duration: { type: String, required: true }, // Duración (minutely, daily, weekly, monthly, yearly, lifetime)
    createdAt: { type: Date, default: Date.now }, // Fecha de creación del código
});

module.exports = mongoose.model("CodeLevels", CreateCode);
