import React, { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import { predictDelay, getRouteInfo, getWeatherCondition } from '../api/shipmentApi'
import { useAuth } from '../context/AuthContext'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'

// Fix for Leaflet default icons in React
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
})
L.Marker.prototype.options.icon = DefaultIcon

const CITIES = [
  'Mumbai','Delhi','Bangalore','Chennai','Kolkata','Hyderabad',
  'Ahmedabad','Pune','Jaipur','Surat','Bhubaneswar','Visakhapatnam',
  'Nagpur','Indore','Lucknow','Patna','Rourkela','Sambalpur','Cuttack','Puri',
  'Bhopal','Vadodara','Ludhiana','Agra','Nashik','Faridabad','Meerut','Rajkot',
  'Kochi','Varanasi','Srinagar','Amritsar','Guwahati','Chandigarh',
  // Ports (waterways)
  'Mumbai Port','Chennai Port','Kolkata Port','Kochi Port','Visakha Port',
  'Paradip Port','Haldia Port','Mormugao Port','Kandla Port','Mangalore Port',
  // Airports
  'Mumbai Airport','Delhi Airport','Bangalore Airport','Chennai Airport',
  'Hyderabad Airport','Kolkata Airport','Ahmedabad Airport','Pune Airport',
  'Goa Airport','Guwahati Airport',
]

const CARRIERS_BY_MODE = {
  road:  ['FedEx','DHL','Blue Dart','DTDC','Delhivery','Ecom Express','Ekart','Rivigo','SafeExpress'],
  water: ['Shipping Corp of India','Maersk','Hapag-Lloyd','MSC','COSCO','Evergreen'],
  air:   ['Air India Cargo','IndiGo Cargo','SpiceXpress','Lufthansa Cargo','Emirates SkyCargo','Qatar Airways Cargo'],
}

const TRANSPORT_MAP = {
  'Standard Class': 'road', 'Second Class': 'road', 'First Class': 'road', 'Same Day': 'road',
  'Waterways': 'water', 'Airways': 'air',
}

const TRANSPORT_ICONS = { road: '🚛', water: '🚢', air: '✈️' }

const RISK_COLORS_BG = { High: 'rgba(239,68,68,0.12)', Medium: 'rgba(245,158,11,0.12)', Low: 'rgba(16,185,129,0.12)' }
const RISK_COLORS_FG = { High: '#f87171', Medium: '#fbbf24', Low: '#34d399' }

function probColor(p) {
  if (p >= 0.70) return '#ef4444'
  if (p >= 0.45) return '#f59e0b'
  return '#10b981'
}

// ─── Sub-Component: Map View ──────────────────────────────────────────────────
function RecenterMap({ origin, destination }) {
  const map = useMap()
  useEffect(() => {
    if (origin && destination) {
      const bounds = L.latLngBounds([origin[1], origin[0]], [destination[1], destination[0]])
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [origin, destination, map])
  return null
}

// Route color palette — vivid and distinct
const ROUTE_STYLES = [
  { color: '#2563eb', weight: 5, opacity: 0.95, dashArray: null,    label: 'Shortest Route',    icon: '🔵' },
  { color: '#f97316', weight: 4, opacity: 0.92, dashArray: '12, 7', label: 'Alternate Route 1', icon: '🟠' },
  { color: '#22c55e', weight: 4, opacity: 0.92, dashArray: '5, 5',  label: 'Alternate Route 2', icon: '🟢' },
]

// ── Draggable Route Options Panel ────────────────────────────────────────────
function DraggableRoutePanel({ sorted, activeRoute, setActiveRoute }) {
  const [pos, setPos]         = useState({ x: 10, y: 10 })
  const [dragging, setDragging] = useState(false)
  const dragRef               = useRef(null)

  const onMouseDown = (e) => {
    if (!e.target.closest('[data-drag-handle]')) return
    e.preventDefault()
    dragRef.current = { mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y }
    setDragging(true)
  }

  useEffect(() => {
    if (!dragging) return
    const move = (e) => {
      const { mx, my, px, py } = dragRef.current
      setPos({ x: Math.max(0, px + e.clientX - mx), y: Math.max(0, py + e.clientY - my) })
    }
    const up = () => setDragging(false)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
  }, [dragging])

  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        position: 'absolute', top: pos.y, left: pos.x, zIndex: 1000,
        background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(8px)',
        borderRadius: 14, border: '1px solid rgba(0,0,0,0.08)',
        boxShadow: dragging ? '0 16px 48px rgba(0,0,0,0.24)' : '0 4px 20px rgba(0,0,0,0.13)',
        minWidth: 235, overflow: 'hidden',
        transition: dragging ? 'none' : 'box-shadow 0.2s',
        userSelect: 'none',
      }}
    >
      {/* Drag handle header */}
      <div
        data-drag-handle="true"
        style={{
          padding: '10px 14px 8px', borderBottom: '1px solid #f1f5f9',
          display: 'flex', alignItems: 'center', gap: 8,
          cursor: dragging ? 'grabbing' : 'grab', background: '#f8fafc',
        }}
      >
        <span style={{ fontSize: 14 }}>🗺️</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>Route Options</span>
        <span style={{ marginLeft: 'auto', fontSize: 14, color: '#94a3b8', lineHeight: 1 }}>⠿</span>
      </div>

      {/* Route list */}
      <div style={{ padding: '8px 10px 6px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {sorted.map((route, i) => {
          const style    = ROUTE_STYLES[i] || ROUTE_STYLES[2]
          const isActive = i === activeRoute
          return (
            <div
              key={i}
              onClick={() => setActiveRoute(i)}
              style={{
                cursor: 'pointer', padding: '8px 10px', borderRadius: 10,
                background: isActive ? `${style.color}14` : 'transparent',
                border: `1.5px solid ${isActive ? style.color : 'transparent'}`,
                transition: 'all 0.18s',
              }}
            >
              {/* Label + SVG line preview */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="28" height="10" viewBox="0 0 28 10" style={{ flexShrink: 0 }}>
                  <line x1="0" y1="5" x2="28" y2="5"
                    stroke={style.color}
                    strokeWidth={i === 0 ? 3.5 : 3}
                    strokeDasharray={i === 1 ? '8,5' : i === 2 ? '4,4' : 'none'}
                    strokeLinecap="round"
                  />
                </svg>
                <span style={{ fontSize: 12.5, fontWeight: isActive ? 700 : 500, color: isActive ? style.color : '#334155' }}>
                  {route.label || style.label}
                </span>
                {isActive && (
                  <span style={{
                    marginLeft: 'auto', fontSize: 9, fontWeight: 700,
                    background: style.color, color: '#fff',
                    borderRadius: 4, padding: '1px 5px', letterSpacing: 0.4,
                  }}>ACTIVE</span>
                )}
              </div>
              {/* Metrics — always visible for EVERY route */}
              <div style={{
                marginTop: 4, marginLeft: 36,
                fontSize: 11, color: isActive ? '#475569' : '#94a3b8',
                display: 'flex', gap: 12,
              }}>
                <span>📏 {route.distance_km} km</span>
                <span>⏱ {(route.travel_time_minutes / 60).toFixed(1)} hrs</span>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ padding: '4px 14px 8px', fontSize: 10, color: '#cbd5e1', textAlign: 'center' }}>
        Drag panel · Click route to select
      </div>
    </div>
  )
}

function MapView({ routingInfo, activeRoute, setActiveRoute, sortedRoutes }) {
  if (!routingInfo || !routingInfo.origin_coords) return null

  const origin = [routingInfo.origin_coords[1], routingInfo.origin_coords[0]]
  const dest   = [routingInfo.dest_coords[1],   routingInfo.dest_coords[0]]

  return (
    <div className="map-container" style={{ position: 'relative' }}>
      <MapContainer center={origin} zoom={5} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <RecenterMap origin={routingInfo.origin_coords} destination={routingInfo.dest_coords} />

        {/* Inactive routes rendered first (bottom layer) */}
        {sortedRoutes.map((route, i) => {
          if (i === activeRoute) return null
          const style     = ROUTE_STYLES[i] || ROUTE_STYLES[2]
          const positions = route.geometry.map(c => [c[1], c[0]])
          return (
            <Polyline key={`bg-${i}`} positions={positions}
              pathOptions={{
                color:     style.color,
                weight:    style.weight,
                opacity:   i === 0 ? 0.28 : 0.60,
                dashArray: style.dashArray,
              }}
              eventHandlers={{ click: () => setActiveRoute(i) }}
            >
              <Tooltip sticky>
                <div style={{ fontSize: 12, lineHeight: 1.7 }}>
                  <b style={{ color: style.color }}>{route.label || style.label}</b><br />
                  📏 {route.distance_km} km &nbsp;·&nbsp; ⏱ {(route.travel_time_minutes / 60).toFixed(1)} hrs
                </div>
              </Tooltip>
            </Polyline>
          )
        })}

        {/* Active route rendered last (top layer — fully opaque) */}
        {(() => {
          const route = sortedRoutes[activeRoute]
          if (!route) return null
          const style     = ROUTE_STYLES[activeRoute] || ROUTE_STYLES[2]
          const positions = route.geometry.map(c => [c[1], c[0]])
          return (
            <Polyline key={`active-${activeRoute}`} positions={positions}
              pathOptions={{
                color:     style.color,
                weight:    style.weight + 2,
                opacity:   style.opacity,
                dashArray: style.dashArray,
              }}
            >
              <Tooltip sticky>
                <div style={{ fontSize: 12, lineHeight: 1.7 }}>
                  <b style={{ color: style.color }}>{route.label || style.label}</b><br />
                  📏 {route.distance_km} km &nbsp;·&nbsp; ⏱ {(route.travel_time_minutes / 60).toFixed(1)} hrs
                </div>
              </Tooltip>
            </Polyline>
          )
        })()}

        <Marker position={origin}>
          <Popup>📦 Origin: <b>{routingInfo.origin_city}</b></Popup>
        </Marker>
        <Marker position={dest}>
          <Popup>🏁 Destination: <b>{routingInfo.dest_city || 'Target'}</b></Popup>
        </Marker>
      </MapContainer>

      {/* Draggable floating panel */}
      <DraggableRoutePanel sorted={sortedRoutes} activeRoute={activeRoute} setActiveRoute={setActiveRoute} />
    </div>
  )
}

function PredictionGauge({ probability }) {
  const probPct = (probability * 100).toFixed(1)
  const data = [
    { name: 'Risk', value: Math.min(probability * 100, 100) },
    { name: 'Safe', value: 100 - Math.min(probability * 100, 100) }
  ]

  const getColor = (p) => {
    if (p >= 0.70) return '#ef4444'
    if (p >= 0.45) return '#f59e0b'
    return '#10b981'
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: 220, marginTop: 10 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%" cy="85%"
            innerRadius={70}
            outerRadius={95}
            startAngle={180}
            endAngle={0}
            dataKey="value"
            stroke="none"
          >
            <Cell fill="url(#predictGaugeGradient)" />
            <Cell fill="rgba(0,0,0,0.05)" />
          </Pie>
          <defs>
            <linearGradient id="predictGaugeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>
        </PieChart>
      </ResponsiveContainer>
      <div style={{
        position: 'absolute', bottom: '15%', left: '50%', transform: 'translateX(-50%)',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: getColor(probability) }}>{probPct}%</div>
        <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
          Delay Risk
        </div>
      </div>
    </div>
  )
}

export default function PredictForm() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    originCity: 'Mumbai', destinationCity: 'Delhi',
    shippingMode: 'Standard Class', carrierName: 'FedEx',
    shipmentDate: new Date().toISOString().slice(0, 10),
    slaDeliveryDays: 5,
  })
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState(null)
  const [autoLoading, setAutoLoading] = useState(false)
  const [activeRoute, setActiveRoute] = useState(0)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const transportType = TRANSPORT_MAP[form.shippingMode] || 'road'
  const filteredCarriers = CARRIERS_BY_MODE[transportType] || []

  // ─── Auto-Fill Logic ──────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchTelemetry = async () => {
      if (form.originCity === form.destinationCity) return
      setAutoLoading(true)
      try {
        const res = await getRouteInfo(form.originCity, form.destinationCity, form.shippingMode)
        if (res.data) {
          setForm(f => ({
            ...f,
            slaDeliveryDays: res.data.suggested_sla_days || f.slaDeliveryDays
          }))
        }
      } catch (err) {
        console.warn('Auto-fill telemetry failed', err)
      } finally {
        setAutoLoading(false)
      }
    }
    const timer = setTimeout(fetchTelemetry, 600) // Debounce
    return () => clearTimeout(timer)
  }, [form.originCity, form.destinationCity, form.shippingMode])

  // Ensure carrier is valid for mode when mode changes
  useEffect(() => {
    if (!filteredCarriers.includes(form.carrierName)) {
      setForm(f => ({ ...f, carrierName: filteredCarriers[0] || '' }))
    }
  }, [transportType, filteredCarriers])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await predictDelay({
        origin_city:       form.originCity,
        destination_city:  form.destinationCity,
        shipping_mode:     form.shippingMode,
        transport_type:    transportType,
        carrier_name:      form.carrierName,
        shipment_date:     form.shipmentDate,
        sla_delivery_days: parseInt(form.slaDeliveryDays, 10),
      })
      setResult(res.data)
      setActiveRoute(0) // Reset to primary route on new prediction
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.error || 'Failed to connect to AI service.')
    } finally { setLoading(false) }
  }

  const prob    = result?.delay_probability ?? 0
  const probPct = (prob * 100).toFixed(1)

  // Sort and derive routes consistently
  const routes      = result?.routing_info?.routes || (result?.routing_info ? [result.routing_info] : [])
  const sortedRoutes = [...routes].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
  const currentRoute = sortedRoutes[activeRoute] || sortedRoutes[0]

  const currentTravelHrs = currentRoute ? (currentRoute.travel_time_minutes / 60) : 0
  const slaHours = parseInt(form.slaDeliveryDays, 10) * 24
  const delayHrs = result?.predicted_delay_hours || 0
  const currentBuffer = currentRoute ? (slaHours - (currentTravelHrs + delayHrs)).toFixed(1) : 0

  return (
    <div>
      <div className="page-title">🔮 Predict Shipment Delay</div>
      <div className="page-subtitle">
        AI-powered delay prediction — results auto-saved to your shipment history
      </div>

      {result?.early_warning && (
        <div className="alert-banner">
          <span className="alert-icon">🚨</span>
          <div>
            <div className="alert-title">High probability of shipment delay detected.</div>
            <div className="alert-msg">{result.recommended_action}</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="card-title">Shipment Details</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            {TRANSPORT_ICONS[transportType]}
            <span style={{ color: 'var(--text-muted)' }}>
              {transportType === 'air' ? 'Airways' : transportType === 'water' ? 'Waterways' : 'Road'}
            </span>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Origin City / Port / Airport</label>
              <select className="form-select" value={form.originCity} onChange={set('originCity')}>
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Destination City / Port / Airport</label>
              <select className="form-select" value={form.destinationCity} onChange={set('destinationCity')}>
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Shipping Mode</label>
              <select className="form-select" value={form.shippingMode} onChange={set('shippingMode')}>
                <optgroup label="🚛 Road">
                  <option>Standard Class</option>
                  <option>Second Class</option>
                  <option>First Class</option>
                  <option>Same Day</option>
                </optgroup>
                <optgroup label="🚢 Waterways">
                  <option>Waterways</option>
                </optgroup>
                <optgroup label="✈️ Airways">
                  <option>Airways</option>
                </optgroup>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Carrier / Airline / Shipping Line</label>
              <select className="form-select" value={form.carrierName} onChange={set('carrierName')}>
                {filteredCarriers.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Shipment Date</label>
              <input className="form-input" type="date" value={form.shipmentDate} onChange={set('shipmentDate')} />
            </div>
            <div className="form-group">
              <label className="form-label">SLA Delivery Days</label>
              <input className="form-input" type="number" min="1" max="90"
                value={form.slaDeliveryDays} onChange={set('slaDeliveryDays')} />
            </div>
          </div>

          <div style={{ marginTop: 20, display: 'flex', gap: 12, alignItems: 'center' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" />&#160;Analyzing…</> : '🚀 Predict Delay Risk'}
            </button>
            {error && <span style={{ color: '#f87171', fontSize: 13 }}>{error}</span>}
          </div>
        </form>
      </div>

      {result && (
        <div className="card" style={{ marginTop: 24, padding: 0, overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '24px 30px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 22 }}>📋</span>
              <div>
                <div className="card-title">Prediction Result</div>
                <div className="card-subtitle">AI analysis of {form.carrierName} performance on this route</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
               <div className={`status-badge ${prob > 0.4 ? 'status-warning' : 'status-success'}`} style={{ padding: '6px 16px' }}>
                 {prob > 0.6 ? 'High Risk' : prob > 0.3 ? 'Medium Risk' : 'Low Risk'}
               </div>
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', minHeight: 450 }}>
            {/* Left Column: Map */}
            <div style={{ borderRight: '1px solid var(--border)', position: 'relative', background: '#f8fafc' }}>
              <MapView 
                routingInfo={result.routing_info} 
                activeRoute={activeRoute} 
                setActiveRoute={setActiveRoute} 
                sortedRoutes={sortedRoutes}
              />
            </div>

            {/* Right Column: Visualization & Stats */}
            <div style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: 24, background: 'var(--bg-card)' }}>
              <div>
                <label className="form-label" style={{ marginBottom: 15, display: 'block' }}>Risk Visualization</label>
                <PredictionGauge probability={prob} />
              </div>

              <div style={{ marginTop: 'auto' }}>
                <label className="form-label" style={{ marginBottom: 15, display: 'block' }}>Route Metrics</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>DISTANCE</span>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{currentRoute?.distance_km} <small style={{ fontSize: 11 }}>KM</small></span>
                  </div>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>TRAVEL TIME</span>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{currentTravelHrs.toFixed(1)} <small style={{ fontSize: 11 }}>HRS</small></span>
                  </div>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>DELAY RISK</span>
                    <span style={{ fontSize: 18, fontWeight: 700, color: prob > 0.4 ? 'var(--warning)' : 'inherit' }}>
                      {delayHrs.toFixed(1)} <small style={{ fontSize: 11 }}>HRS</small>
                    </span>
                  </div>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>WEATHER</span>
                    <span style={{ fontSize: 15, fontWeight: 600, textTransform: 'capitalize' }}>
                      {result.weather?.description || 'Clear'}
                    </span>
                  </div>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>SLA TARGET</span>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{slaHours} <small style={{ fontSize: 11 }}>HRS</small></span>
                  </div>
                  <div className="stat-card" style={{ padding: '14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4, background: 'rgba(var(--success-rgb), 0.05)' }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5 }}>SLA BUFFER</span>
                    <span style={{ fontSize: 18, fontWeight: 800, color: currentBuffer < 0 ? 'var(--danger)' : 'var(--success)' }}>
                      {currentBuffer > 0 ? `+${currentBuffer}h` : `${currentBuffer}h`}
                    </span>
                  </div>
                </div>
                <div style={{ marginTop: 12, fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', opacity: 0.8 }}>
                  Math: {slaHours}h Target - ({currentTravelHrs.toFixed(1)}h Travel + {delayHrs.toFixed(1)}h Delay) = {currentBuffer}h Buffer
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
