import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { OSM_ATTRIBUTION, OSM_TILE_URL, createNumberedIcon, hasCoordinates } from '../../../utils/transportMapUtils';
import { formatAge, formatDhakaTime } from '../../../services/trackingService';

const LETTERS = { bus: 'B', train: 'T', launch: 'L' };

// Vehicle marker. A live GPS position is solid green. An old (last known) position is pale with a dashed ring.
function vehicleIcon(letter, isLive) {
  const html = isLive
    ? `<div style="width:34px;height:34px;border-radius:50%;background:#16A34A;border:3px solid #fff;color:#fff;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,.45)">${letter}</div>`
    : `<div style="width:34px;height:34px;border-radius:50%;background:#E2E8F0;border:3px dashed #64748B;color:#475569;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;opacity:.9">${letter}</div>`;
  return L.divIcon({ className: 'shohor-vehicle-pin', html, iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -18] });
}

// A stop an admin reported (blue square)
function reportedStopIcon(approaching) {
  const border = approaching ? 'dashed' : 'solid';
  return L.divIcon({
    className: 'shohor-reported-pin',
    html: `<div style="width:30px;height:30px;border-radius:8px;background:#2563EB;border:3px ${border} #fff;color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,.45)">&#10003;</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16]
  });
}

function FitBounds({ positions, fitKey }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (positions.length > 1) map.fitBounds(L.latLngBounds(positions), { padding: [40, 40], maxZoom: 16 });
    else if (positions.length === 1) map.setView(positions[0], 15);
    // The map moves only when the set of points or the selected vehicle changes, not at every refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

// Real information only: GPS positions, the stops admins reported, and the stops of the route.
// There is no route line (we have no road geometry) and nothing moves by itself.
//   items = [{ vehicle, status }] with the status already checked for age
export default function LiveRouteMap({ sequence = [], items, selectedVehicleId, now }) {
  const stopPoints = useMemo(
    () => sequence.filter(hasCoordinates).map((entry) => ({ entry, position: [entry.location.latitude, entry.location.longitude] })),
    [sequence]
  );

  const markers = useMemo(() => {
    const list = [];
    for (const { vehicle, status } of items) {
      if (status.gps) {
        list.push({
          kind: 'gps',
          id: `gps-${vehicle._id}`,
          vehicleId: vehicle._id,
          vehicle,
          status,
          position: [status.gps.latitude, status.gps.longitude],
          isLive: status.gps.isLive
        });
      }
      // A stop reported by an admin, shown only when that report is the headline of the status
      if (status.source === 'manual' && status.manual) {
        const approaching = status.manual.status === 'approaching_stop';
        const place = approaching ? status.nextStop : status.stop;
        const entry = place ? sequence.find((candidate) => candidate.key === place.key) : null;
        if (entry && hasCoordinates(entry)) {
          list.push({
            kind: 'manual',
            id: `manual-${vehicle._id}`,
            vehicleId: vehicle._id,
            vehicle,
            status,
            position: [entry.location.latitude, entry.location.longitude],
            approaching,
            stopName: place.name
          });
        }
      }
    }
    return list;
  }, [items, sequence]);

  const fitPositions = useMemo(() => {
    const selected = markers.filter((marker) => marker.vehicleId === selectedVehicleId);
    if (selected.length > 0) return selected.map((marker) => marker.position);
    return [...stopPoints.map((point) => point.position), ...markers.map((marker) => marker.position)];
  }, [markers, stopPoints, selectedVehicleId]);

  const fitKey = `${selectedVehicleId || 'all'}_${markers.map((marker) => marker.id).join(',')}_${stopPoints.length}`;

  if (fitPositions.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center text-sm text-slate-500">
        There is no map location to show yet. A position appears here only when a GPS update or an admin
        report with a known stop exists.
      </div>
    );
  }

  return (
    <div>
      <div className="relative isolate h-72 sm:h-96 rounded-xl overflow-hidden border border-slate-200">
        <MapContainer center={fitPositions[0]} zoom={13} scrollWheelZoom={false} className="w-full h-full">
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          <FitBounds positions={fitPositions} fitKey={fitKey} />

          {stopPoints.map(({ entry, position }) => (
            <Marker key={`stop-${entry.key}`} position={position} icon={createNumberedIcon(entry.position, '#94A3B8')}>
              <Popup>
                <p className="font-bold text-sm text-[#1E293B]">
                  {entry.position}. {entry.name}
                </p>
                {entry.area && <p className="text-xs text-slate-500">{entry.area}</p>}
              </Popup>
            </Marker>
          ))}

          {markers.map((marker) => {
            if (marker.kind === 'gps') {
              const { status, vehicle } = marker;
              const gps = status.gps;
              return (
                <Marker
                  key={marker.id}
                  position={marker.position}
                  icon={vehicleIcon(LETTERS[vehicle.transportType] || 'V', marker.isLive)}
                  zIndexOffset={marker.isLive ? 1000 : 500}
                >
                  <Popup>
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm text-[#1E293B]">{vehicle.vehicleCode}</p>
                      <p className={`text-xs font-bold ${marker.isLive ? 'text-green-700' : 'text-orange-700'}`}>
                        {marker.isLive ? 'LIVE GPS position' : 'LAST KNOWN position (not current)'}
                      </p>
                      <p className="text-xs text-slate-600">Source: GPS device</p>
                      <p className="text-xs text-slate-600">
                        Received {formatDhakaTime(gps.recordedAt, now)} ({formatAge(gps.ageSeconds)})
                      </p>
                      {gps.speedKmh !== null && <p className="text-xs text-slate-600">Speed: {Math.round(gps.speedKmh)} km/h</p>}
                      <p className="text-xs text-slate-500">
                        {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              );
            }

            const { status, vehicle } = marker;
            return (
              <Marker
                key={marker.id}
                position={marker.position}
                icon={reportedStopIcon(marker.approaching)}
                zIndexOffset={800}
              >
                <Popup>
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm text-[#1E293B]">{vehicle.vehicleCode}</p>
                    <p className="text-xs font-bold text-blue-700">
                      {status.state === 'stale' ? 'LAST REPORT (old)' : 'VERIFIED UPDATE'}
                    </p>
                    <p className="text-xs text-slate-600">Source: manual update by an admin</p>
                    <p className="text-xs text-slate-600">{status.manual.message}</p>
                    <p className="text-xs text-slate-600">
                      Reported {formatDhakaTime(status.manual.recordedAt, now)} ({formatAge(status.manual.ageSeconds)})
                    </p>
                    <p className="text-xs text-slate-500">
                      The marker is at the stop {marker.stopName}. It is not a GPS position.
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-green-600" /> Live GPS position
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-slate-200 border-2 border-dashed border-slate-500" /> Last known
          position (old)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-blue-600" /> Stop reported by an admin
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-slate-400" /> Route stop
        </span>
      </div>
      <p className="text-xs text-slate-500 mt-1">
        Only real reports are shown. Timetable estimates are never drawn as a vehicle, and no route line is drawn
        because the exact road path is not known.
      </p>
    </div>
  );
}