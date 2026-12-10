import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Map as MapIcon,
  List,
  LocateFixed,
  Navigation,
  X,
  Loader2,
  AlertCircle,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../context/AppContext';
import { NARAYANGANJ_AREAS } from '../utils/mockData';
import {
  NARAYANGANJ_CENTER,
  AREA_COORDINATES,
  MAP_CATEGORIES,
  calculateHaversineKm,
  formatDistance
} from '../utils/geoUtils';
import { getExploreLocations } from '../services/locationService';
import { fetchOsrmRoute } from '../services/routingService';
import CityMap from '../components/map/CityMap';
import PlaceDetailsDrawer from '../components/map/PlaceDetailsDrawer';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';

const LEGACY_CAT_MAP = {
  food: 'restaurants',
  health: 'hospitals'
};

export default function ExplorePage() {
  const { selectedArea, setSelectedArea } = useApp();
  const [searchParams] = useSearchParams();

  const initialCat = searchParams.get('category') || 'all';
  const focusBusinessId = searchParams.get('businessId');

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [selectedCategory, setSelectedCategory] = useState(
    LEGACY_CAT_MAP[initialCat] || initialCat
  );
  const [includeOsm, setIncludeOsm] = useState(true);
  const [radiusKm, setRadiusKm] = useState(null);
  const [sortBy, setSortBy] = useState('default');
  const [viewMode, setViewMode] = useState('map');

  const [places, setPlaces] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [osmWarning, setOsmWarning] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [mapCenter, setMapCenter] = useState(NARAYANGANJ_CENTER);
  const [mapZoom, setMapZoom] = useState(14);
  const [selectedPlace, setSelectedPlace] = useState(null);

  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [routeStart, setRouteStart] = useState('center');
  const [routeEndPlace, setRouteEndPlace] = useState(null);
  const [travelMode, setTravelMode] = useState('driving');
  const [routeData, setRouteData] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (focusBusinessId) return;
    const coords = AREA_COORDINATES[selectedArea] || NARAYANGANJ_CENTER;
    setMapCenter({ lat: coords.lat, lng: coords.lng });
    setMapZoom(coords.zoom || 14);
  }, [selectedArea, focusBusinessId]);

  useEffect(() => {
    let active = true;
    const loadPlaces = async () => {
      setLoadingPlaces(true);
      setOsmWarning(null);
      const center = userLocation || AREA_COORDINATES[selectedArea] || NARAYANGANJ_CENTER;

      const { places: loaded, osmWarning: warn } = await getExploreLocations({
        category: selectedCategory,
        includeOsm,
        center
      });

      if (!active) return;
      setPlaces(loaded);
      setOsmWarning(warn);
      setLoadingPlaces(false);

      // Focus directly on a business when navigated via /explore?businessId=...
      if (focusBusinessId) {
        const target = loaded.find((p) => p.id === focusBusinessId || p.businessId === focusBusinessId);
        if (target) {
          setSelectedPlace(target);
          setMapCenter({ lat: target.latitude, lng: target.longitude });
          setMapZoom(16);
          setViewMode('map');
        }
      }
    };

    loadPlaces();
    return () => {
      active = false;
    };
  }, [selectedCategory, includeOsm, selectedArea, userLocation, focusBusinessId]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      return toast.error('Geolocation is not supported by your browser.');
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setMapCenter(coords);
        setMapZoom(15);
        setRouteStart('gps');
        setSortBy('distance');
        setLocating(false);
        toast.success('Current location detected! Distances updated.');
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          toast.error('Location permission denied. You can still explore Narayanganj freely.');
        } else if (err.code === 3) {
          toast.error('Location request timed out. Please try again.');
        } else {
          toast.error('Unable to retrieve your current location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const visiblePlaces = useMemo(() => {
    const referencePoint = userLocation || AREA_COORDINATES[selectedArea] || NARAYANGANJ_CENTER;

    return places
      .map((place) => ({
        ...place,
        distanceKm: calculateHaversineKm(
          referencePoint.lat,
          referencePoint.lng,
          place.latitude,
          place.longitude
        )
      }))
      .filter((place) => {
        const matchCat = selectedCategory === 'all' || place.category === selectedCategory;
        const matchSearch =
          !debouncedSearch.trim() ||
          place.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          place.address.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          place.categoryLabel.toLowerCase().includes(debouncedSearch.toLowerCase());
        const matchRadius =
          !radiusKm || (place.distanceKm !== null && place.distanceKm <= radiusKm);
        return matchCat && matchSearch && matchRadius;
      })
      .sort((a, b) => {
        if (sortBy === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return 0;
      });
  }, [places, userLocation, selectedArea, selectedCategory, debouncedSearch, radiusKm, sortBy]);

  const handleStartDirections = async (destinationPlace, modeOverride = travelMode) => {
    if (!destinationPlace) return;
    setRouteEndPlace(destinationPlace);
    setSelectedPlace(destinationPlace);
    setDirectionsOpen(true);
    setViewMode('map');

    const startCoords =
      routeStart === 'gps' && userLocation
        ? userLocation
        : AREA_COORDINATES[selectedArea] || NARAYANGANJ_CENTER;

    setRoutingLoading(true);
    try {
      const result = await fetchOsrmRoute({
        start: startCoords,
        end: { lat: destinationPlace.latitude, lng: destinationPlace.longitude },
        profile: modeOverride
      });
      setRouteData(result);
    } catch (err) {
      setRouteData(null);
      toast.error(err.message);
    } finally {
      setRoutingLoading(false);
    }
  };

  const resetAllFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setRadiusKm(null);
    setSortBy('default');
    setSelectedArea('All Narayanganj');
    setRouteData(null);
    setDirectionsOpen(false);
    setSelectedPlace(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs mb-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search businesses, hospitals, banks, parks..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#2563EB]"
            >
              {NARAYANGANJ_AREAS.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>

            <Button
              type="button"
              variant={userLocation ? 'success' : 'outline'}
              size="md"
              onClick={handleUseMyLocation}
              disabled={locating}
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>{userLocation ? 'Location Active' : 'Use My Location'}</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            <select
              value={radiusKm || ''}
              onChange={(e) => setRadiusKm(e.target.value ? Number(e.target.value) : null)}
              className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="">Any Distance</option>
              <option value="1">Within 1 KM</option>
              <option value="3">Within 3 KM</option>
              <option value="5">Within 5 KM</option>
              <option value="10">Within 10 KM</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="default">Sort: Default</option>
              <option value="distance">Sort: Nearest First</option>
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-100">
              <button
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  viewMode === 'map' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-slate-600'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Map
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" /> List ({visiblePlaces.length})
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-100">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
              selectedCategory === 'all'
                ? 'bg-[#2563EB] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Directory Pins
          </button>

          {MAP_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
                  active
                    ? 'text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                style={active ? { backgroundColor: cat.color } : undefined}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: active ? '#ffffff' : cat.color }}
                />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeOsm}
                onChange={(e) => setIncludeOsm(e.target.checked)}
                className="accent-[#2563EB]"
              />
              <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Fetch OpenStreetMap POIs when category selected</span>
            </label>

            {loadingPlaces && (
              <span className="inline-flex items-center gap-1 text-[#2563EB] font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading OpenStreetMap data...
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span>
              Showing <strong>{visiblePlaces.length}</strong> places
            </span>
            {(search || selectedCategory !== 'all' || radiusKm || routeData || selectedPlace) && (
              <button
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-[#2563EB] font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Clear Filters
              </button>
            )}
          </div>
        </div>

        {osmWarning && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{osmWarning}</span>
          </div>
        )}
      </div>

      {directionsOpen && routeEndPlace && (
        <div className="bg-white border border-blue-200 rounded-2xl p-4 mb-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#2563EB]" />
              <div>
                <h3 className="font-bold text-sm text-[#1E293B]">
                  Directions to {routeEndPlace.name}
                </h3>
                <p className="text-xs text-slate-500">
                  From:{' '}
                  <select
                    value={routeStart}
                    onChange={(e) => {
                      setRouteStart(e.target.value);
                      handleStartDirections(routeEndPlace, travelMode);
                    }}
                    className="font-semibold text-[#2563EB] bg-transparent focus:outline-none"
                  >
                    {userLocation && <option value="gps">My Current GPS Location</option>}
                    <option value="center">{selectedArea} Center</option>
                  </select>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {['driving', 'walking'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setTravelMode(mode);
                    handleStartDirections(routeEndPlace, mode);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    travelMode === mode
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {mode}
                </button>
              ))}

              <button
                onClick={() => {
                  setDirectionsOpen(false);
                  setRouteData(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close directions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            {routingLoading ? (
              <span className="flex items-center gap-1.5 text-[#2563EB] font-medium">
                <Loader2 className="w-4 h-4 animate-spin" /> Calculating road route via OSRM...
              </span>
            ) : routeData ? (
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="green">Road Distance: {routeData.distanceKm} km</Badge>
                <Badge variant="blue">Est. Duration: {routeData.durationMins} mins</Badge>
                <span className="text-slate-400">Source: {routeData.source}</span>
              </div>
            ) : (
              <span className="text-amber-700">
                Road route preview unavailable for this point right now.
              </span>
            )}
          </div>
        </div>
      )}

      {viewMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div
            className={`${
              selectedPlace ? 'lg:col-span-8' : 'lg:col-span-12'
            } h-[62vh] sm:h-[68vh] rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-100`}
          >
            <CityMap
              places={visiblePlaces}
              center={mapCenter}
              zoom={mapZoom}
              userLocation={userLocation}
              radiusKm={radiusKm}
              selectedPlace={selectedPlace}
              onSelectPlace={(place) => {
                setSelectedPlace(place);
                setMapCenter({ lat: place.latitude, lng: place.longitude });
              }}
              onGetDirections={(place) => handleStartDirections(place)}
              routeData={routeData}
            />
          </div>

          {selectedPlace && (
            <div className="lg:col-span-4">
              <PlaceDetailsDrawer
                place={selectedPlace}
                onClose={() => setSelectedPlace(null)}
                onGetDirections={(place) => handleStartDirections(place)}
              />
            </div>
          )}
        </div>
      ) : (
        <div>
          {visiblePlaces.length === 0 ? (
            <EmptyState
              title="No places found in this radius"
              description="Try increasing the distance filter or selecting another category."
              actionLabel="Reset Filters"
              onAction={resetAllFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visiblePlaces.map((place) => (
                <div
                  key={place.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Badge variant="blue">{place.categoryLabel}</Badge>
                      <Badge variant={place.source === 'OpenStreetMap' ? 'green' : 'orange'}>
                        {place.source}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-base text-[#1E293B]">{place.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{place.address}</p>
                    {place.distanceKm !== null && (
                      <p className="text-xs font-semibold text-[#16A34A] mt-2">
                        {formatDistance(place.distanceKm)}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setSelectedPlace(place);
                        setMapCenter({ lat: place.latitude, lng: place.longitude });
                        setMapZoom(16);
                        setViewMode('map');
                      }}
                    >
                      Show on Map
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => handleStartDirections(place)}
                    >
                      Directions
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}