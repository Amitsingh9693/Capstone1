import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { calculateDistanceKm, getGoogleMapsDirectionsUrl } from '../../utils/locationUtils';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const createFacilityIcon = (facilityType, isSelected) => {
  const isCool = facilityType === 'COOL_STORAGE';
  const bg = isCool ? '#0284c7' : '#059669';
  const ring = isSelected ? 'box-shadow: 0 0 0 5px rgba(245, 158, 11, 0.45), 0 6px 14px rgba(15,23,42,0.35); transform: scale(1.12);' : 'box-shadow: 0 4px 10px rgba(15,23,42,0.3);';
  const badgeLabel = isCool ? 'COOL' : 'MANDI';
  const symbol = isCool ? '❄️' : '🌾';

  return L.divIcon({
    className: 'kisansetu-map-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
        <div style="background:${bg};color:#fff;border:2px solid #fff;border-radius:9999px;padding:4px 9px;font-size:11px;font-weight:800;display:flex;align-items:center;gap:4px;white-space:nowrap;${ring}">
          <span>${symbol}</span>
          <span style="letter-spacing:0.04em;">${badgeLabel}</span>
        </div>
        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
    iconSize: [78, 36],
    iconAnchor: [39, 34],
    popupAnchor: [0, -32]
  });
};

const createFarmerIcon = () =>
  L.divIcon({
    className: 'kisansetu-farmer-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:#4f46e5;color:#fff;border:2px solid #fff;border-radius:9999px;padding:4px 9px;font-size:11px;font-weight:800;box-shadow:0 0 0 6px rgba(79,70,229,0.28), 0 4px 10px rgba(15,23,42,0.3);white-space:nowrap;">
          📍 You
        </div>
      </div>
    `,
    iconSize: [64, 28],
    iconAnchor: [32, 14],
    popupAnchor: [0, -14]
  });

export const FacilityMap = ({
  facilities = [],
  selectedFacility,
  onSelectFacility,
  farmerLocation
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const markersByIdRef = useRef({});

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [30.72, 76.02],
      zoom: 10,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersByIdRef.current = {};
    };
  }, []);

  // Re-render markers, route line, and popups when facilities, selection, or farmerLocation changes
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIdRef.current = {};

    const boundsPoints = [];

    facilities.forEach((fac) => {
      const lat = fac.coordinates?.lat;
      const lng = fac.coordinates?.lng;
      if (lat == null || lng == null) return;

      const isSelected = selectedFacility?._id === fac._id;
      const isCool = fac.facilityType === 'COOL_STORAGE';
      const distKm = farmerLocation
        ? calculateDistanceKm(farmerLocation.lat, farmerLocation.lng, lat, lng)
        : null;

      const gmapsUrl = getGoogleMapsDirectionsUrl(
        lat,
        lng,
        farmerLocation?.lat ?? null,
        farmerLocation?.lng ?? null
      );

      const popupHtml = `
        <div style="min-width:210px;font-family:system-ui,-apple-system,sans-serif;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${isCool ? '#0284c7' : '#059669'};margin-bottom:3px;">
            ${isCool ? '❄️ Cool Storage Facility' : '🌾 Procurement Mandi'}
          </div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">
            ${escapeHtml(fac.name)}
          </div>
          <div style="font-size:11px;color:#475569;line-height:1.35;margin-bottom:6px;">
            ${escapeHtml(fac.address)}
          </div>
          ${
            distKm != null
              ? `<div style="font-size:11px;font-weight:700;color:#4338ca;margin-bottom:6px;">Distance from you: ${distKm} km</div>`
              : ''
          }
          <a
            href="${escapeHtml(gmapsUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;font-size:11px;font-weight:700;padding:5px 10px;border-radius:8px;"
          >
            Open Directions in Google Maps ↗
          </a>
        </div>
      `;

      const marker = L.marker([lat, lng], {
        icon: createFacilityIcon(fac.facilityType, isSelected),
        zIndexOffset: isSelected ? 500 : 100
      })
        .bindPopup(popupHtml)
        .on('click', () => {
          onSelectFacility?.(fac);
        });

      marker.addTo(layerGroup);
      markersByIdRef.current[fac._id] = marker;
      boundsPoints.push([lat, lng]);
    });

    if (farmerLocation?.lat != null && farmerLocation?.lng != null) {
      const farmerMarker = L.marker([farmerLocation.lat, farmerLocation.lng], {
        icon: createFarmerIcon(),
        zIndexOffset: 600
      }).bindPopup(
        `<div style="font-family:system-ui,sans-serif;font-size:12px;"><strong>Your Location</strong><br/><span style="color:#475569;font-size:11px;">${escapeHtml(farmerLocation.label || `${farmerLocation.lat.toFixed(4)}, ${farmerLocation.lng.toFixed(4)}`)}</span></div>`
      );
      farmerMarker.addTo(layerGroup);
      boundsPoints.push([farmerLocation.lat, farmerLocation.lng]);

      if (
        selectedFacility?.coordinates?.lat != null &&
        selectedFacility?.coordinates?.lng != null
      ) {
        L.polyline(
          [
            [farmerLocation.lat, farmerLocation.lng],
            [selectedFacility.coordinates.lat, selectedFacility.coordinates.lng]
          ],
          {
            color: '#4f46e5',
            weight: 3,
            dashArray: '7, 7',
            opacity: 0.85
          }
        ).addTo(layerGroup);
      }
    }

    if (selectedFacility?.coordinates?.lat != null && selectedFacility?.coordinates?.lng != null) {
      const marker = markersByIdRef.current[selectedFacility._id];
      if (farmerLocation?.lat != null && farmerLocation?.lng != null) {
        const pairBounds = L.latLngBounds([
          [farmerLocation.lat, farmerLocation.lng],
          [selectedFacility.coordinates.lat, selectedFacility.coordinates.lng]
        ]);
        map.fitBounds(pairBounds, { padding: [55, 55], maxZoom: 13 });
      } else {
        map.setView(
          [selectedFacility.coordinates.lat, selectedFacility.coordinates.lng],
          12,
          { animate: true }
        );
      }
      if (marker) {
        marker.openPopup();
      }
    } else if (boundsPoints.length > 0) {
      map.fitBounds(boundsPoints, { padding: [45, 45], maxZoom: 12 });
    }
  }, [facilities, selectedFacility, farmerLocation, onSelectFacility]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-[420px] lg:h-[540px] rounded-2xl overflow-hidden border border-slate-200 z-10 relative bg-slate-100"
    />
  );
};

export default FacilityMap;
