import mongoose from 'mongoose';

const { Schema } = mongoose;
const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

export const ADMIN_ACTIONS = ['promote_main', 'remove_main', 'assign_local', 'move_local', 'remove_local'];

// History of every admin change. Entries are only added, never edited.
const schema = new Schema(
  {
    actor: userRef,
    target: userRef,
    action: { type: String, enum: ADMIN_ACTIONS, required: true },
    neighborhood: { type: Schema.Types.ObjectId, ref: 'Neighborhood', default: null },
    fromNeighborhood: { type: Schema.Types.ObjectId, ref: 'Neighborhood', default: null },
    fromRole: { type: String, default: '' },
    toRole: { type: String, default: '' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ createdAt: -1 });

export const AdminAuditLog = mongoose.models.AdminAuditLog || mongoose.model('AdminAuditLog', schema);