import React, { useState, useEffect } from 'react';
import CampusMap from '../components/CampusMap';
import RoutePlanner from '../components/RoutePlanner';
import RouteResults from '../components/RouteResults';
import WalkwayManager from '../components/WalkwayManager';
import CampusAPI from '../services/api';

export default function NavigatorPage() {
  const [locations, setLocations] = useState([]);
  const [walkways, setWalkways] = useState([]);
  const [categories, setCategories] = useState([]);
  const [blockedWalkways, setBlockedWalkways] = useState([]);

  // Routing State
  const [source, setSource] = useState('LOC_MG');
  const [destination, setDestination] = useState('LOC_LIB');
  const [weightMetric, setWeightMetric] = useState('distance'); // 'distance' or 'time'
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  // Computed Route & Alternative State
  const [activeRoute, setActiveRoute] = useState(null);
  const [alternativeData, setAlternativeData] = useState(null);
  const [showAlternative, setShowAlternative] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // UI Modals & Highlights
  const [isWalkwayManagerOpen, setIsWalkwayManagerOpen] = useState(false);
  const [highlightedLocation, setHighlightedLocation] = useState(null);

  // Load campus graph on mount
  useEffect(() => {
    loadGraphData();
  }, []);

  // When source/destination/metric/accessibility changes or graph updates, recalculate if active
  const loadGraphData = async () => {
    try {
      const graphData = await CampusAPI.getGraph();
      setLocations(graphData.locations || []);
      setWalkways(graphData.walkways || []);
      setCategories(graphData.categories || []);
      setBlockedWalkways(graphData.blocked_walkways || []);
    } catch (err) {
      console.error('Failed to load campus graph:', err);
    }
  };

  const handleFindRoute = async (customParams = null) => {
    const s = customParams?.source || source;
    const d = customParams?.destination || destination;
    const m = customParams?.weightMetric || weightMetric;
    const a = customParams?.accessibleOnly !== undefined ? customParams.accessibleOnly : accessibleOnly;

    if (!s || !d || s === d) return;

    setIsLoading(true);
    setIsUnreachable(false);
    setErrorMessage('');

    try {
      // 1. Calculate Primary Route
      const routeRes = await CampusAPI.calculateRoute({
        source: s,
        destination: d,
        weight_metric: m,
        accessible_only: a,
      });

      setActiveRoute(routeRes.route);

      // 2. Calculate Alternative Route
      try {
        const altRes = await CampusAPI.calculateAlternativeRoutes({
          source: s,
          destination: d,
          weight_metric: m,
          accessible_only: a,
        });
        setAlternativeData(altRes.data);
      } catch (altErr) {
        setAlternativeData(null);
      }
    } catch (err) {
      setActiveRoute(null);
      setAlternativeData(null);
      setIsUnreachable(true);
      setErrorMessage(err.message || 'Route calculation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearRoute = () => {
    setActiveRoute(null);
    setAlternativeData(null);
    setShowAlternative(false);
    setIsUnreachable(false);
    setErrorMessage('');
  };

  const handleToggleBlockWalkway = async (walkwayId) => {
    const isBlocked = blockedWalkways.includes(walkwayId);
    try {
      if (isBlocked) {
        const res = await CampusAPI.unblockWalkway(walkwayId);
        setBlockedWalkways(res.blocked_walkways);
      } else {
        const res = await CampusAPI.blockWalkway(walkwayId);
        setBlockedWalkways(res.blocked_walkways);
      }
      // Reload graph walkways status
      await loadGraphData();

      // If a route was already calculated or destination was unreachable, re-run route calculation dynamically
      if (activeRoute || isUnreachable) {
        handleFindRoute();
      }
    } catch (err) {
      alert(`Could not toggle walkway: ${err.message}`);
    }
  };

  const handleResetCampus = async () => {
    try {
      const res = await CampusAPI.resetWalkways();
      setBlockedWalkways([]);
      setIsUnreachable(false);
      setErrorMessage('');
      await loadGraphData();
      if (activeRoute || isUnreachable || (source && destination && source !== destination)) {
        handleFindRoute();
      }
    } catch (err) {
      alert(`Error resetting campus walkways: ${err.message}`);
    }
  };

  const handleApplyPreset = (pSrc, pDst, pMetric = 'distance', pAcc = false) => {
    setSource(pSrc);
    setDestination(pDst);
    setWeightMetric(pMetric);
    setAccessibleOnly(pAcc);
    handleFindRoute({
      source: pSrc,
      destination: pDst,
      weightMetric: pMetric,
      accessibleOnly: pAcc,
    });
  };

  const handleSwapLocations = () => {
    const newSource = destination;
    const newDestination = source;
    setSource(newSource);
    setDestination(newDestination);
    if (activeRoute || isUnreachable) {
      handleFindRoute({ source: newSource, destination: newDestination });
    }
  };

  const handleWeightMetricChange = (newMetric) => {
    setWeightMetric(newMetric);
    if (activeRoute || isUnreachable) {
      handleFindRoute({ weightMetric: newMetric });
    }
  };

  const handleAccessibleOnlyChange = (newAcc) => {
    setAccessibleOnly(newAcc);
    if (activeRoute || isUnreachable) {
      handleFindRoute({ accessibleOnly: newAcc });
    }
  };

  const handleSourceChange = (newSrc) => {
    setSource(newSrc);
    if (!newSrc || !destination || newSrc === destination) {
      handleClearRoute();
    } else if (activeRoute || isUnreachable) {
      handleFindRoute({ source: newSrc });
    }
  };

  const handleDestinationChange = (newDst) => {
    setDestination(newDst);
    if (!source || !newDst || source === newDst) {
      handleClearRoute();
    } else if (activeRoute || isUnreachable) {
      handleFindRoute({ destination: newDst });
    }
  };

  const handleSelectLocation = (loc) => {
    if (loc.as === 'source') {
      handleSourceChange(loc.id);
    } else if (loc.as === 'destination') {
      handleDestinationChange(loc.id);
    } else {
      // Default tap toggle
      if (!source) {
        setSource(loc.id);
      } else if (!destination && loc.id !== source) {
        setDestination(loc.id);
      } else {
        setHighlightedLocation(loc.id);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
      {/* Top Banner & Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center font-bold text-sky-400">
            G=(V,E)
          </div>
          <div>
            <div className="font-bold text-white text-sm">
              IIT Bombay Smart Campus Navigation System
            </div>
            <div className="text-slate-400">
              Powai Campus Graph Theory Routing Engine • Dijkstra Shortest Path & Yen's Alternative Routes
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <span className="text-slate-400">
            {locations.length} Locations • {walkways.length} Walkways
          </span>
          <button
            onClick={() => setIsWalkwayManagerOpen(true)}
            className="py-1.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-xl font-semibold transition-colors"
          >
            Manage Obstructions ({blockedWalkways.length})
          </button>
        </div>
      </div>

      {/* Main Grid: Left Controls + Center Map + Right Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Route Planner & Presets (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <RoutePlanner
            locations={locations}
            categories={categories}
            source={source}
            destination={destination}
            setSource={handleSourceChange}
            setDestination={handleDestinationChange}
            weightMetric={weightMetric}
            setWeightMetric={handleWeightMetricChange}
            accessibleOnly={accessibleOnly}
            setAccessibleOnly={handleAccessibleOnlyChange}
            onFindRoute={() => handleFindRoute()}
            onClearRoute={handleClearRoute}
            onResetCampus={handleResetCampus}
            onApplyPreset={handleApplyPreset}
            onSwapLocations={handleSwapLocations}
            isLoading={isLoading}
            blockedCount={blockedWalkways.length}
            onOpenWalkwayManager={() => setIsWalkwayManagerOpen(true)}
            onSearchSelectLocation={(locId) => setHighlightedLocation(locId)}
          />
        </div>

        {/* Center / Right Column: Interactive Map & Results (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <CampusMap
            locations={locations}
            walkways={walkways}
            blockedWalkways={blockedWalkways}
            activeRoute={activeRoute}
            alternativeRoute={alternativeData?.alternative_route}
            showAlternative={showAlternative}
            source={source}
            destination={destination}
            onSelectLocation={handleSelectLocation}
            onToggleBlockWalkway={handleToggleBlockWalkway}
            highlightedLocation={highlightedLocation}
          />

          {/* Route Results & Step-by-Step Directions */}
          <RouteResults
            route={activeRoute}
            alternativeData={alternativeData}
            showAlternative={showAlternative}
            setShowAlternative={setShowAlternative}
            isUnreachable={isUnreachable}
            errorMessage={errorMessage}
            onResetCampus={handleResetCampus}
          />
        </div>
      </div>

      {/* Walkway Blocker Modal */}
      <WalkwayManager
        isOpen={isWalkwayManagerOpen}
        onClose={() => setIsWalkwayManagerOpen(false)}
        walkways={walkways}
        locations={locations}
        blockedWalkways={blockedWalkways}
        onToggleBlock={handleToggleBlockWalkway}
        onResetAll={handleResetCampus}
      />
    </div>
  );
}
