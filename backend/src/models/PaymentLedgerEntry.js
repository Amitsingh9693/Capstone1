const mongoose = require('mongoose');

const paymentLedgerEntrySchema = new mongoose.Schema({
  paymentRecordId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PaymentRecord',
    required: true
  },
  procurementRecordId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProcurementRecord',
    required: true
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  centreId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProcurementCentre',
    required: true
  },
  entryType: {
    type: String,
    enum: [
      'GROSS_PROCUREMENT_CREDIT',
      'QUALITY_DEDUCTION',
      'AMENDMENT_ADJUSTMENT',
      'PAYOUT_INITIATED',
      'PAYOUT_DISBURSED',
      'PAYOUT_FAILED',
      'PAYOUT_RETRY'
    ],
    required: true
  },
  direction: {
    type: String,
    enum: ['CREDIT', 'DEBIT', 'INFO'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  signedAmount: {
    type: Number,
    required: true
  },
  balanceAfter: {
    type: Number,
    required: true
  },
  reference: {
    type: String,
    required: true
  },
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  actorRole: {
    type: String,
    default: 'SYSTEM'
  },
  note: {
    type: String
  },
  metadata: {
    type: Object
  }
}, { timestamps: { createdAt: true, updatedAt: false } });

paymentLedgerEntrySchema.index({ paymentRecordId: 1, createdAt: 1 });
paymentLedgerEntrySchema.index({ farmerId: 1, createdAt: -1 });
paymentLedgerEntrySchema.index({ centreId: 1, createdAt: -1 });

// Enforce append-only immutability at the ODM layer
const blockMutation = function () {
  throw new Error('PaymentLedgerEntry is append-only and immutable.');
};

paymentLedgerEntrySchema.pre('updateOne', blockMutation);
paymentLedgerEntrySchema.pre('updateMany', blockMutation);
paymentLedgerEntrySchema.pre('findOneAndUpdate', blockMutation);
paymentLedgerEntrySchema.pre('findOneAndDelete', blockMutation);
paymentLedgerEntrySchema.pre('deleteOne', blockMutation);
paymentLedgerEntrySchema.pre('deleteMany', blockMutation);

module.exports = mongoose.model('PaymentLedgerEntry', paymentLedgerEntrySchema);
