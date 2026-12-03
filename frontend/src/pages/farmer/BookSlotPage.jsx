import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import confetti from 'canvas-confetti';
import { getGoogleMapsDirectionsUrl } from '../../utils/locationUtils';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Truck, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  ShieldCheck,
  Wheat,
  LocateFixed,
  Navigation,
  ExternalLink
} from 'lucide-react';

export const BookSlotPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCentreId = searchParams.get('centreId');

  const [registrations, setRegistrations] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedCropReg, setSelectedCropReg] = useState(null);
  const [selectedCentre, setSelectedCentre] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  
  const [vehicleType, setVehicleType] = useState('TRACTOR_TROLLEY');
  const [vehicleNumber, setVehicleNumber] = useState('PB-10-XX-1234');
  
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [farmerLocation, setFarmerLocation] = useState(null);
  const [locating, setLocating] = useState(false);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFarmerLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    // 1. Fetch farmer's crop registrations
    api.get('/crop-registrations')
      .then((res) => {
        const regs = res.data.data || [];
        setRegistrations(regs);
        if (regs.length > 0) {
          setSelectedCropReg(regs[0]);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // When crop registration or farmer GPS location changes, fetch AI Centre Recommendations
  useEffect(() => {
    if (!selectedCropReg) return;

    const params = new URLSearchParams({ cropId: selectedCropReg.cropId?._id });
    if (farmerLocation?.lat != null && farmerLocation?.lng != null) {
      params.set('lat', farmerLocation.lat);
      params.set('lng', farmerLocation.lng);
    }

    api.get(`/ai/recommend-centres?${params.toString()}`)
      .then((res) => {
        const recs = (res.data.data || []).filter((r) => r.centre?.facilityType !== 'COOL_STORAGE');
        setRecommendations(recs);
        if (initialCentreId) {
          const match = recs.find(r => r.centre._id === initialCentreId);
          setSelectedCentre(match ? match.centre : (recs[0]?.centre || null));
        } else if (recs.length > 0) {
          setSelectedCentre(recs[0].centre);
        }
      })
      .catch((err) => console.error(err));
  }, [selectedCropReg, farmerLocation]);

  // When centre changes, fetch available time slots
  useEffect(() => {
    if (!selectedCentre || !selectedCropReg) return;

    setSlotsLoading(true);
    api.get(`/centres/${selectedCentre._id}/schedule?cropId=${selectedCropReg.cropId?._id}`)
      .then((res) => {
        const s = res.data.data || [];
        setSlots(s);
        const firstOpen = s.find(slot => slot.status === 'OPEN' && slot.bookedCount < slot.capacity);
        setSelectedSlot(firstOpen || null);
      })
      .catch((err) => console.error(err))
      .finally(() => setSlotsLoading(false));
  }, [selectedCentre, selectedCropReg]);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!selectedCropReg || !selectedCentre || !selectedSlot) {
      setError('Please select crop, centre, and available slot.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const idempotencyKey = `idemp-${Date.now()}-${Math.random().toString(36).substring(7)}`;

      const res = await api.post('/bookings', {
        cropRegistrationId: selectedCropReg._id,
        centreId: selectedCentre._id,
        slotId: selectedSlot._id,
        vehicleType,
        vehicleNumber,
        estimatedQuantityQuintals: selectedCropReg.expectedQuantityQuintals,
        idempotencyKey
      });

      setBookingSuccess(res.data.data);

      // Trigger Confetti Celebration!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (err) {}

    } catch (err) {
      setError(err.message || 'Capacity conflict: Slot is no longer available. Please select another slot.');
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-emerald-200 shadow-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Slot Reserved Successfully
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-2">Your Token is Confirmed!</h2>
            <p className="text-xs text-slate-500 mt-1">Official SMS alert sent to registered mobile number</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-left space-y-3 font-mono text-xs">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Token Number:</span>
              <strong className="text-2xl text-amber-600 font-black">{bookingSuccess.tokenNumber}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Booking Reference:</span>
              <strong className="text-slate-900 font-bold">{bookingSuccess.bookingRef}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Procurement Mandi:</span>
              <strong className="text-slate-900 font-bold">{selectedCentre?.name}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Allocated Time Window:</span>
              <strong className="text-emerald-700 font-bold">{selectedSlot?.startTime} - {selectedSlot?.endTime} ({new Date(selectedSlot?.date).toLocaleDateString()})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle:</span>
              <strong className="text-slate-900 font-bold">{vehicleNumber} ({vehicleType})</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => navigate('/farmer')}
              className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              Go to Dashboard
            </button>
            <button
              onClick={() => navigate('/live-queue')}
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition"
            >
              Open Live Mandi Queue Board
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Procurement Slot Reservation</h1>
        <p className="text-xs text-slate-500 mt-1">
          Atomic Capacity Allocation • Zero Overbooking Guarantee • AI Mandi Optimization
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-medium flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleBooking} className="space-y-8">
        
        {/* Step 1: Select Registered Crop */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">1</span>
            <h2 className="font-bold text-slate-900 text-sm">Select Registered Crop & Yield</h2>
          </div>

          {registrations.length === 0 ? (
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800">
              No registered crops found. Please <button type="button" onClick={() => navigate('/crop-registration')} className="font-bold underline">register your crop acreage</button> first.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {registrations.map((r) => (
                <div
                  key={r._id}
                  onClick={() => setSelectedCropReg(r)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition flex justify-between items-center ${
                    selectedCropReg?._id === r._id
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{r.cropId?.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Khasra: {r.khasraNumber} • Season: {r.season}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-800 text-sm">{r.expectedQuantityQuintals} Qtl</span>
                    <span className="block text-[10px] text-slate-400">{r.areaAcres} Acres</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Step 2: AI Recommended Mandi Ranking */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">2</span>
              <h2 className="font-bold text-slate-900 text-sm">Select Procurement Centre (Mandi)</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="text-[11px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-full border border-indigo-200 font-semibold flex items-center space-x-1 transition"
              >
                <LocateFixed className="w-3 h-3" />
                <span>
                  {locating
                    ? 'Locating...'
                    : farmerLocation
                    ? 'GPS Distance Active'
                    : 'Rank by My GPS'}
                </span>
              </button>
              <Link
                to="/map"
                className="text-[11px] text-sky-700 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-full border border-sky-200 font-semibold flex items-center space-x-1 transition"
              >
                <MapPin className="w-3 h-3" />
                <span>View Map & Cool Storage</span>
              </Link>
              <span className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 font-semibold flex items-center">
                <Sparkles className="w-3 h-3 mr-1" />
                AI Distance & Queue Ranking
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.centre._id}
                onClick={() => setSelectedCentre(rec.centre)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 ${
                  selectedCentre?._id === rec.centre._id
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900 text-sm">{rec.centre.name}</span>
                    {rec.isRecommended && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-bold rounded-full border border-amber-300 uppercase">
                        AI Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    {rec.centre.address}
                  </p>
                  <p className="text-[11px] text-emerald-700 mt-1 font-medium">
                    Factor Breakdown: {rec.explanation}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <a
                      href={getGoogleMapsDirectionsUrl(
                        rec.centre.coordinates?.lat,
                        rec.centre.coordinates?.lng,
                        farmerLocation?.lat ?? null,
                        farmerLocation?.lng ?? null
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center space-x-1 text-[11px] font-bold text-sky-700 hover:text-sky-900 underline"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Google Maps Directions</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <Link
                      to={`/map?centreId=${rec.centre._id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center space-x-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Show Pin on Map</span>
                    </Link>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto text-xs">
                  <span className="font-bold text-slate-800">{rec.openSlotsCount} Slots Open</span>
                  <span className="text-[11px] text-slate-500 font-mono">Est. Wait: ~{rec.estimatedWaitMinutes}m</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 3: Date & Atomic Slot Selection */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">3</span>
            <h2 className="font-bold text-slate-900 text-sm">Select Available Time Window</h2>
          </div>

          {slotsLoading ? (
            <p className="text-xs text-slate-400 py-4 text-center">Loading live slot capacities...</p>
          ) : slots.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No slots open for selected centre/crop.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {slots.map((s) => {
                const remaining = Math.max(0, s.capacity - s.bookedCount);
                const isFull = s.status === 'FULL' || remaining === 0;

                return (
                  <div
                    key={s._id}
                    onClick={() => !isFull && setSelectedSlot(s)}
                    className={`p-3.5 rounded-xl border-2 transition ${
                      isFull
                        ? 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
                        : selectedSlot?._id === s._id
                        ? 'border-emerald-600 bg-emerald-50/50 cursor-pointer shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-900">{s.startTime} - {s.endTime}</span>
                      <span className="text-[10px] text-slate-500">{new Date(s.date).toLocaleDateString()}</span>
                    </div>

                    <div className="mt-2 flex justify-between items-center text-[11px]">
                      <span className={isFull ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                        {isFull ? 'FULLY BOOKED' : `${remaining} / ${s.capacity} Slots Left`}
                      </span>
                    </div>

                    {/* Progress Bar of Capacity */}
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        className={`h-full ${isFull ? 'bg-rose-500' : 'bg-emerald-600'}`}
                        style={{ width: `${Math.min(100, (s.bookedCount / s.capacity) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 4: Vehicle Details */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">4</span>
            <h2 className="font-bold text-slate-900 text-sm">Transport Vehicle Particulars</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Vehicle Type
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              >
                <option value="TRACTOR_TROLLEY">Tractor Trolley (ਟਰੈਕਟਰ ਟਰਾਲੀ)</option>
                <option value="TRUCK">Heavy Commercial Truck (ਟਰੱਕ)</option>
                <option value="PICKUP">Pickup Mini-Truck (ਪਿਕਅੱਪ)</option>
                <option value="BULLOCK_CART">Bullock Cart / Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Vehicle Number
              </label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. PB-10-XX-1234"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting || !selectedSlot}
            className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-2xl shadow-lg transition disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <span>{submitting ? 'Reserving Capacity Atomically...' : 'Confirm Slot Reservation (ਸਲਾਟ ਬੁੱਕ ਕਰੋ)'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-center text-[11px] text-slate-500 mt-2 font-mono">
            Guaranteed Atomic Capacity Reservation • Unique Token Issued Instantly
          </p>
        </div>

      </form>
    </div>
  );
};

export default BookSlotPage;
