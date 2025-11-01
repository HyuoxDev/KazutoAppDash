const mongoose = require('mongoose');

const TicketSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  username: { type: String, required: true },
  userAvatar: { type: String },
  subject: { type: String, required: true },
  messages: [{
    userId: String,
    username: String,
    avatar: String,
    message: String,
    isAdmin: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now }
  }],
  closed: { type: Boolean, default: false },
  closedAt: Date,
  closedBy: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Ticket', TicketSchema);
