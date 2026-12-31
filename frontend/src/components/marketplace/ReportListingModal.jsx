import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { label } from './ListingCard';
import { reportListing } from '../../services/marketplaceService';

const REASONS = ['fake_listing', 'fraud_seller', 'misleading_price', 'inappropriate_image', 'spam', 'prohibited', 'other'];
const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';

export default function ReportListingModal({ id, isOpen, onClose }) {
  const [form, setForm] = useState({ reason: 'fake_listing', details: '' });
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await reportListing(id, form);
      toast.success('Report sent');
      onClose();
    } catch (e) {
      toast.error(e.message);
    }
    setBusy(false);
  };
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report listing">
      <div className="space-y-3">
        <select aria-label="Reason" className={input} value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}>
          {REASONS.map((r) => <option key={r} value={r}>{label(r)}</option>)}
        </select>
        <textarea aria-label="Details" placeholder="Details (optional)" rows="4" maxLength="1000" className={input}
          value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
        <Button disabled={busy} onClick={send}>Send report</Button>
      </div>
    </Modal>
  );
}