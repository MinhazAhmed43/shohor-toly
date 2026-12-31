import { useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';

export default function ImageUpload({ onUploaded }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Photo must be smaller than 3 MB');
    } else {
      setBusy(true);
      try {
        const { url } = await apiClient.post('/uploads', file, { headers: { 'Content-Type': file.type } });
        onUploaded(url);
        toast.success('Photo uploaded');
      } catch (err) {
        toast.error(err.message);
      }
      setBusy(false);
    }
    input.value = '';
  };
  return (
    <span className="block text-xs text-slate-600 py-1">
      <input type="file" aria-label="Upload photo" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={pick} />
      {busy && ' Uploading...'}
    </span>
  );
}