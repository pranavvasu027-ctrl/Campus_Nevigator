import React, { useState } from 'react';
import { 
  Navigation, ArrowRightLeft, Sliders, Accessibility, 
  Trash2, RotateCcw, Search, Sparkles, AlertCircle, Clock, Ruler
} from 'lucide-react';

export default function RoutePlanner({
  locations = [],
  categories = [],
  source = '',
  destination = '',
  setSource,
  setDestination,
  weightMetric = 'distance',
  setWeightMetric,
  accessibleOnly = false,
  setAccessibleOnly,
  onFindRoute,
  onClearRoute,
  onResetCampus,
  isLoading = false,
  blockedCount = 0,
  onOpenWalkwayManager,
  onSearchSelectLocation,
  onApplyPreset,
  onSwapLocations,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const handleSwap = () => {
    if (onSwapLocations) {
      onSwapLocations();
    } else {
      const temp = source;
      setSource(destination);
      setDestination(temp);
    }
  };

  const handlePresetClick = (srcId, dstId, metric = 'distance', accessible = false) => {
    if (onApplyPreset) {
      onApplyPreset(srcId, dstId, metric, accessible);
    } else {
      setSource(srcId);
      setDestination(dstId);
      setWeightMetric(metric);
      setAccessibleOnly(accessible);
    }
  };

  // Filtered locations for search bar
  const filteredSearchLocations = locations.filter(loc => {
    const matchesQuery = loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         loc.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         loc.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || loc.category === selectedCategory;
    return matchesQuery && matchesCategory;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-slate-100 flex flex-col gap-5">
      {/* Search & Category Filter Section */}
      <div className="flex flex-col gap-2.5 border-b border-slate-800 pb-4">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-sky-400" />
            Campus Facility Search
          </span>
          <span className="text-[11px] text-slate-500 font-normal">
            Click to highlight on map
          </span>
        </label>
        
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by building name, lab, department..."
            className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-white text-xs font-bold"
            >
              ×
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
              selectedCategory === 'all' 
                ? 'bg-sky-600 text-white' 
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id 
                  ? 'bg-sky-600 text-white' 
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search Results Dropdown Preview if query is active */}
        {searchQuery && (
          <div className="max-h-40 overflow-y-auto bg-slate-950 border border-slate-800 rounded-xl p-1.5 flex flex-col gap-1 text-xs">
            {filteredSearchLocations.length > 0 ? (
              filteredSearchLocations.map(loc => (
                <div
                  key={loc.id}
                  onClick={() => {
                    if (onSearchSelectLocation) onSearchSelectLocation(loc.id);
                    setSearchQuery('');
                  }}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <div>
                    <span className="font-semibold text-white">{loc.name}</span>
                    <span className="ml-2 text-[10px] text-slate-400">({loc.category})</span>
                  </div>
                  <span className="text-[10px] text-sky-400 font-medium">Highlight Map →</span>
                </div>
              ))
            ) : (
              <div className="p-3 text-center text-slate-500">
                No matching campus facility found.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Source and Destination Selectors */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Route Endpoints (Graph Vertices)
          </span>
          <button
            onClick={handleSwap}
            disabled={!source || !destination}
            className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 disabled:opacity-40 disabled:hover:text-slate-500 transition-colors font-medium"
          >
            <ArrowRightLeft className="w-3 h-3" />
            Swap Locations
          </button>
        </div>

        {/* Starting Point */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            Starting Location (Source s)
          </label>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer"
          >
            <option value="">Select origin point...</option>
            {locations.map(loc => (
              <option key={loc.id} value={loc.id} disabled={loc.id === destination}>
                {loc.name} ({loc.short_name})
              </option>
            ))}
          </select>
        </div>

        {/* Destination Point */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            Destination Location (Target t)
          </label>
          <select
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all cursor-pointer"
          >
            <option value="">Select destination...</option>
            {locations.map(loc => (
              <option key={loc.id} value={loc.id} disabled={loc.id === source}>
                {loc.name} ({loc.short_name})
              </option>
            ))}
          </select>
        </div>

        {source && destination && source === destination && (
          <div className="text-xs text-amber-400 bg-amber-950/60 border border-amber-800 rounded-lg p-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Validation: Source and destination cannot be the same vertex.</span>
          </div>
        )}
      </div>

      {/* Routing Mode & Accessibility Constraints */}
      <div className="flex flex-col gap-3 border-t border-slate-800 pt-3">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Algorithm Optimization Weight
        </label>
        
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setWeightMetric('distance')}
            className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              weightMetric === 'distance'
                ? 'bg-sky-600/20 border-sky-500 text-sky-300 shadow-sm'
                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Shortest Distance</span>
          </button>

          <button
            type="button"
            onClick={() => setWeightMetric('time')}
            className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              weightMetric === 'time'
                ? 'bg-sky-600/20 border-sky-500 text-sky-300 shadow-sm'
                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Fastest Time</span>
          </button>
        </div>

        {/* Accessibility Toggle */}
        <label className="flex items-center gap-3 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/60 rounded-xl p-2.5 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={accessibleOnly}
            onChange={(e) => setAccessibleOnly(e.target.checked)}
            className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 bg-slate-900 border-slate-700"
          />
          <div className="flex flex-col text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Accessibility className="w-3.5 h-3.5 text-emerald-400" />
              Wheelchair & Step-Free Accessible Only
            </span>
            <span className="text-[11px] text-slate-400">
              Prunes pathways with steep outdoor staircases (e.g. W21)
            </span>
          </div>
        </label>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={onFindRoute}
          disabled={!source || !destination || source === destination || isLoading}
          className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition-all cursor-pointer"
        >
          {isLoading ? (
            <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
          ) : (
            <Navigation className="w-4 h-4" />
          )}
          <span>Calculate Route (Dijkstra)</span>
        </button>

        <button
          onClick={onClearRoute}
          title="Clear calculated route"
          className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Walkway Management & Campus Reset */}
      <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
        <button
          onClick={onOpenWalkwayManager}
          className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1.5 transition-colors"
        >
          <span>Manage Obstructions ({blockedCount})</span>
        </button>

        <button
          onClick={onResetCampus}
          className="text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Campus Graph</span>
        </button>
      </div>

      {/* Educational Presets Showcase */}
      <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex flex-col gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          Demonstration Case Presets
        </span>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            onClick={() => handlePresetClick('LOC_MG', 'LOC_LIB', 'distance', false)}
            className="p-1.5 bg-slate-800/60 hover:bg-slate-800 text-left rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            1. Main Gate → Central Library
          </button>
          <button
            onClick={() => handlePresetClick('LOC_LHC', 'LOC_LIB', 'time', false)}
            className="p-1.5 bg-slate-800/60 hover:bg-slate-800 text-left rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            2. LHC → Library (Time Mode)
          </button>
          <button
            onClick={() => handlePresetClick('LOC_MAIN', 'LOC_LIB', 'distance', true)}
            className="p-1.5 bg-slate-800/60 hover:bg-slate-800 text-left rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            3. Main Bldg → Library (Accessible)
          </button>
          <button
            onClick={() => handlePresetClick('LOC_KRE', 'LOC_H12', 'distance', false)}
            className="p-1.5 bg-slate-800/60 hover:bg-slate-800 text-left rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            4. KReSIT → Hostel 12 (Lakeside)
          </button>
        </div>
      </div>
    </div>
  );
}
