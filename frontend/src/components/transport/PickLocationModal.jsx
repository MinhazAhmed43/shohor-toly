import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import LocationPickerMap from '../admin/transport/LocationPickerMap';

// Lets a user choose a place on the map.
// otherPoints = the other stops already placed on the map (shown as grey numbers).
export default function PickLocationModal({ title, latitude, longitude, otherPoints = [], onSave, onClose }) {
  const [lat, setLat] = useState(latitude);
  const [lng, setLng] = useState(longitude);

  const hasPoint = lat !== '' && lng !== '' && lat !== null && lng !== null;

  return (
    <Modal isOpen onClose={onClose} title={title}>
      <div className="space-y-3">
        <LocationPickerMap
          latitude={lat}
          longitude={lng}
          otherStops={otherPoints}
          onPick={(newLat, newLng) => {
            setLat(newLat);
            setLng(newLng);
          }}
        />
        <p className="text-xs text-slate-500">
          {hasPoint ? `Selected: ${lat}, ${lng}` : 'No place selected yet. Click on the map.'}
        </p>
        <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setLat('');
              setLng('');
            }}
            className="text-xs text-red-600 hover:underline cursor-pointer"
          >
            Remove location
          </button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                onSave(lat, lng);
                onClose();
              }}
            >
              Use this location
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}