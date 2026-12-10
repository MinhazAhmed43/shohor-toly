import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import { MAP_CATEGORIES } from '../../utils/geoUtils';
import { formatDistance } from '../../utils/geoUtils';

// Fix default Leaflet marker asset path issue in Vite/React bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Cache custom colored category icons for smooth rendering performance
const iconCache = new Map();

function getCategoryDivIcon(categoryId, isSelected = false) {
  const key = `${categoryId}_${isSelected}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const cat = MAP_CATEGORIES.find((c) => c.id === categoryId);
  const color = cat ? cat.color : '#2563EB';
  const size = isSelected ? 34 : 26;

  const icon = L.divIcon({
    className: 'custom-shohor-pin',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border: 3px solid #ffffff;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 7px;
          height: 7px;
          background: #ffffff;
          border-radius: 50%;
          transform: rotate(45deg);
        "></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size]
  });

  iconCache.set(key, icon);
  return icon;
}

const userLocationIcon = L.divIcon({
  className: 'user-gps-pin',
  html: `
    <div style="
      width: 20px;
      height: 20px;
      background: #2563EB;
      border: 3px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25);
    "></div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

// Helper component to smoothly fly/re-center the map when viewport or route changes
function MapViewportController({ center, zoom, routeCoords }) {
  const map = useMap();

  useEffect(() => {
    if (routeCoords && routeCoords.length > 1) {
      const bounds = L.latLngBounds(routeCoords);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (center) {
      map.flyTo([center.lat, center.lng], zoom || 14, { duration: 0.8 });
    }
  }, [center, zoom, routeCoords, map]);

  return null;
}

export default function CityMap({
  places,
  center,
  zoom = 14,
  userLocation,
  radiusKm,
  selectedPlace,
  onSelectPlace,
  onGetDirections,
  routeData
}) {
  return (
    <div className="w-full h-full relative z-10">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full rounded-none lg:rounded-2xl"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportController
          center={center}
          zoom={zoom}
          routeCoords={routeData?.coordinates}
        />

        {/* User Current Location Marker & Radius Circle */}
        {userLocation && (
          <>
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={userLocationIcon}
            >
              <Popup>
                <div className="text-xs font-semibold text-[#1E293B]">
                  Your Current Location
                </div>
              </Popup>
            </Marker>

            {radiusKm && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={radiusKm * 1000}
                pathOptions={{
                  color: '#2563EB',
                  fillColor: '#2563EB',
                  fillOpacity: 0.08,
                  weight: 1.5
                }}
              />
            )}
          </>
        )}

        {/* Place Markers */}
        {places.map((place) => {
          const isSelected = selectedPlace?.id === place.id;
          return (
            <Marker
              key={place.id}
              position={[place.latitude, place.longitude]}
              icon={getCategoryDivIcon(place.category, isSelected)}
              eventHandlers={{
                click: () => onSelectPlace(place)
              }}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1.5">
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-[#2563EB]">
                    {place.categoryLabel}
                  </span>
                  <h4 className="font-bold text-sm text-[#1E293B] leading-snug">
                    {place.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2">
                    {place.address}
                  </p>
                  {place.distanceKm !== null && place.distanceKm !== undefined && (
                    <p className="text-[11px] font-semibold text-[#16A34A]">
                      {formatDistance(place.distanceKm)}
                    </p>
                  )}
                  <div className="pt-1 flex gap-2">
                    <button
                      onClick={() => onSelectPlace(place)}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      onClick={() => onGetDirections(place)}
                      className="text-[11px] font-semibold text-[#F59E0B] hover:underline cursor-pointer"
                    >
                      Directions →
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* OSRM Road Route Polyline */}
        {routeData?.coordinates && (
          <Polyline
            positions={routeData.coordinates}
            pathOptions={{ color: '#2563EB', weight: 5, opacity: 0.85 }}
          />
        )}
      </MapContainer>
    </div>
  );
}