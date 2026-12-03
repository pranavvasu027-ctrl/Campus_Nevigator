import React, { useState, useRef, useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  ZoomIn, ZoomOut, RotateCcw, MapPin, AlertTriangle,
  Accessibility, Network, Layers, Satellite, Moon, Map as MapIcon
} from 'lucide-react';

const CATEGORY_COLORS = {
  academic: '#2563eb',
  laboratories: '#0891b2',
  administration: '#4f46e5',
  accommodation: '#d97706',
  food: '#ea580c',
  medical: '#dc2626',
  recreation: '#059669',
};

const IITB_DEFAULT_CENTER = [19.1322, 72.9125];
const IITB_DEFAULT_ZOOM = 16;

const TILE_LAYERS = {
  osm: {
    label: 'IITB Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  dark: {
    label: 'Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; IIT Bombay Powai',
    maxZoom: 19,
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function CampusMap({
  locations = [],
  walkways = [],
  blockedWalkways = [],
  activeRoute = null,
  alternativeRoute = null,
  showAlternative = false,
  source = '',
  destination = '',
  onSelectLocation = null,
  onToggleBlockWalkway = null,
  highlightedLocation = null,
}) {
  const [viewMode, setViewMode] = useState('campus'); // 'campus' | 'graph'
  const [mapStyle, setMapStyle] = useState('osm'); // 'osm' | 'dark' | 'satellite'
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const edgesLayerRef = useRef(null);
  const labelsLayerRef = useRef(null);
  const nodesLayerRef = useRef(null);
  const hasFitBoundsRef = useRef(false);

  const onSelectRef = useRef(onSelectLocation);
  const onToggleBlockRef = useRef(onToggleBlockWalkway);
  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);
  useEffect(() => {
    onToggleBlockRef.current = onToggleBlockWalkway;
  }, [onToggleBlockWalkway]);

  const locMap = useMemo(() => {
    const map = {};
    locations.forEach((loc) => {
      map[loc.id] = loc;
    });
    return map;
  }, [locations]);

  const activeEdgeIds = useMemo(
    () => new Set(activeRoute?.edge_ids || []),
    [activeRoute]
  );

  const activeNodeIds = useMemo(
    () => new Set(activeRoute?.path_nodes || []),
    [activeRoute]
  );

  const altEdgeIds = useMemo(
    () => new Set(showAlternative ? alternativeRoute?.edge_ids || [] : []),
    [alternativeRoute, showAlternative]
  );

  const blockedSet = useMemo(() => new Set(blockedWalkways), [blockedWalkways]);

  const vertexDegrees = useMemo(() => {
    const degs = {};
    locations.forEach((loc) => {
      degs[loc.id] = 0;
    });
    walkways.forEach((w) => {
      if (!blockedSet.has(w.id)) {
        if (degs[w.source] !== undefined) degs[w.source]++;
        if (degs[w.destination] !== undefined) degs[w.destination]++;
      }
    });
    return degs;
  }, [locations, walkways, blockedSet]);

  const vertexNotationMap = useMemo(() => {
    const nmap = {};
    locations.forEach((loc, idx) => {
      nmap[loc.id] = `v${idx + 1}`;
    });
    return nmap;
  }, [locations]);

  // 1. Initialize Leaflet map centered on IIT Bombay
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: IITB_DEFAULT_CENTER,
      zoom: IITB_DEFAULT_ZOOM,
      zoomControl: false,
      minZoom: 14,
      maxZoom: 19,
    });

    const cfg = TILE_LAYERS.osm;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    edgesLayerRef.current = L.layerGroup().addTo(map);
    labelsLayerRef.current = L.layerGroup().addTo(map);
    nodesLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      edgesLayerRef.current = null;
      labelsLayerRef.current = null;
      nodesLayerRef.current = null;
      hasFitBoundsRef.current = false;
    };
  }, []);

  // 2. Switch background map tile layer (IITB OSM / Dark / Satellite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.osm;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [mapStyle]);

  // 3. Fit initial bounds to all IIT Bombay locations once loaded
  useEffect(() => {
    const map = mapRef.current;
    if (!map || hasFitBoundsRef.current || locations.length === 0) return;

    const coords = locations
      .filter((l) => typeof l.lat === 'number' && typeof l.lng === 'number')
      .map((l) => [l.lat, l.lng]);

    if (coords.length > 0) {
      map.fitBounds(L.latLngBounds(coords), { padding: [55, 55], maxZoom: 16 });
      hasFitBoundsRef.current = true;
    }
  }, [locations]);

  // 4. Fly to searched/highlighted IIT Bombay building
  useEffect(() => {
    if (highlightedLocation && locMap[highlightedLocation]) {
      const loc = locMap[highlightedLocation];
      setSelectedNodeDetails(loc);
      if (mapRef.current && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        mapRef.current.flyTo([loc.lat, loc.lng], 17, { duration: 0.6 });
      }
    }
  }, [highlightedLocation, locMap]);

  // 5. Render walkways (edges) and midpoint badges on Leaflet
  useEffect(() => {
    const edgesGroup = edgesLayerRef.current;
    const labelsGroup = labelsLayerRef.current;
    if (!edgesGroup || !labelsGroup) return;

    edgesGroup.clearLayers();
    labelsGroup.clearLayers();

    // Sort so active & alternative routes draw on top of base walkways
    const orderedWalkways = [...walkways].sort((a, b) => {
      const rank = (w) => {
        if (activeEdgeIds.has(w.id)) return 3;
        if (altEdgeIds.has(w.id)) return 2;
        if (blockedSet.has(w.id)) return 1;
        return 0;
      };
      return rank(a) - rank(b);
    });

    orderedWalkways.forEach((w) => {
      const src = locMap[w.source];
      const dst = locMap[w.destination];
      if (!src || !dst || typeof src.lat !== 'number' || typeof dst.lat !== 'number') return;

      const latlngs = [
        [src.lat, src.lng],
        [dst.lat, dst.lng],
      ];
      const isBlocked = blockedSet.has(w.id);
      const isActive = activeEdgeIds.has(w.id);
      const isAlt = altEdgeIds.has(w.id);
      const isAccessible = w.is_accessible !== false;

      let color = mapStyle === 'osm' ? '#334155' : '#64748b';
      let weight = 3.5;
      let dashArray = null;
      let opacity = 0.72;

      if (isBlocked) {
        color = '#ef4444';
        weight = 4.5;
        dashArray = '8 7';
        opacity = 0.95;
      } else if (isActive) {
        color = '#10b981';
        weight = 6.5;
        opacity = 1;
      } else if (isAlt) {
        color = '#f59e0b';
        weight = 5;
        dashArray = '9 6';
        opacity = 0.95;
      } else if (!isAccessible) {
        color = '#a855f7';
        weight = 3.5;
        dashArray = '4 6';
        opacity = 0.85;
      }

      // High-contrast casing under active or alt routes so they pop over OSM/Satellite tiles
      if (isActive || isAlt || isBlocked) {
        L.polyline(latlngs, {
          color: '#020617',
          weight: weight + 4,
          opacity: 0.65,
          dashArray: dashArray || undefined,
          interactive: false,
        }).addTo(edgesGroup);
      }

      const visibleLine = L.polyline(latlngs, {
        color,
        weight,
        opacity,
        dashArray: dashArray || undefined,
        lineCap: 'round',
        interactive: false,
      }).addTo(edgesGroup);

      // Wide invisible hit-target polyline for reliable clicking & hovering
      const hitLine = L.polyline(latlngs, {
        color: '#000000',
        weight: 18,
        opacity: 0,
      }).addTo(edgesGroup);

      hitLine.on('click', () => {
        if (onToggleBlockRef.current) onToggleBlockRef.current(w.id);
      });
      hitLine.on('mouseover', () => {
        visibleLine.setStyle({ weight: weight + 2, opacity: 1 });
        setHoveredEdge(w);
      });
      hitLine.on('mouseout', () => {
        visibleLine.setStyle({ weight, opacity });
        setHoveredEdge(null);
      });

      // Midpoint badge
      const midLat = (src.lat + dst.lat) / 2;
      const midLng = (src.lng + dst.lng) / 2;

      if (isBlocked) {
        const blockedIcon = L.divIcon({
          className: 'iitb-div-icon',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
          html: `<div style="width:20px;height:20px;border-radius:9999px;background:#991b1b;border:2px solid #fca5a5;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;box-shadow:0 2px 6px rgba(0,0,0,0.6);">✕</div>`,
        });
        const badge = L.marker([midLat, midLng], { icon: blockedIcon }).addTo(labelsGroup);
        badge.on('click', () => onToggleBlockRef.current && onToggleBlockRef.current(w.id));
      } else if (isActive || viewMode === 'graph') {
        const bg = isActive ? '#064e3b' : isAlt ? '#78350f' : '#0f172a';
        const border = isActive ? '#10b981' : isAlt ? '#f59e0b' : '#38bdf8';
        const fg = isActive ? '#6ee7b7' : isAlt ? '#fde68a' : '#bae6fd';
        const text = viewMode === 'graph' ? `w=${w.distance_meters}m` : `${w.distance_meters}m`;

        const pillIcon = L.divIcon({
          className: 'iitb-div-icon',
          iconSize: [54, 18],
          iconAnchor: [27, 9],
          html: `<div style="padding:1px 6px;border-radius:9999px;background:${bg};border:1.5px solid ${border};color:${fg};font-size:9px;font-weight:700;font-family:ui-monospace,monospace;text-align:center;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,0.55);">${escapeHtml(text)}</div>`,
        });
        L.marker([midLat, midLng], { icon: pillIcon, interactive: false }).addTo(labelsGroup);
      }
    });
  }, [walkways, locMap, blockedSet, activeEdgeIds, altEdgeIds, viewMode, mapStyle]);

  // 6. Render campus locations (vertices) on Leaflet
  useEffect(() => {
    const nodesGroup = nodesLayerRef.current;
    if (!nodesGroup) return;

    nodesGroup.clearLayers();

    locations.forEach((loc, idx) => {
      if (typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return;

      const isSource = source === loc.id;
      const isDestination = destination === loc.id;
      const isSelected = selectedNodeDetails?.id === loc.id;
      const isHighlighted = highlightedLocation === loc.id;
      const isOnRoute = activeNodeIds.has(loc.id);
      const vertexLabel = vertexNotationMap[loc.id] || `v${idx + 1}`;
      const deg = vertexDegrees[loc.id] ?? 0;
      const catColor = CATEGORY_COLORS[loc.category] || '#64748b';

      const ringColor = isSource
        ? '#34d399'
        : isDestination
        ? '#f87171'
        : isOnRoute
        ? '#10b981'
        : isSelected
        ? '#38bdf8'
        : viewMode === 'graph'
        ? '#0ea5e9'
        : catColor;

      const fillColor = isSource
        ? '#065f46'
        : isDestination
        ? '#991b1b'
        : '#0f172a';

      const coreColor = isSource ? '#10b981' : isDestination ? '#ef4444' : catColor;
      const size = isSource || isDestination || isSelected ? 26 : 22;

      const topBadgeHtml = isSource
        ? `<div style="margin-bottom:3px;padding:1px 6px;border-radius:9999px;background:#047857;border:1px solid #34d399;color:#fff;font-size:8.5px;font-weight:800;letter-spacing:0.04em;box-shadow:0 2px 6px rgba(0,0,0,0.6);">START</div>`
        : isDestination
        ? `<div style="margin-bottom:3px;padding:1px 6px;border-radius:9999px;background:#b91c1c;border:1px solid #fca5a5;color:#fff;font-size:8.5px;font-weight:800;letter-spacing:0.04em;box-shadow:0 2px 6px rgba(0,0,0,0.6);">TARGET</div>`
        : viewMode === 'graph'
        ? `<div style="margin-bottom:3px;padding:0px 5px;border-radius:4px;background:rgba(15,23,42,0.92);border:1px solid #38bdf8;color:#38bdf8;font-size:8px;font-weight:700;font-family:ui-monospace,monospace;">deg=${deg}</div>`
        : '';

      const pulseHtml =
        isSource || isDestination || isHighlighted
          ? `<span style="position:absolute;inset:-6px;border-radius:9999px;background:${
              isSource ? 'rgba(16,185,129,0.35)' : isDestination ? 'rgba(239,68,68,0.35)' : 'rgba(56,189,248,0.35)'
            };animation:ping 1.6s cubic-bezier(0,0,0.2,1) infinite;"></span>`
          : '';

      const coreHtml =
        viewMode === 'graph'
          ? `<span style="color:${isSource || isDestination ? '#fff' : isOnRoute ? '#34d399' : '#38bdf8'};font-size:9px;font-weight:800;font-family:ui-monospace,monospace;">${escapeHtml(vertexLabel)}</span>`
          : `<span style="width:9px;height:9px;border-radius:9999px;background:${coreColor};display:block;"></span>`;

      const labelText =
        viewMode === 'graph'
          ? `${vertexLabel}: ${loc.short_name || loc.name}`
          : loc.short_name || loc.name;

      const html = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;pointer-events:auto;">
          ${topBadgeHtml}
          <div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;background:${fillColor};border:2.5px solid ${ringColor};display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.65);">
            ${pulseHtml}
            ${coreHtml}
          </div>
          <div style="margin-top:3px;padding:1px 6px;border-radius:5px;background:rgba(15,23,42,0.88);border:1px solid #334155;color:#e2e8f0;font-size:9.5px;font-weight:600;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,0.55);">
            ${escapeHtml(labelText)}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'iitb-div-icon',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html,
      });

      const marker = L.marker([loc.lat, loc.lng], {
        icon,
        zIndexOffset: isSource || isDestination || isSelected ? 500 : 100,
      }).addTo(nodesGroup);

      marker.on('click', () => {
        setSelectedNodeDetails(loc);
        if (onSelectRef.current) onSelectRef.current(loc);
      });
    });
  }, [
    locations,
    source,
    destination,
    selectedNodeDetails,
    highlightedLocation,
    activeNodeIds,
    vertexDegrees,
    vertexNotationMap,
    viewMode,
  ]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    const coords = locations
      .filter((l) => typeof l.lat === 'number' && typeof l.lng === 'number')
      .map((l) => [l.lat, l.lng]);
    if (coords.length > 0) {
      map.fitBounds(L.latLngBounds(coords), { padding: [55, 55], maxZoom: 16 });
    } else {
      map.setView(IITB_DEFAULT_CENTER, IITB_DEFAULT_ZOOM);
    }
  };

  return (
    <div className="relative w-full h-[640px] bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-slate-800 select-none">
      {/* Leaflet Map Container (Real IIT Bombay Campus Background) */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Map Header / Floating Banner */}
      <div className="absolute top-3 left-3 right-14 z-[1000] flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl px-3 py-1.5 shadow-lg flex items-center gap-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold text-slate-100">
            IIT Bombay • Powai
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300 font-mono text-[11px]">
            |V|={locations.length} • |E|={Math.max(0, walkways.length - blockedSet.size)}
          </span>
        </div>

        {/* View Mode Switcher (Campus vs Graph G=(V,E)) */}
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1 flex items-center gap-1 shadow-lg text-xs">
          <button
            onClick={() => setViewMode('campus')}
            className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'campus'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Campus</span>
          </button>
          <button
            onClick={() => setViewMode('graph')}
            className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'graph'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Graph G=(V,E)</span>
          </button>
        </div>

        {/* Background Map Layer Switcher */}
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1 flex items-center gap-1 shadow-lg text-xs">
          <button
            onClick={() => setMapStyle('osm')}
            title="OpenStreetMap IIT Bombay Campus Map"
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
              mapStyle === 'osm'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapIcon className="w-3 h-3" />
            <span>OSM Map</span>
          </button>
          <button
            onClick={() => setMapStyle('dark')}
            title="Dark Campus Street Map"
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
              mapStyle === 'dark'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-3 h-3" />
            <span>Dark</span>
          </button>
          <button
            onClick={() => setMapStyle('satellite')}
            title="IIT Bombay Satellite Imagery"
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
              mapStyle === 'satellite'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Satellite className="w-3 h-3" />
            <span>Satellite</span>
          </button>
        </div>

        {blockedSet.size > 0 && (
          <div className="pointer-events-auto bg-red-950/90 border border-red-800/80 text-red-200 text-xs px-3 py-1.5 rounded-xl font-medium shadow-md flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span>{blockedSet.size} Blocked</span>
          </div>
        )}
      </div>

      {/* Graph Theory HUD Overlay when in Graph Mode */}
      {viewMode === 'graph' && (
        <div className="absolute top-16 left-3 z-[999] bg-slate-900/90 backdrop-blur-md border border-sky-800/70 rounded-xl px-3 py-2 shadow-lg pointer-events-none">
          <div className="text-[11px] font-mono font-bold text-sky-400">
            TOPOLOGICAL GRAPH G = (V, E, w) — IITB Powai
          </div>
          <div className="text-[10px] font-mono text-emerald-300">
            Handshaking Lemma: ∑ deg(v) = 2|E| = {2 * Math.max(0, walkways.length - blockedSet.size)}
          </div>
        </div>
      )}

      {/* Zoom / Reset View Controls Overlay */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1 shadow-lg">
        <button
          onClick={handleZoomIn}
          title="Zoom In"
          className="p-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          title="Zoom Out"
          className="p-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetView}
          title="Fit IIT Bombay Campus View"
          className="p-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Floating Edge Tooltip */}
      {hoveredEdge && (
        <div className="absolute top-16 left-3 z-[1001] bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3 py-2 text-xs shadow-xl text-slate-300 pointer-events-none max-w-md">
          <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
            <span className="font-mono text-sky-400">{hoveredEdge.id}:</span>
            <span>
              {locMap[hoveredEdge.source]?.short_name} ({vertexNotationMap[hoveredEdge.source]}) ↔{' '}
              {locMap[hoveredEdge.destination]?.short_name} ({vertexNotationMap[hoveredEdge.destination]})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px]">
            <span>
              Distance: <b className="text-emerald-400">{hoveredEdge.distance_meters}m</b>
            </span>
            <span>
              Time:{' '}
              <b className="text-sky-400">
                ~{Math.round((hoveredEdge.estimated_time_seconds / 60) * 10) / 10} min (
                {hoveredEdge.estimated_time_seconds}s)
              </b>
            </span>
            <span>{hoveredEdge.is_accessible !== false ? '♿ Accessible' : '⚠️ Stairs Only'}</span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500 italic">
            Click walkway line to {blockedSet.has(hoveredEdge.id) ? 'unblock' : 'block for maintenance'}
          </div>
        </div>
      )}

      {/* Floating Interactive Node Inspector Card */}
      {selectedNodeDetails && (
        <div className="absolute bottom-6 left-3 z-[1000] max-w-sm bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl p-3.5 shadow-2xl text-xs text-slate-300 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  {selectedNodeDetails.category}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-sky-950 border border-sky-800 text-sky-300 rounded font-bold">
                  {vertexNotationMap[selectedNodeDetails.id] || selectedNodeDetails.id}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white leading-tight">
                {selectedNodeDetails.name}
              </h4>
            </div>
            <button
              onClick={() => setSelectedNodeDetails(null)}
              className="text-slate-500 hover:text-slate-300 p-0.5 rounded"
            >
              ×
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 mb-2 bg-slate-950/70 p-2 rounded-lg font-mono text-[11px] border border-slate-800">
            <span className="text-slate-400">
              Degree: <b className="text-emerald-400">deg(v) = {vertexDegrees[selectedNodeDetails.id] ?? 0}</b>
            </span>
            <span className="text-slate-400">
              GPS:{' '}
              <b className="text-slate-300">
                {selectedNodeDetails.lat?.toFixed(4)}, {selectedNodeDetails.lng?.toFixed(4)}
              </b>
            </span>
          </div>

          <p className="text-slate-400 text-xs mb-3 leading-relaxed">
            {selectedNodeDetails.description}
          </p>

          <div className="flex items-center gap-2 mb-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <Accessibility className="w-3.5 h-3.5 text-emerald-400" />
              {selectedNodeDetails.has_ramp ? 'Wheelchair Ramp' : 'Stairs Access'}
            </span>
            <span>•</span>
            <span>{selectedNodeDetails.has_elevator ? 'Elevator Installed' : 'Ground/Low Level'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (onSelectLocation) onSelectLocation({ ...selectedNodeDetails, as: 'source' });
              }}
              className="flex-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-center transition-colors shadow-sm"
            >
              Set as Start
            </button>
            <button
              onClick={() => {
                if (onSelectLocation) onSelectLocation({ ...selectedNodeDetails, as: 'destination' });
              }}
              className="flex-1 py-1.5 px-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-center transition-colors shadow-sm"
            >
              Set as Destination
            </button>
          </div>
        </div>
      )}

      {/* Map Legend (Bottom Right) */}
      <div className="absolute bottom-6 right-3 z-[1000] bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl p-2.5 text-[10px] text-slate-300 shadow-lg">
        <div className="font-bold text-slate-200 mb-1.5 uppercase tracking-wider text-[9px] flex items-center gap-1">
          <Layers className="w-3 h-3 text-sky-400" />
          <span>{viewMode === 'campus' ? 'IITB Campus Map Legend' : 'Graph G=(V,E) Legend'}</span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 bg-emerald-500 rounded"></span>
            <span>{viewMode === 'graph' ? 'Shortest Path P ⊆ E' : 'Optimal Path'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 border-t-2 border-dashed border-amber-500"></span>
            <span>{viewMode === 'graph' ? 'Yen’s Alternative' : 'Alternative Path'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 border-t-2 border-dashed border-red-500"></span>
            <span>{viewMode === 'graph' ? 'Blocked e ∉ E' : 'Blocked Walkway'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 border-t-2 border-dotted border-purple-400"></span>
            <span>Stairs / Non-Ramp</span>
          </div>
        </div>
      </div>
    </div>
  );
}
