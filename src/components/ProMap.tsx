import { useEffect, useRef, useState } from 'react'
import maplibregl, { type Map as MLMap, type Marker } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Pro } from '../data/pros'
import type { ProType } from '../data/stages'
import { Icon } from './Icon'

// Free vector tiles with real building heights (OpenFreeMap, OpenStreetMap data). No key needed.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty'

// Small drawn icons per profession (stroke follows the pin's colour)
const glyph: Record<ProType, string> = {
  adviser: '<path d="M15 8.5A3 3 0 0 0 9.6 10v6.5H15M8 13h5" />',
  solicitor: '<path d="M12 5v14M7 19h10M6 8h12M6 8l-2.5 5h5zM18 8l-2.5 5h5z" />',
  surveyor: '<path d="M5 19h14M7 19v-6l5-4 5 4v6" /><path d="M10 19v-3h4v3" />',
  agent: '<path d="M6 20V5M6 6h11l-2.5 3L17 12H6" />',
  trades: '<path d="M14.5 6.5a3.5 3.5 0 0 0-4.6 4.6L5 16l3 3 4.9-4.9a3.5 3.5 0 0 0 4.6-4.6l-2.2 2.2-2.1-.7-.7-2.1z" />',
}

/** Recolour the free map so it sits inside the app: stone ground, sage parks, pale buildings */
function brand(map: MLMap) {
  const paint = (id: string, prop: string, v: unknown) => { try { map.setPaintProperty(id, prop, v) } catch { /* layer missing */ } }
  for (const l of map.getStyle().layers ?? []) {
    const id = l.id
    if (l.type === 'symbol' && (id.startsWith('poi') || id.includes('shield') || id.includes('one_way') || id === 'airport')) { map.setLayoutProperty(id, 'visibility', 'none'); continue }
    if (id === 'natural_earth') { map.setLayoutProperty(id, 'visibility', 'none'); continue }
    if (id === 'background') paint(id, 'background-color', '#F3F1EB')
    else if (l.type === 'fill' && (id.startsWith('park') || id.startsWith('landcover') || id === 'landuse_pitch' || id === 'landuse_cemetery')) { paint(id, 'fill-color', '#DCE8DF'); paint(id, 'fill-opacity', 1) }
    else if (l.type === 'fill' && id.startsWith('landuse')) paint(id, 'fill-color', '#EEEBE3')
    else if (id === 'water') paint(id, 'fill-color', '#C7DDD9')
    else if (id.startsWith('waterway')) paint(id, 'line-color', '#C7DDD9')
    else if (id === 'building') { paint(id, 'fill-color', '#E6E1D6'); try { map.setLayerZoomRange(id, 0, 13) } catch { /* fine */ } }
    else if (id === 'building-3d') {
      paint(id, 'fill-extrusion-color', ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0], 0, '#ECE7DC', 30, '#DCD5C6', 80, '#C9D6D1'])
      paint(id, 'fill-extrusion-opacity', 0.94)
      // Gentle height boost so two-storey streets read as 3D from above
      paint(id, 'fill-extrusion-height', ['*', ['coalesce', ['get', 'render_height'], 6], 1.5])
      paint(id, 'fill-extrusion-base', ['*', ['coalesce', ['get', 'render_min_height'], 0], 1.5])
    } else if (l.type === 'line' && id.includes('casing')) paint(id, 'line-color', '#E2DDD2')
    else if (l.type === 'line' && (id.includes('rail'))) paint(id, 'line-color', '#D6D1C6')
    else if (l.type === 'line' && (id.startsWith('road') || id.startsWith('bridge') || id.startsWith('tunnel'))) paint(id, 'line-color', id.includes('motorway') || id.includes('trunk') ? '#F6EBD2' : '#FFFFFF')
    else if (l.type === 'symbol') { paint(id, 'text-color', '#51605C'); paint(id, 'text-halo-color', '#F8F7F3') }
  }
}

function pinEl(p: Pro, onClick: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.setAttribute('aria-label', `${p.firm}, rated ${p.rating}`)
  b.className = 'pro-pin'
  b.innerHTML = `<span class="pro-pin-ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyph[p.type]}</svg></span>${p.rating.toFixed(1)}`
  b.addEventListener('click', (e) => { e.stopPropagation(); onClick() })
  // MapLibre positions the outer element with a transform, so the pin's own scale lives on the inner button
  const wrap = document.createElement('div')
  wrap.style.paddingBottom = '6px'
  wrap.appendChild(b)
  return wrap
}

interface Props { list: Pro[]; focus: string | null; home: { lat: number; lng: number }; onSelect: (id: string) => void; className?: string; style?: React.CSSProperties; top?: number }

export default function ProMap({ list, focus, home, onSelect, className, style, top = 132 }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const markers = useRef<Record<string, Marker>>({})
  const [tilt, setTilt] = useState(true)
  const [failed, setFailed] = useState(false)
  const select = useRef(onSelect)
  select.current = onSelect

  useEffect(() => {
    if (!box.current) return
    let m: MLMap
    try {
      m = new maplibregl.Map({
        container: box.current, style: STYLE, center: [home.lng, home.lat], zoom: 13.6, pitch: 58, bearing: -18,
        attributionControl: { compact: true }, maxPitch: 70, dragRotate: true, cooperativeGestures: false,
      })
    } catch { setFailed(true); return }
    m.touchZoomRotate.enableRotation()
    m.on('style.load', () => { brand(m); try { m.setLayerZoomRange('building-3d', 13, 24) } catch { /* fine */ } })
    m.on('load', () => box.current?.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'))
    m.on('error', () => { /* a missing tile is fine; the map keeps going */ })
    map.current = m
    return () => { m.remove(); map.current = null; markers.current = {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pins follow the filtered list
  useEffect(() => {
    const m = map.current
    if (!m) return
    const keep = new Set(list.map((p) => p.id))
    for (const [id, mk] of Object.entries(markers.current)) if (!keep.has(id)) { mk.remove(); delete markers.current[id] }
    for (const p of list) {
      if (markers.current[p.id]) continue
      markers.current[p.id] = new maplibregl.Marker({ element: pinEl(p, () => select.current(p.id)), anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(m)
      // The pin inside is the real button, so the wrapper MapLibre labels shouldn't be one too
      const w = markers.current[p.id].getElement(); w.removeAttribute('aria-label'); w.removeAttribute('role'); w.removeAttribute('tabindex')
    }
    if (!focus && list.length) {
      const fit = () => {
        const b = new maplibregl.LngLatBounds()
        b.extend([home.lng, home.lat])
        list.slice(0, 6).forEach((p) => b.extend([p.lng, p.lat])) // the list arrives nearest first
        m.fitBounds(b, { padding: { top: top + 30, bottom: 70, left: 40, right: 70 }, pitch: 45, bearing: -18, maxZoom: 15, duration: 900 })
      }
      if (m.loaded()) fit(); else m.once('load', fit)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])

  // The chosen pro: highlight the pin and swing the camera over to it
  useEffect(() => {
    for (const [id, mk] of Object.entries(markers.current)) { const el = mk.getElement(); el.firstElementChild?.classList.toggle('is-active', id === focus); el.style.zIndex = id === focus ? '5' : '' }
    const p = list.find((x) => x.id === focus)
    if (p && map.current) map.current.flyTo({ center: [p.lng, p.lat], zoom: 15.2, pitch: tilt ? 60 : 0, bearing: -24, duration: 1400, essential: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, list])

  const toggle = () => {
    const next = !tilt
    setTilt(next)
    map.current?.easeTo({ pitch: next ? 58 : 0, bearing: next ? -20 : 0, duration: 700 })
  }

  if (failed) return <div className={className} style={{ ...style, background: '#EEF2EF' }} />
  return (
    <div className={className} style={{ ...style, ["--map-ctrl-top" as string]: `${top + 62}px` }}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} />
      <button onClick={toggle} aria-pressed={tilt} aria-label={tilt ? 'Show flat map' : 'Show 3D map'}
        className="absolute right-4 z-10 size-11 rounded-full bg-white shadow-float grid place-items-center t-micro font-bold text-teal-900" style={{ top: top + 10 }}>
        {tilt ? '2D' : <Icon name="rotate" size={18} />}
      </button>
    </div>
  )
}
