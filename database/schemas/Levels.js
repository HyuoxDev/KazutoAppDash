const mongoose = require("mongoose");

const levelSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  level: { type: Number, default: 1 },
  xp: { type: Number, default: 0 },
  lastesttDailyy: {type: Number}
});

module.exports = mongoose.model("levelSchema", levelSchema);