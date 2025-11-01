// settings/models/Levels.js
const mongoose = require("mongoose");

const levelSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  level: { type: Number, default: 1 },
  xp: { type: Number, default: 0 },
  lastesttDailyy: { type: Number },
  
  // Sistema de reputación
  reputation: { type: Number, default: 0 },
  
  // Cooldowns de reputación: Map userId -> timestamp
  reputationCooldowns: {
    type: Map,
    of: Number,
    default: new Map()
  },
  
  // Historial de reputación recibida
  reputationHistory: [{
    fromUserId: String,
    amount: Number,
    reason: String,
    timestamp: { type: Date, default: Date.now }
  }]
});

// Exportar verificando si ya existe
module.exports = mongoose.models.levelSchema || mongoose.model("levelSchema", levelSchema);
