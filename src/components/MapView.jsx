// MapView.jsx — a reusable OpenStreetMap map (Leaflet + react-leaflet). No API key needed.
//
// Props:
//   markers: [{ id, position: [lat, lng], type: 'walker'|'start'|'destination'|'sos', label, popup }]
//   lines:   [{ id, positions: [[lat, lng], ...], variant: 'planned'|'walked' }]
//   follow:  [lat, lng] — if given, the map keeps panning to this point (live tracking)
//   height:  CSS height, e.g. 420
//   label:   text for screen readers describing the map
import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css' // map styles — loaded only with the pages that show a map

// We draw markers with HTML/CSS (divIcon) instead of Leaflet's default image icons,
// which are often broken in Vite builds — and this lets us use our own colours.
function makeIcon(type, label = '') {
  const safeLabel = String(label).replace(/[^A-Za-z0-9 ]/g, '') // only letters/numbers go into the HTML
  return L.divIcon({
    className: 'map-pin-wrapper',
    html: `<div class="map-pin map-pin-${type}">${safeLabel}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  })
}

const LINE_STYLE = {
  planned: { color: '#7A7356', weight: 4, dashArray: '8 10', opacity: 0.9 },
  walked: { color: '#514A36', weight: 6, opacity: 0.95 },
}

// Child component: pans the map when the followed point moves
function FollowPoint({ point }) {
  const map = useMap()
  const lat = point?.[0]
  const lng = point?.[1]
  useEffect(() => {
    if (lat != null && lng != null) map.panTo([lat, lng], { animate: true })
  }, [lat, lng, map])
  return null
}

// Child component: Leaflet measures its box when it starts. Inside a modal the box
// is still animating, so we ask Leaflet to measure again a moment later.
function FixSize() {
  const map = useMap()
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 300)
    return () => clearTimeout(timer)
  }, [map])
  return null
}

function MapView({ markers = [], lines = [], follow, height = 420, label = 'Map' }) {
  // Start zoomed so every marker is visible
  const points = markers.map((m) => m.position)
  const bounds = points.length > 1 ? L.latLngBounds(points) : null
  const center = points[0] || [33.7463, 72.7867] // COMSATS Wah as a fallback

  return (
    <div className="map-view" style={{ height }} role="region" aria-label={label}>
      <MapContainer
        bounds={bounds || undefined}
        boundsOptions={{ padding: [50, 50] }}
        center={bounds ? undefined : center}
        zoom={bounds ? undefined : 15}
        scrollWheelZoom={false} // so scrolling the page doesn't zoom the map by accident
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {lines.map((line) => (
          <Polyline key={line.id} positions={line.positions} pathOptions={LINE_STYLE[line.variant]} />
        ))}

        {markers.map((m) => (
          <Marker key={m.id} position={m.position} icon={makeIcon(m.type, m.label)} title={m.popup}>
            {m.popup && <Popup>{m.popup}</Popup>}
          </Marker>
        ))}

        {follow && <FollowPoint point={follow} />}
        <FixSize />
      </MapContainer>
    </div>
  )
}

export default MapView
