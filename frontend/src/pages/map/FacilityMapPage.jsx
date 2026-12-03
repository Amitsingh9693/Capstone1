import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { FacilityMap } from '../../components/map/FacilityMap';
import {
  calculateDistanceKm,
  estimateDriveMinutes,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsPinUrl
} from '../../utils/locationUtils';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Snowflake,
  Wheat,
  LocateFixed,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar
} from 'lucide-react';

const DEMO_FARMER_LOCATION = {
  lat: 30.6531,
  lng: 75.6012,
  label: 'Demo Farmer Village: Raikot, Ludhiana'
};

export const FacilityMapPage = () => {
  const [searchParams] = useSearchParams();
  const initialCentreId = searchParams.get('centreId');
  const initialType = searchParams.get('type');

  const [facilities, setFacilities] = useState([]);
  const [filterType, setFilterType] = useState(
    initialType === 'COOL_STORAGE' || initialType === 'MANDI' ? initialType : 'ALL'
  );
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [farmerLocation, setFarmerLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/centres')
      .then((res) => {
        const list = res.data.data || [];
        setFacilities(list);

        if (initialCentreId) {
          const matched = list.find((item) => item._id === initialCentreId);
          if (matched) {
            setSelectedFacility(matched);
            return;
          }
        }

        // Default to the demo cool storage marker first so users immediately see it
        const demoCool = list.find((item) => item.facilityType === 'COOL_STORAGE');
        setSelectedFacility(demoCool || list[0] || null);
      })
      .catch((err) => console.error('Failed to load facilities for map:', err))
      .finally(() => setLoading(false));
  }, [initialCentreId]);

  const filteredFacilities = useMemo(() => {
    const base =
      filterType === 'ALL'
        ? facilities
        : facilities.filter((f) => (f.facilityType || 'MANDI') === filterType);

    if (!farmerLocation) return base;

    return [...base].sort((a, b) => {
      const distA =
        calculateDistanceKm(
          farmerLocation.lat,
          farmerLocation.lng,
          a.coordinates?.lat,
          a.coordinates?.lng
        ) ?? Number.MAX_SAFE_INTEGER;
      const distB =
        calculateDistanceKm(
          farmerLocation.lat,
          farmerLocation.lng,
          b.coordinates?.lat,
          b.coordinates?.lng
        ) ?? Number.MAX_SAFE_INTEGER;
      return distA - distB;
    });
  }, [facilities, filterType, farmerLocation]);

  useEffect(() => {
    if (
      selectedFacility &&
      filteredFacilities.some((f) => f._id === selectedFacility._id)
    ) {
      return;
    }
    setSelectedFacility(filteredFacilities[0] || null);
  }, [filteredFacilities, selectedFacility]);

  const handleDetectLocation = () => {
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Try Demo Farmer Location.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFarmerLocation({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          label: 'Your Live GPS Location'
        });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocationError(
          err.code === 1
            ? 'Location permission was denied. You can still use "Demo Village Location" or open Google Maps directly.'
            : 'Unable to detect GPS location right now. Try "Demo Village Location".'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const selectedDistance =
    selectedFacility && farmerLocation
      ? calculateDistanceKm(
          farmerLocation.lat,
          farmerLocation.lng,
          selectedFacility.coordinates?.lat,
          selectedFacility.coordinates?.lng
        )
      : null;

  const selectedDriveMins = estimateDriveMinutes(selectedDistance);

  const coolStorageCount = facilities.filter((f) => f.facilityType === 'COOL_STORAGE').length;
  const mandiCount = facilities.filter((f) => (f.facilityType || 'MANDI') === 'MANDI').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Farmer Location Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-sky-100 text-sky-800 text-[11px] font-bold rounded-full border border-sky-200 uppercase tracking-wider">
                Live GIS & Google Maps Navigation
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1.5">
              Cool Storage & Procurement Mandi Map
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Click any pin (including demo Cool Storage locations) to inspect coordinates, measure distance from your farm, and open turn-by-turn Google Maps directions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center space-x-1.5 transition disabled:opacity-60"
            >
              <LocateFixed className="w-4 h-4" />
              <span>{locating ? 'Detecting GPS...' : 'Use My Current Location'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLocationError('');
                setFarmerLocation(DEMO_FARMER_LOCATION);
              }}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition"
            >
              Demo Location (Raikot)
            </button>

            {farmerLocation && (
              <button
                type="button"
                onClick={() => setFarmerLocation(null)}
                className="px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition"
              >
                Clear Location
              </button>
            )}
          </div>
        </div>

        {/* Active Farmer Location Status / Error */}
        {farmerLocation && (
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-900">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 flex-shrink-0" />
              <span>
                <strong>Origin Active:</strong> {farmerLocation.label}{' '}
                <span className="font-mono text-[11px] text-indigo-700">
                  ({farmerLocation.lat.toFixed(4)}, {farmerLocation.lng.toFixed(4)})
                </span>
              </span>
            </div>
            <span className="text-[11px] font-semibold text-indigo-700">
              Facilities sorted nearest-first • Google Maps links include your origin
            </span>
          </div>
        )}

        {locationError && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>{locationError}</span>
          </div>
        )}

        {/* Filter Tabs & Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterType('ALL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition border ${
                filterType === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Locations ({facilities.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('COOL_STORAGE')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition border flex items-center space-x-1.5 ${
                filterType === 'COOL_STORAGE'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
              }`}
            >
              <Snowflake className="w-3.5 h-3.5" />
              <span>Cool Storage Demo ({coolStorageCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType('MANDI')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition border flex items-center space-x-1.5 ${
                filterType === 'MANDI'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <Wheat className="w-3.5 h-3.5" />
              <span>Grain Mandis ({mandiCount})</span>
            </button>
          </div>

          <div className="flex items-center space-x-4 text-[11px] text-slate-600 font-medium">
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block"></span>
              <span>Cool Storage</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
              <span>Procurement Mandi</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
              <span>Farmer Location</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Split View: Map + Facility Details & List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Map */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
          {loading ? (
            <div className="h-[420px] lg:h-[540px] flex items-center justify-center text-xs text-slate-400">
              Loading map markers...
            </div>
          ) : (
            <FacilityMap
              facilities={filteredFacilities}
              selectedFacility={selectedFacility}
              onSelectFacility={setSelectedFacility}
              farmerLocation={farmerLocation}
            />
          )}
        </div>

        {/* Right: Selected Facility Navigation Card + Facility List */}
        <div className="lg:col-span-5 space-y-4">
          {selectedFacility && (
            <div className="bg-white rounded-2xl border-2 border-slate-900 p-5 shadow-md space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      selectedFacility.facilityType === 'COOL_STORAGE'
                        ? 'bg-sky-50 text-sky-800 border-sky-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {selectedFacility.facilityType === 'COOL_STORAGE' ? (
                      <>
                        <Snowflake className="w-3 h-3" />
                        <span>Demo Cool Storage Marker</span>
                      </>
                    ) : (
                      <>
                        <Wheat className="w-3 h-3" />
                        <span>Procurement Mandi</span>
                      </>
                    )}
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-1.5">
                    {selectedFacility.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-start">
                    <MapPin className="w-3.5 h-3.5 mr-1 mt-0.5 text-slate-400 flex-shrink-0" />
                    <span>{selectedFacility.address}</span>
                  </p>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-1 rounded border border-slate-200">
                  {selectedFacility.code}
                </span>
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    GPS Coordinates
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {selectedFacility.coordinates?.lat?.toFixed(4)},{' '}
                    {selectedFacility.coordinates?.lng?.toFixed(4)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    {selectedDistance != null ? 'From Your Location' : 'Capacity'}
                  </span>
                  {selectedDistance != null ? (
                    <span className="font-bold text-indigo-700">
                      {selectedDistance} km (~{selectedDriveMins} mins)
                    </span>
                  ) : (
                    <span className="font-bold text-slate-800">
                      {selectedFacility.dailyCapacityQuintals} Qtl
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-1.5 text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <span className="truncate">{selectedFacility.openingHours}</span>
                </div>
                <div className="flex items-center space-x-1.5 text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <span>{selectedFacility.contactPhone}</span>
                </div>
                {selectedFacility.storageTemperatureRange && (
                  <div className="col-span-2 pt-1 border-t border-slate-200 text-sky-800 font-semibold flex items-center space-x-1.5">
                    <Snowflake className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                    <span>Temp: {selectedFacility.storageTemperatureRange}</span>
                  </div>
                )}
              </div>

              {/* Google Maps Action Buttons */}
              <div className="space-y-2">
                <a
                  href={getGoogleMapsDirectionsUrl(
                    selectedFacility.coordinates?.lat,
                    selectedFacility.coordinates?.lng,
                    farmerLocation?.lat ?? null,
                    farmerLocation?.lng ?? null
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center space-x-2 transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>
                    {farmerLocation
                      ? 'Get Directions from My Location (Google Maps)'
                      : 'Check Directions from My Location (Google Maps)'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={getGoogleMapsPinUrl(
                      selectedFacility.coordinates?.lat,
                      selectedFacility.coordinates?.lng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl border border-slate-300 flex items-center justify-center space-x-1.5 transition"
                  >
                    <MapPin className="w-3.5 h-3.5 text-rose-600" />
                    <span>Google Maps Pin</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {selectedFacility.facilityType !== 'COOL_STORAGE' ? (
                    <Link
                      to={`/book-slot?centreId=${selectedFacility._id}`}
                      className="py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 transition"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book Mandi Slot</span>
                    </Link>
                  ) : (
                    <Link
                      to="/book-slot"
                      className="py-2.5 px-3 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-xs rounded-xl border border-sky-200 flex items-center justify-center space-x-1.5 transition"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book Nearby Mandi</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Selectable Facility List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5 max-h-[300px] overflow-y-auto">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
              All Marked Locations ({filteredFacilities.length})
            </p>
            {filteredFacilities.map((fac) => {
              const isSelected = selectedFacility?._id === fac._id;
              const isCool = fac.facilityType === 'COOL_STORAGE';
              const dist = farmerLocation
                ? calculateDistanceKm(
                    farmerLocation.lat,
                    farmerLocation.lng,
                    fac.coordinates?.lat,
                    fac.coordinates?.lng
                  )
                : null;

              return (
                <button
                  key={fac._id}
                  type="button"
                  onClick={() => setSelectedFacility(fac)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-2 ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/60'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-1.5">
                      {isCool ? (
                        <Snowflake className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                      ) : (
                        <Wheat className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                      )}
                      <span className="font-bold text-xs text-slate-900">{fac.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {fac.district}, {fac.state}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {dist != null ? (
                      <span className="text-[11px] font-bold text-indigo-700 font-mono">
                        {dist} km
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold uppercase text-slate-400">
                        {isCool ? 'Cool Storage' : 'Mandi'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacilityMapPage;
