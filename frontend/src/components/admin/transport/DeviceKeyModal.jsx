import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';

// Shows a device key ONE time. The page does not keep it after this window is closed.
export default function DeviceKeyModal({ deviceKey, vehicleCode, onClose }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(deviceKey);
      setCopied(true);
      toast.success('Device key copied.');
    } catch {
      toast.error('Could not copy. Select the key and copy it by hand.');
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Device key">
      <div className="space-y-4 text-sm">
        <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 font-semibold">
          Copy this key now. It is shown only once and cannot be viewed again. If you lose it, create a new key.
        </p>

        <div>
          <p className="text-xs text-slate-500 mb-1">Vehicle: {vehicleCode}</p>
          <textarea
            readOnly
            rows={3}
            value={deviceKey}
            onFocus={(event) => event.target.select()}
            className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 bg-slate-50 break-all"
            aria-label="Device key"
          />
          <Button size="sm" className="mt-2" onClick={copy}>
            {copied ? 'Copied' : 'Copy key'}
          </Button>
        </div>

        <div className="text-xs text-slate-600 space-y-1.5">
          <p className="font-semibold text-[#1E293B]">How the GPS device uses it</p>
          <p>
            Send a POST request to <code className="bg-slate-100 px-1 rounded">/api/transport/tracking/gps</code> with the
            header <code className="bg-slate-100 px-1 rounded">X-Device-Key</code> set to this key and a JSON body:
          </p>
          <pre className="bg-slate-100 rounded-lg p-2.5 overflow-x-auto text-[11px] leading-relaxed">{`{
  "latitude": LATITUDE,
  "longitude": LONGITUDE,
  "speedKmh": 30,
  "heading": 90,
  "recordedAt": "2026-12-14T10:00:00Z"
}`}</pre>
          <p>Keep the key secret. Never put it in a web page or share it. Anyone with the key can send positions for this vehicle.</p>
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose}>I have copied it</Button>
        </div>
      </div>
    </Modal>
  );
}