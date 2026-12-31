import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import {
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  createNumberedIcon,
  formatKm,
  hasCoordinates,
  pathLengthKm
} from '../../utils/transportMapUtils';

function FitBounds({ positions, fitKey }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    if (positions.length > 1) {
      map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 15);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);

  return null;
}

// Map of one route. When a boarding and destination stop are chosen, that part of the
// route is drawn thick and the boarding (A) and destination (B) stops are highlighted.
//   sequence = the "sequence" list of the route details API
//   fromKey / toKey = keys of the chosen boarding and destination entries (optional)
export default function TripRouteMap({ sequence = [], fromKey = null, toKey = null, color = '#2563EB' }) {
  const fromIndex = fromKey ? sequence.findIndex((entry) => entry.key === fromKey) : -1;
  const toIndex = toKey ? sequence.findIndex((entry) => entry.key === toKey) : -1;
  const hasSelection = fromIndex !== -1 && toIndex !== -1 && toIndex > fromIndex;

  const mapped = useMemo(
    () => sequence.map((entry, index) => ({ entry, index })).filter(({ entry }) => hasCoordinates(entry)),
    [sequence]
  );

  const toPosition = ({ entry }) => [entry.location.latitude, entry.location.longitude];
  const allPositions = useMemo(() => mapped.map(toPosition), [mapped]);
  const segmentPositions = useMemo(
    () =>
      hasSelection
        ? mapped.filter(({ index }) => index >= fromIndex && index <= toIndex).map(toPosition)
        : [],
    [mapped, hasSelection, fromIndex, toIndex]
  );

  if (mapped.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
        <MapPin className="w-6 h-6 text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-500">The map location of this route&apos;s stops has not been added yet.</p>
      </div>
    );
  }

  const fitPositions = segmentPositions.length > 0 ? segmentPositions : allPositions;
  const fitKey = `${fromKey}_${toKey}_${mapped.length}`;
  const segmentKm = segmentPositions.length > 1 ? pathLengthKm(segmentPositions) : null;
  const hiddenCount = sequence.length - mapped.length;

  const markerFor = ({ entry, index }) => {
    if (hasSelection && index === fromIndex) return { label: 'A', color: '#16A34A', role: 'Boarding stop' };
    if (hasSelection && index === toIndex) return { label: 'B', color: '#DC2626', role: 'Destination stop' };
    const inSegment = hasSelection && index > fromIndex && index < toIndex;
    return {
      label: entry.position,
      color: hasSelection ? (inSegment ? color : '#94A3B8') : color,
      role: inSegment ? 'Stop on your trip' : ''
    };
  };

  return (
    <div>
      <div className="relative isolate h-72 sm:h-96 rounded-xl overflow-hidden border border-slate-200">
        <MapContainer center={allPositions[0]} zoom={13} scrollWheelZoom={false} className="w-full h-full">
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          <FitBounds positions={fitPositions} fitKey={fitKey} />

          {allPositions.length > 1 && (
            <Polyline
              positions={allPositions}
              pathOptions={{
                color: hasSelection ? '#94A3B8' : color,
                weight: hasSelection ? 3 : 4,
                opacity: hasSelection ? 0.6 : 0.85,
                dashArray: hasSelection ? '6 8' : undefined
              }}
            />
          )}
          {segmentPositions.length > 1 && (
            <Polyline positions={segmentPositions} pathOptions={{ color, weight: 6, opacity: 0.95 }} />
          )}

          {mapped.map((item) => {
            const marker = markerFor(item);
            return (
              <Marker
                key={item.entry.key}
                position={toPosition(item)}
                icon={createNumberedIcon(marker.label, marker.color)}
              >
                <Popup>
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm text-[#1E293B]">
                      {item.entry.position}. {item.entry.name}
                    </p>
                    {marker.role && <p className="text-xs font-semibold text-[#2563EB]">{marker.role}</p>}
                    {item.entry.area && <p className="text-xs text-slate-500">{item.entry.area}</p>}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <p className="text-xs text-slate-500 mt-2">
        {hasSelection
          ? 'The thick line is your trip: A is where you board and B is where you get off. '
          : 'The line joins the stops in order. '}
        It is not the exact road path.
        {segmentKm !== null && ` Straight-line length of your trip: about ${formatKm(segmentKm)}.`}
        {hiddenCount > 0 &&
          ` ${hiddenCount} stop${hiddenCount === 1 ? ' has' : 's have'} no map location and ${
            hiddenCount === 1 ? 'is' : 'are'
          } not shown.`}
      </p>
    </div>
  );
}