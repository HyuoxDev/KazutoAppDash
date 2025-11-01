const mongoose = require('mongoose');

const blacklistSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
    },
    reason: {
        type: String,
        required: true,
    },
    guildId: {
        type: String,
        required: true,
    },
    moderatorId: { // Nuevo campo
        type: String,
        required: true,
    },
});

module.exports = mongoose.model('Blacklistusers', blacklistSchema);
