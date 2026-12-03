import React from 'react';
import { 
  Navigation, CheckCircle2, Clock, Ruler, GitCommit, 
  ArrowRight, ShieldCheck, AlertOctagon, GitBranch, Sparkles, Footprints,
  Scale, Layers, ArrowUpDown, HelpCircle
} from 'lucide-react';

export default function RouteResults({
  route = null,
  alternativeData = null,
  showAlternative = false,
  setShowAlternative,
  isUnreachable = false,
  errorMessage = '',
  onResetCampus,
}) {
  if (isUnreachable) {
    return (
      <div className="bg-red-950/40 border border-red-800 rounded-2xl p-5 shadow-xl text-red-200 flex flex-col gap-3 animate-in fade-in">
        <div className="flex items-center gap-2.5 text-red-400 font-bold text-base">
          <AlertOctagon className="w-5 h-5 shrink-0" />
          <span>Destination Unreachable</span>
        </div>
        <p className="text-sm text-red-300 leading-relaxed">
          {errorMessage || "No viable path exists between the selected vertices under the current graph state."}
        </p>
        <div className="bg-red-900/40 rounded-xl p-3 text-xs text-red-300 flex flex-col gap-1 border border-red-800/60">
          <span className="font-semibold text-red-200">Discrete Mathematics Topology Note:</span>
          <span>
            The campus graph G=(V,E) has been partitioned into disconnected components, or all connecting walkways violate active constraints (e.g., blocked for construction or failing accessibility criteria).
          </span>
        </div>
        <button
          onClick={onResetCampus}
          className="self-start mt-1 py-1.5 px-3.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-md"
        >
          Reset Campus Walkways
        </button>
      </div>
    );
  }

  if (!route) {
    return (
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-6 shadow-xl text-slate-400 flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center text-sky-400">
          <Navigation className="w-6 h-6" />
        </div>
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-semibold text-slate-200">No Active Route Selected</h4>
          <p className="text-xs text-slate-500 max-w-xs">
            Select an origin and destination location from the panel or click vertices on the map to compute optimal walking paths.
          </p>
        </div>
      </div>
    );
  }

  const hasAlt = alternativeData && alternativeData.has_alternative;
  const comparison = alternativeData?.comparison;

  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2">
      {/* Primary Route Summary Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-slate-100 flex flex-col gap-4">
        {/* Header Badge */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Optimal Primary Route (Dijkstra)
            </span>
          </div>
          <span className="text-xs font-medium text-slate-400">
            {route.weight_metric === 'distance' ? 'Shortest Distance' : 'Estimated Travel Time'}
          </span>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3 flex flex-col items-center text-center">
            <div className="flex items-center gap-1 text-slate-400 text-[11px] mb-1 font-medium">
              <Ruler className="w-3.5 h-3.5 text-sky-400" />
              <span>Distance</span>
            </div>
            <span className="text-base font-bold text-white tracking-tight">
              {route.total_distance_meters} <span className="text-xs font-normal text-slate-400">m</span>
            </span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3 flex flex-col items-center text-center">
            <div className="flex items-center gap-1 text-slate-400 text-[11px] mb-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Travel Time</span>
            </div>
            <span className="text-base font-bold text-white tracking-tight">
              {route.total_time_formatted}
            </span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3 flex flex-col items-center text-center">
            <div className="flex items-center gap-1 text-slate-400 text-[11px] mb-1 font-medium">
              <GitCommit className="w-3.5 h-3.5 text-emerald-400" />
              <span>Edges Traversed</span>
            </div>
            <span className="text-base font-bold text-white tracking-tight">
              {route.edge_count} <span className="text-xs font-normal text-slate-400">hops</span>
            </span>
          </div>
        </div>

        {/* Algorithm Rationale Note */}
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-2.5 text-xs text-emerald-300 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex flex-col">
            <span className="font-semibold text-emerald-200">Mathematical Guarantee:</span>
            <span className="text-[11px] text-emerald-300/90 leading-relaxed">
              {route.mathematical_note}
            </span>
          </div>
        </div>

        {/* Step-by-Step Route Instructions */}
        <div className="flex flex-col gap-2 pt-1 border-t border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Footprints className="w-3.5 h-3.5 text-sky-400" />
            Turn-by-Turn Navigation Instructions ({route.instructions.length} steps)
          </span>

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            {route.instructions.map((step) => {
              const isStart = step.type === 'start';
              const isArrive = step.type === 'arrive';

              return (
                <div 
                  key={step.step}
                  className="flex items-start gap-3 bg-slate-800/50 hover:bg-slate-800/80 rounded-xl p-2.5 transition-colors border border-slate-700/40 text-xs"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5 ${
                    isStart ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                    isArrive ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40' :
                    'bg-slate-700 text-slate-300'
                  }`}>
                    {step.step}
                  </div>
                  <div className="flex-1 flex flex-col">
                    <span className="text-slate-200 font-medium leading-relaxed">
                      {step.text}
                    </span>
                    {step.distance_meters > 0 && (
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        Segment: {step.distance_meters}m • ~{Math.round(step.time_seconds / 60 * 10) / 10} min
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alternative Route Card & Comparison Table (Yen's Algorithm) */}
      {hasAlt ? (
        (() => {
          const altRoute = alternativeData.alternative_route;
          const sharedEdges = route.edge_ids.filter(id => altRoute.edge_ids?.includes(id)).length;
          const spurEdges = altRoute.edge_count - sharedEdges;
          const detourRatio = route.total_distance_meters > 0 
            ? (altRoute.total_distance_meters / route.total_distance_meters).toFixed(2) 
            : '1.00';

          return (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-slate-100 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Alternative Route & Path Comparison (Yen's K-Shortest Path)
                  </span>
                </div>
                <button
                  onClick={() => setShowAlternative(!showAlternative)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all ${
                    showAlternative 
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300' 
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {showAlternative ? 'Hide Alternative on Map' : 'Highlight Alternative on Map'}
                </button>
              </div>

              {/* Side-by-Side Path Comparison Matrix */}
              <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/80">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 text-slate-400">
                      <th className="p-2.5 font-semibold">Routing Metric</th>
                      <th className="p-2.5 font-semibold text-emerald-400">Optimal Primary (Dijkstra)</th>
                      <th className="p-2.5 font-semibold text-amber-400">Alternative Path (Yen's Spur)</th>
                      <th className="p-2.5 font-semibold text-sky-400">Variance / Detour (Δ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                    <tr className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-300">Walking Distance</td>
                      <td className="p-2.5 font-bold text-emerald-400">{route.total_distance_meters} m</td>
                      <td className="p-2.5 font-bold text-amber-400">{altRoute.total_distance_meters} m</td>
                      <td className="p-2.5 text-slate-300">
                        {comparison?.distance_difference_meters >= 0 ? '+' : ''}{comparison?.distance_difference_meters} m
                        <span className="text-slate-400 font-sans text-[10px] ml-1">
                          ({comparison?.distance_difference_percent >= 0 ? '+' : ''}{comparison?.distance_difference_percent}%)
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-300">Estimated Walking Time</td>
                      <td className="p-2.5 text-slate-200">{route.total_time_formatted}</td>
                      <td className="p-2.5 text-slate-200">{altRoute.total_time_formatted}</td>
                      <td className="p-2.5 text-slate-300">
                        {comparison?.time_difference_seconds >= 0 ? '+' : ''}{comparison?.time_difference_seconds} s
                        <span className="text-slate-400 font-sans text-[10px] ml-1">
                          ({comparison?.time_difference_percent >= 0 ? '+' : ''}{comparison?.time_difference_percent}%)
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-300">Walkway Hops (|E|)</td>
                      <td className="p-2.5 text-slate-200">{route.edge_count} edges</td>
                      <td className="p-2.5 text-slate-200">{altRoute.edge_count} edges</td>
                      <td className="p-2.5 text-slate-300">
                        {altRoute.edge_count - route.edge_count >= 0 ? '+' : ''}{altRoute.edge_count - route.edge_count} hops
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-300">Detour Factor</td>
                      <td className="p-2.5 text-slate-400 font-sans">1.00× (Baseline)</td>
                      <td className="p-2.5 font-bold text-amber-300">{detourRatio}×</td>
                      <td className="p-2.5 text-slate-400 font-sans">
                        {((parseFloat(detourRatio) - 1) * 100).toFixed(0)}% longer route
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-300">Edge Overlap Topology</td>
                      <td className="p-2.5 text-slate-400 font-sans">100% Core Path</td>
                      <td className="p-2.5 text-slate-300 font-sans">
                        <span className="text-emerald-400 font-bold">{sharedEdges}</span> shared, <span className="text-amber-400 font-bold">{spurEdges}</span> distinct
                      </td>
                      <td className="p-2.5 text-slate-400 font-sans">
                        {((sharedEdges / (route.edge_count || 1)) * 100).toFixed(0)}% commonality
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Waypoints Sequence Comparison */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs flex flex-col gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-emerald-400 shrink-0">Primary Path:</span>
                  {route.path_locations.map((loc, idx) => (
                    <React.Fragment key={loc.id}>
                      <span className="text-slate-200 font-medium">{loc.short_name}</span>
                      {idx < route.path_locations.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-600" />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-slate-800/80">
                  <span className="font-semibold text-amber-400 shrink-0">Alternative Spur:</span>
                  {altRoute.path_locations.map((loc, idx) => (
                    <React.Fragment key={loc.id}>
                      <span className="text-amber-200/90 font-medium">{loc.short_name}</span>
                      {idx < altRoute.path_locations.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-600" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Faculty Defense Callout: Algorithmic Comparison */}
              <div className="bg-indigo-950/30 border border-indigo-800/60 rounded-xl p-3.5 text-xs text-indigo-200 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 font-bold text-indigo-300">
                  <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Faculty Viva Explanation: Algorithmic Differentiation</span>
                </div>
                <p className="text-[11px] text-indigo-300/90 leading-relaxed">
                  <b>Dijkstra's Shortest Path:</b> Executes a greedy min-heap traversal. Because all edge weights <span className="font-mono text-white">w(e) ≥ 0</span>, the shortest path possesses optimal substructure with zero cycle risk.
                </p>
                <p className="text-[11px] text-indigo-300/90 leading-relaxed">
                  <b>Yen's K-Shortest Paths:</b> Identifies the second-best route by systematically selecting deviation nodes along the primary path, temporarily excluding incident edges, running bounded Dijkstra for spur paths, and picking the candidate with minimal detour penalty.
                </p>
              </div>
            </div>
          );
        })()
      ) : (
        alternativeData && !alternativeData.has_alternative && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-semibold text-amber-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Alternative Route Evaluation</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {alternativeData.reason || "No alternative loopless route exists without traversing closed edges or exceeding cycle boundaries."}
            </p>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[10px] text-slate-500 font-mono">
              Graph Theory Note: The graph contains a bridge or articulation walkway between these two topological clusters; disconnecting it partitions the vertices into disjoint subgraphs.
            </div>
          </div>
        )
      )}
    </div>
  );
}
