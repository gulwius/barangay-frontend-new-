import { useState, useEffect, useRef, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const DEFAULT_CENTER = [14.5995, 120.9842] // Manila
const DEFAULT_ZOOM   = 13

async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error('Geocode failed')
  return res.json()
}

async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error('Reverse geocode failed')
  return res.json()
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(e) { onPick(e.latlng.lat, e.latlng.lng) },
  })
  return null
}

function FlyTo({ coords }) {
  const map = useMap()
  useEffect(() => {
    if (coords) map.flyTo(coords, 16, { duration: 1 })
  }, [coords, map])
  return null
}

export default function LocationPicker({ value, onChange }) {

  const [query, setQuery] = useState(value?.address || '')
  const [suggestions, setSuggestions] = useState([])
  const [marker, setMarker] = useState(
    value?.lat && value?.lng ? [value.lat, value.lng] : null
  )
  const [flyTo, setFlyTo] = useState(null)
  const [searching, setSearching] = useState(false)
  const debounceRef = useRef(null)

  const pick = useCallback(async (lat, lng, address) => {
    let addr = address
    if (!addr) {
      try {
        const r = await reverseGeocode(lat, lng)
        addr = r.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`
      } catch {
        addr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`
      }
    }
    setMarker([lat, lng])
    setFlyTo([lat, lng])
    setQuery(addr)
    setSuggestions([])
    onChange({ address: addr, lat, lng })
  }, [onChange])

  const handleSearchInput = (e) => {
    const val = e.target.value
    setQuery(val)
    onChange({ address: val, lat: null, lng: null })
    clearTimeout(debounceRef.current)
    if (val.trim().length < 3) { setSuggestions([]); return }
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const results = await geocode(val)
        setSuggestions(results)
      } catch { setSuggestions([]) }
      finally { setSearching(false) }
    }, 500)
  }

  const selectSuggestion = (s) => {
    pick(parseFloat(s.lat), parseFloat(s.lon), s.display_name)
  }

  const clearLocation = () => {
    setQuery('')
    setMarker(null)
    setFlyTo(null)
    setSuggestions([])
    onChange({ address: '', lat: null, lng: null })
  }

  return (
    <div className="space-y-2">
      {/* searchbar */}
      <div className="relative">
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={handleSearchInput}
              placeholder="Type address or click map to pin location…"
              className="w-full px-3 py-2 pr-8 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500"
            />
            {searching && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">…</span>
            )}
          </div>
          {(query || marker) && (
            <button
              type="button"
              onClick={clearLocation}
              className="px-2 py-1 rounded border border-gray-300 text-gray-400 hover:text-red-500 hover:border-red-300 text-xs transition"
              title="Clear location"
            >✕</button>
          )}
        </div>

        {/* dropdown suggestions */}
        {suggestions.length > 0 && (
          <ul className="absolute z-[1000] top-full left-0 right-0 mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-44 overflow-y-auto text-xs">
            {suggestions.map((s, i) => (
              <li
                key={i}
                onMouseDown={() => selectSuggestion(s)}
                className="px-3 py-2 cursor-pointer hover:bg-green-50 border-b border-gray-100 last:border-0 text-gray-700"
              >
                {s.display_name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* map */}
      <div className="rounded border border-gray-200 overflow-hidden" style={{ height: 220 }}>
        <MapContainer
          center={marker ?? DEFAULT_CENTER}
          zoom={marker ? 16 : DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onPick={pick} />
          {flyTo && <FlyTo coords={flyTo} />}
          {marker && <Marker position={marker} />}
        </MapContainer>
      </div>

      {marker && (
        <p className="text-[10px] text-gray-400">
          📍 {marker[0].toFixed(6)}, {marker[1].toFixed(6)} — Click elsewhere on the map to repin.
        </p>
      )}
    </div>
  )
}
