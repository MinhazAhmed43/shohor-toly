import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import {
  DEFAULT_MAP_CENTER,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  createNumberedIcon,
  createPickerIcon
} from '../../../utils/transportMapUtils';

const toNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

// Listens for clicks on the map and sends the clicked point to the parent
function ClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      const lat = Number(event.latlng.lat.toFixed(6));
      const lng = Number(event.latlng.lng.toFixed(6));
      onPick(lat, lng);
    }
  });
  return null;
}

// The map is inside a modal, so Leaflet needs to re-measure its size after it opens
function FixSize() {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

// Map where the user clicks to choose a place.
// latitude / longitude = the currently chosen place ('' when nothing is chosen)
// otherStops = other stops already placed [{ _id, order, location: { latitude, longitude } }]
// onPick(lat, lng) = called when the user clicks on the map
export default function LocationPickerMap({ latitude, longitude, otherStops = [], onPick }) {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);
  const hasPoint = lat !== null && lng !== null;

  const firstOther = otherStops[0]?.location;
  const center = hasPoint
    ? [lat, lng]
    : firstOther
    ? [firstOther.latitude, firstOther.longitude]
    : [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng];

  return (
    <div className="relative isolate h-72 sm:h-80 rounded-xl overflow-hidden border border-slate-200">
      <MapContainer center={center} zoom={hasPoint ? 15 : 13} scrollWheelZoom className="w-full h-full">
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
        <FixSize />
        <ClickHandler onPick={onPick} />

        {otherStops.map((stop) => (
          <Marker
            key={stop._id}
            position={[stop.location.latitude, stop.location.longitude]}
            icon={createNumberedIcon(stop.order, '#94A3B8')}
            interactive={false}
          />
        ))}

        {hasPoint && <Marker position={[lat, lng]} icon={createPickerIcon()} />}
      </MapContainer>
    </div>
  );
}