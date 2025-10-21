const mongoose = require("mongoose");

const CreateUser = mongoose.Schema({
    Id: { type: String, required: true },
    isPremium: { type: Boolean, default: false },
    acceptedTerms: { type: Boolean, default: false },
    premium: {
        redeemedBy: { type: [String], default: [] }, // Ahora es un array de IDs
        redeemedAt: { type: Number, default: 0 }, //
        expiresAt: { type: Number, default: 0 }, // Similar para `expiresAt`, 0 si no tiene fecha
        plan: { type: String, default: null },
        pendingPlans: [{
            plan: String,
            duration: Number,
            redeemedAt: Number,
            redeemedBy: { type: [String], default: [] },
        }]
    },
    status: {
        isBanned: { type: Boolean, default: false },
        bannedBy: { type: String, default: null },
        bannedAt: { type: Date, default: null },
    },
});

module.exports = mongoose.model("UserNew1", CreateUser);