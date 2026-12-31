import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import Badge from '../common/Badge';
import {
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  ROUTE_TYPE_COLORS,
  createNumberedIcon,
  formatKm,
  pathLengthKm
} from '../../utils/transportMapUtils';
import { TYPE_LABELS, formatDuration } from '../../services/transportService';

const toPositions = (route) =>
  route.stops.map((stop) => [stop.location.latitude, stop.location.longitude]);

// Zooms the map to the given points whenever "fitKey" changes
function FitBounds({ positions, fitKey }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 15);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);

  return null;
}

// Map of all routes. Click a line to see how far that route goes.
// routes = items from /transport/map (each has a "stops" list with map locations).
export default function TransportOverviewMap({ routes, selectedId, onSelect }) {
  const drawable = useMemo(() => routes.filter((route) => route.stops.length >= 1), [routes]);
  const selected = drawable.find((route) => route._id === selectedId) || null;
  const notMappedCount = routes.length - drawable.length;

  const fitPositions = useMemo(() => {
    if (selected) return toPositions(selected);
    return drawable.flatMap(toPositions);
  }, [selected, drawable]);

  const fitKey = `${selected ? selected._id : 'all'}_${drawable.map((route) => route._id).join(',')}`;

  const countByType = routes.reduce((acc, route) => {
    acc[route.transportType] = (acc[route.transportType] || 0) + 1;
    return acc;
  }, {});

  if (drawable.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
        None of these routes has a map location yet, so they cannot be shown on the map.
      </div>
    );
  }

  const selectedPositions = selected ? toPositions(selected) : [];
  const selectedColor = selected ? ROUTE_TYPE_COLORS[selected.transportType] : '#2563EB';
  const lengthKm = selectedPositions.length > 1 ? pathLengthKm(selectedPositions) : null;
  const firstStop = selected?.stops[0];
  const lastStop = selected?.stops[selected.stops.length - 1];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2 text-xs text-slate-600">
        {Object.entries(ROUTE_TYPE_COLORS).map(([type, color]) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 h-1.5 rounded-full" style={{ background: color }} />
            {TYPE_LABELS[type]} ({countByType[type] || 0})
          </span>
        ))}
      </div>

      <div className="relative isolate h-80 sm:h-[28rem] rounded-xl overflow-hidden border border-slate-200">
        <MapContainer
          center={[23.6238, 90.5]}
          zoom={12}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          <FitBounds positions={fitPositions} fitKey={fitKey} />

          {drawable.map((route) => {
            const color = ROUTE_TYPE_COLORS[route.transportType] || '#2563EB';
            const positions = toPositions(route);
            const isSelected = route._id === selectedId;
            const dimmed = Boolean(selectedId) && !isSelected;

            if (positions.length < 2) {
              return (
                <CircleMarker
                  key={route._id}
                  center={positions[0]}
                  radius={7}
                  pathOptions={{ color, fillColor: color, fillOpacity: dimmed ? 0.3 : 0.9 }}
                  eventHandlers={{ click: () => onSelect(route._id) }}
                >
                  <Tooltip>{route.name}</Tooltip>
                </CircleMarker>
              );
            }

            return (
              <Polyline
                key={route._id}
                positions={positions}
                pathOptions={{
                  color,
                  weight: isSelected ? 7 : 4,
                  opacity: dimmed ? 0.25 : isSelected ? 1 : 0.75
                }}
                eventHandlers={{ click: () => onSelect(route._id) }}
              >
                <Tooltip sticky>{route.name}</Tooltip>
              </Polyline>
            );
          })}

          {selected &&
            selected.stops.map((stop, index) => (
              <Marker
                key={stop._id}
                position={[stop.location.latitude, stop.location.longitude]}
                icon={createNumberedIcon(
                  stop.order,
                  index === 0 ? selectedColor : index === selected.stops.length - 1 ? '#16A34A' : '#64748B'
                )}
              >
                <Popup>
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm text-[#1E293B]">
                      {stop.order}. {stop.name}
                    </p>
                    {stop.area && <p className="text-xs text-slate-500">{stop.area}</p>}
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>
      </div>

      {selected ? (
        <div className="mt-3 bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="blue">{TYPE_LABELS[selected.transportType]}</Badge>
                {selected.operator && <span className="text-xs text-slate-500">{selected.operator}</span>}
              </div>
              <h3 className="font-bold text-[#1E293B]">{selected.name}</h3>
              <p className="text-sm text-slate-600">
                {selected.departureLocation} → {selected.arrivalLocation}
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <Link to={`/transport/${selected._id}`} className="font-semibold text-[#2563EB] hover:underline">
                Full details →
              </Link>
              <button
                type="button"
                onClick={() => onSelect(null)}
                className="text-slate-500 hover:underline cursor-pointer"
              >
                Show all routes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-sm">
            <div className="bg-slate-50 rounded-lg p-2.5">
              <span className="text-xs text-slate-400 block">Goes up to</span>
              <span className="font-semibold text-[#1E293B]">{lastStop?.name}</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5">
              <span className="text-xs text-slate-400 block">Stops on map</span>
              <span className="font-semibold text-[#1E293B]">{selected.stops.length}</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5">
              <span className="text-xs text-slate-400 block">Approx. distance</span>
              <span className="font-semibold text-[#1E293B]">
                {lengthKm !== null ? `≈ ${formatKm(lengthKm)}` : '—'}
              </span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5">
              <span className="text-xs text-slate-400 block">Journey time</span>
              <span className="font-semibold text-[#1E293B]">
                {formatDuration(selected.estimatedDurationMinutes) || 'Not listed'}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-2">
            Map starts at {firstStop?.name} and ends at {lastStop?.name}. The distance is the straight-line
            length between the stops, so the real road distance is longer.
          </p>
        </div>
      ) : (
        <p className="text-xs text-slate-500 mt-2">
          Tap a coloured line on the map, or press &quot;Show on map&quot; on a route card, to see how far that
          route goes.
        </p>
      )}

      {notMappedCount > 0 && (
        <p className="text-xs text-slate-400 mt-1">
          {notMappedCount} route{notMappedCount === 1 ? ' has' : 's have'} no map location yet and
          {notMappedCount === 1 ? ' is' : ' are'} not shown on the map.
        </p>
      )}
    </div>
  );
}