const mongoose = require('mongoose');

const ButtonSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  position: {
    type: Number,
    required: true
  },
  visible: {
    type: Boolean,
    default: true
  }
});

const PlayerSettingsSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  buttons: [ButtonSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Actualizar la fecha de modificación antes de guardar
PlayerSettingsSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('PlayerSettings', PlayerSettingsSchema);