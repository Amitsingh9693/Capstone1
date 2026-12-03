/**
 * Geospatial and Google Maps URL helpers for Mandis and Cool Storage facilities.
 */

export const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(Number(lat1)) ||
    Number.isNaN(Number(lng1)) ||
    Number.isNaN(Number(lat2)) ||
    Number.isNaN(Number(lng2))
  ) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

export const estimateDriveMinutes = (distanceKm) => {
  if (distanceKm == null) return null;
  // Assume ~35 km/h average rural road speed for tractor trolley / transport
  return Math.max(4, Math.round((distanceKm / 35) * 60));
};

export const getGoogleMapsPinUrl = (lat, lng) => {
  if (lat == null || lng == null) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
};

export const getGoogleMapsDirectionsUrl = (destLat, destLng, originLat = null, originLng = null) => {
  if (destLat == null || destLng == null) return 'https://www.google.com/maps';

  const params = new URLSearchParams({
    api: '1',
    destination: `${destLat},${destLng}`,
    travelmode: 'driving'
  });

  if (originLat != null && originLng != null) {
    params.set('origin', `${originLat},${originLng}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
};
