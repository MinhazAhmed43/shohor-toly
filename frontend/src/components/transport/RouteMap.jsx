import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  DEFAULT_MAP_CENTER,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  createNumberedIcon,
  formatKm,
  hasCoordinates,
  pathLengthKm
} from '../../utils/transportMapUtils';

// Zooms the map so every stop is visible
function FitBounds({ positions }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    if (positions.length > 1) {
      map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 15);
    }
  }, [positions, map]);

  return null;
}

// Shows one route on the map: numbered stops joined by a line.
// stops = [{ _id, order, name, area, location: { latitude, longitude } }]
export default function RouteMap({ stops = [], color = '#2563EB' }) {
  const mappedStops = useMemo(() => stops.filter((stop) => hasCoordinates(stop)), [stops]);

  const positions = useMemo(
    () => mappedStops.map((stop) => [Number(stop.location.latitude), Number(stop.location.longitude)]),
    [mappedStops]
  );

  if (mappedStops.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-xs text-slate-500">
        No stop on this route has a map location yet.
      </div>
    );
  }

  const lengthKm = positions.length > 1 ? pathLengthKm(positions) : null;
  const skipped = stops.length - mappedStops.length;

  return (
    <div>
      <div className="relative isolate h-64 sm:h-72 rounded-xl overflow-hidden border border-slate-200">
        <MapContainer
          center={positions[0] || [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng]}
          zoom={13}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          <FitBounds positions={positions} />

          {positions.length > 1 && <Polyline positions={positions} pathOptions={{ color, weight: 4, opacity: 0.85 }} />}

          {mappedStops.map((stop, index) => (
            <Marker
              key={stop._id ?? index}
              position={[Number(stop.location.latitude), Number(stop.location.longitude)]}
              icon={createNumberedIcon(stop.order ?? index + 1, color)}
            >
              <Popup>
                <p className="font-semibold">{stop.name || `Stop ${stop.order ?? index + 1}`}</p>
                {stop.area && <p className="text-xs text-slate-500">{stop.area}</p>}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <p className="mt-1.5 text-xs text-slate-500">
        {lengthKm !== null && <>Straight-line length: {formatKm(lengthKm)}. </>}
        {skipped > 0 && <>{skipped} stop(s) not shown because they have no map location.</>}
      </p>
    </div>
  );
}
