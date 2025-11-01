// settings/models/MusicPanel.js
const mongoose = require("mongoose");

const MusicPanelSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true, index: true },
  channelId: { type: String, required: true },
  messageId: { type: String, default: null }, // mensaje “panel” a editar
  enabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("MusicPanel", MusicPanelSchema);
