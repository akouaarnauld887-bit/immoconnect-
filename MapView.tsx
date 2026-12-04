import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

const DEFAULT_CENTER: [number, number] = [-4.2634, 15.2429]; // Brazzaville

interface MapPoint {
  id: string;
  title: string;
  priceLabel: string;
  latitude: number | null;
  longitude: number | null;
  image?: string;
}

function fitBounds(points: MapPoint[], map: L.Map) {
  const coords = points
    .filter((p) => p.latitude != null && p.longitude != null)
    .map((p) => [p.latitude as number, p.longitude as number] as [number, number]);
  if (coords.length === 0) return;
  if (coords.length === 1) {
    map.setView(coords[0], 13);
    return;
  }
  map.fitBounds(L.latLngBounds(coords).pad(0.25));
}

export function LeafletMapWrapper({ points }: { points: MapPoint[] }) {
  return (
    <div className="h-[440px] w-full overflow-hidden rounded-2xl border border-gray-200">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitHelper points={points} />
        {points
          .filter((p) => p.latitude != null && p.longitude != null)
          .map((p) => (
            <Marker
              key={p.id}
              position={[p.latitude as number, p.longitude as number]}
              icon={pinIcon}
            >
              <Popup>
                <div style={{ minWidth: 160 }}>
                  {p.image && (
                    <img
                      src={p.image}
                      alt={p.title}
                      style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 6 }}
                    />
                  )}
                  <div style={{ fontWeight: 700, marginTop: 6 }}>{p.title}</div>
                  <div style={{ color: '#0b1a24' }}>{p.priceLabel}</div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}

function FitHelper({ points }: { points: MapPoint[] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!done.current && points.length > 0) {
      fitBounds(points, map);
      done.current = true;
    }
  }, [points, map]);
  return null;
}

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="background:#c99a2e;width:16px;height:16px;border-radius:50%;border:3px solid #0b1a24;box-shadow:0 1px 6px rgba(0,0,0,.4)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export default LeafletMapWrapper;

