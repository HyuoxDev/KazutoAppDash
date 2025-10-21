const mongoose = require('mongoose');

const TransactionSchema = mongoose.Schema({
    userId: { type: String, required: true },
    paymentId: { type: String, required: true },
    plan: { type: String, required: true },
    code: { type: String, required: true },
    duration: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    payerEmail: { type: String, required: true },
    status: { type: String, required: true },
    rawIpnData: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', TransactionSchema);