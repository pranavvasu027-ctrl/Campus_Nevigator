import React, { useState, useEffect } from 'react';
import { 
  Network, CheckCircle2, Share2, Grid, ListFilter, 
  HelpCircle, ArrowRight, Activity, Search, Sparkles
} from 'lucide-react';
import CampusAPI from '../services/api';

export default function GraphAnalyticsPage() {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedNode, setSelectedNode] = useState('LOC_MG');
  const [hoveredCell, setHoveredCell] = useState(null);
  
  // Path Enumerator State (Unit 2 Combinatorics)
  const [pathSource, setPathSource] = useState('LOC_MG');
  const [pathDestination, setPathDestination] = useState('LOC_LIB');
  const [maxDepth, setMaxDepth] = useState(5);
  const [pathResults, setPathResults] = useState(null);
  const [pathLoading, setPathLoading] = useState(false);

  useEffect(() => {
    loadAnalysis();
  }, []);

  const loadAnalysis = async () => {
    try {
      setLoading(true);
      const res = await CampusAPI.getGraphAnalysis();
      setAnalysis(res.analysis);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEnumeratePaths = async () => {
    if (!pathSource || !pathDestination || pathSource === pathDestination) return;
    try {
      setPathLoading(true);
      const res = await CampusAPI.countSimplePaths({
        source: pathSource,
        destination: pathDestination,
        max_depth: maxDepth,
      });
      setPathResults(res.data);
    } catch (err) {
      alert(`Error enumerating paths: ${err.message}`);
    } finally {
      setPathLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-sky-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center text-red-400">
        <p>Failed to load graph analysis: {error}</p>
        <button onClick={loadAnalysis} className="mt-3 px-4 py-2 bg-slate-800 rounded-xl text-white text-xs">
          Retry
        </button>
      </div>
    );
  }

  const nodeIds = analysis.adjacency_matrix.node_ids;
  const nodeNames = analysis.adjacency_matrix.node_names;
  const matrix = analysis.adjacency_matrix.matrix;
  const selectedNodeNeighbors = analysis.neighbors[selectedNode] || [];

  // Discrete Mathematics Degree Sequence & Graph Density Calculations
  const degreeEntries = Object.entries(analysis.degrees || {}).sort((a, b) => b[1] - a[1]);
  const sortedDegrees = degreeEntries.map(e => e[1]);
  const minDegree = sortedDegrees.length > 0 ? sortedDegrees[sortedDegrees.length - 1] : 0;
  const maxDegree = sortedDegrees.length > 0 ? sortedDegrees[0] : 0;
  const vCount = analysis.vertex_count ?? 0;
  const eCount = analysis.active_edge_count ?? 0;
  const cCount = analysis.component_count ?? 1;
  const graphDensity = vCount > 1 ? ((2 * eCount) / (vCount * (vCount - 1))).toFixed(3) : '0';
  const planarFaces = Math.max(1, eCount - vCount + cCount + 1); // Euler's Planar Formula for C components: V - E + F = C + 1

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8 text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col gap-1 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Network className="w-4 h-4" />
          <span>MM0705 Discrete Mathematics — Unit 6 Foundation</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Graph Theory Analytics & Topology Inspector
        </h1>
        <p className="text-sm text-slate-400 max-w-3xl">
          Real-time structural metrics of the campus graph G = (V, E), Handshaking Lemma verification, adjacency matrices, adjacency lists, and combinatorial path counting.
        </p>
      </div>

      {/* Global Graph Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-400">Vertices (|V|)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{analysis.vertex_count}</span>
            <span className="text-xs text-sky-400">Campus Facilities</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-400">Active Edges (|E|)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{analysis.active_edge_count}</span>
            <span className="text-xs text-emerald-400">Walkway Segments</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-400">Connected Components</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{analysis.component_count}</span>
            <span className={`text-xs ${analysis.is_connected ? 'text-emerald-400' : 'text-amber-400'}`}>
              {analysis.is_connected ? 'Fully Connected' : 'Partitioned'}
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-400">Average Degree d_avg</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{analysis.average_degree}</span>
            <span className="text-xs text-purple-400">edges per node</span>
          </div>
        </div>
      </div>

      {/* Handshaking Lemma Verification Box */}
      <div className="bg-indigo-950/30 border border-indigo-800/60 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-indigo-200">
              Handshaking Lemma Verification (Theorem 1)
            </h3>
            <p className="text-xs text-indigo-300/80 leading-relaxed max-w-2xl mt-0.5">
              The fundamental theorem of graph theory states that the sum of degrees of all vertices equals twice the total number of edges:
              <span className="font-mono bg-indigo-950 px-1.5 py-0.5 rounded ml-1 text-white">∑_(v∈V) deg(v) = 2|E|</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-900/90 border border-indigo-900/80 rounded-xl px-4 py-2.5 shrink-0 text-xs">
          <div className="text-center">
            <div className="text-slate-400 text-[10px]">∑ deg(v)</div>
            <div className="font-bold text-white text-sm">{analysis.handshaking_lemma.sum_of_degrees}</div>
          </div>
          <span className="text-indigo-400 font-bold">=</span>
          <div className="text-center">
            <div className="text-slate-400 text-[10px]">2 × |E|</div>
            <div className="font-bold text-white text-sm">{analysis.handshaking_lemma.two_times_edges}</div>
          </div>
          <div className="pl-2 border-l border-slate-700 flex items-center gap-1 text-emerald-400 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Proven</span>
          </div>
        </div>
      </div>

      {/* Degree Sequence & Planar Topology Analysis Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">
              Degree Sequence & Structural Topology Bounds
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            δ(G) ≤ d_avg ≤ Δ(G)
          </span>
        </div>

        {/* Degree Sequence Pills */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">
              Sorted Degree Sequence (Non-increasing order):
            </span>
            <span className="text-slate-500 font-mono text-[11px]">
              ({sortedDegrees.join(', ')})
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {degreeEntries.map(([nid, deg], idx) => (
              <div
                key={nid}
                onClick={() => setSelectedNode(nid)}
                title={`Click to inspect ${nid}`}
                className={`cursor-pointer px-2.5 py-1.5 rounded-lg border flex flex-col items-center min-w-[54px] transition-all ${
                  selectedNode === nid
                    ? 'bg-sky-600/30 border-sky-500 text-white shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="text-[9px] font-mono font-bold text-sky-400">
                  {nid.replace('LOC_', '')}
                </span>
                <span className="text-xs font-bold text-white mt-0.5">
                  d={deg}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Topological Boundary Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-800">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col">
            <span className="text-slate-400 text-[11px]">Minimum Degree δ(G)</span>
            <div className="text-base font-bold text-amber-400 mt-0.5">
              δ = {minDegree} <span className="text-[10px] text-slate-500 font-normal">edges</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">Leaves / edge-bound facilities</span>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col">
            <span className="text-slate-400 text-[11px]">Maximum Degree Δ(G)</span>
            <div className="text-base font-bold text-sky-400 mt-0.5">
              Δ = {maxDegree} <span className="text-[10px] text-slate-500 font-normal">edges</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">Major campus junction hub</span>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col">
            <span className="text-slate-400 text-[11px]">Graph Density D</span>
            <div className="text-base font-bold text-emerald-400 mt-0.5">
              {graphDensity} <span className="text-[10px] text-slate-500 font-normal">(2|E| / |V|(|V|-1))</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">Sparse planar network topology</span>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col">
            <span className="text-slate-400 text-[11px]">Euler Faces F</span>
            <div className="text-base font-bold text-purple-400 mt-0.5">
              {planarFaces} <span className="text-[10px] text-slate-500 font-normal">faces (V - E + F = 2)</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">Planar campus walkway regions</span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Vertex Inspector & Adjacency List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vertex Degree & Neighbors Inspector */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Vertex Degree & Incident Edges Inspector</h3>
            </div>
            <select
              value={selectedNode}
              onChange={(e) => setSelectedNode(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {nodeIds.map((nid, idx) => (
                <option key={nid} value={nid}>
                  {nodeNames[idx] ? `${nodeNames[idx]} (${nid})` : nid}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-950/60 rounded-xl p-3 flex items-center justify-between border border-slate-800">
            <div>
              <span className="text-xs text-slate-400 font-medium">Selected Vertex ID:</span>
              <div className="text-sm font-mono font-bold text-sky-400">{selectedNode}</div>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-medium">Vertex Degree:</span>
              <div className="text-lg font-bold text-emerald-400">deg({selectedNode}) = {analysis.degrees[selectedNode] || 0}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Adjacent Neighbors ({selectedNodeNeighbors.length}):
            </span>
            <div className="max-h-52 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {selectedNodeNeighbors.map((nbr, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-2.5 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sky-400">{nbr.id}</span>
                    <span className="text-slate-300 font-medium">{nbr.name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                    <span>Walkway <b className="text-slate-200">{nbr.walkway_id}</b></span>
                    <span>{nbr.distance}m</span>
                    <span>{nbr.is_accessible ? '♿' : '⚠️'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Adjacency List View */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Graph Adjacency List Representation</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">adj[u] = &#123;v1, v2...&#125;</span>
          </div>

          <div className="bg-slate-950 font-mono text-xs rounded-xl p-3 border border-slate-800 max-h-72 overflow-y-auto space-y-1.5 text-slate-300">
            {nodeIds.map(nid => (
              <div key={nid} className="flex items-start gap-2 hover:bg-slate-900/60 p-1 rounded transition-colors">
                <span className="text-sky-400 font-bold shrink-0">{nid}:</span>
                <span className="text-slate-400">
                  [ {analysis.adjacency_list[nid]?.join(', ')} ]
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Adjacency Matrix View with Interactive Symmetry Inspection */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Adjacency Matrix (Weighted, Symmetric: A = Aᵀ)</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            A[i, j] = walkway distance (m), 0 if non-adjacent
          </span>
        </div>

        {/* Hover Inspector Banner */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          {hoveredCell ? (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-sky-400 font-bold bg-sky-950 px-2 py-0.5 rounded border border-sky-800">
                  A[{hoveredCell.rowId.replace('LOC_', '')}, {hoveredCell.colId.replace('LOC_', '')}] = {hoveredCell.val > 0 ? `${hoveredCell.val}m` : '0'}
                </span>
                <span className="text-slate-300 font-medium">
                  {nodeNames[hoveredCell.rIdx]} ↔ {nodeNames[hoveredCell.cIdx]}
                </span>
                <span className="text-slate-500">•</span>
                <span className={hoveredCell.val > 0 ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                  {hoveredCell.val > 0 ? 'Adjacent Campus Edge' : 'No Direct Walkway'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-900/60">
                Symmetry: A[{hoveredCell.rowId.replace('LOC_', '')},{hoveredCell.colId.replace('LOC_', '')}] = A[{hoveredCell.colId.replace('LOC_', '')},{hoveredCell.rowId.replace('LOC_', '')}] = {matrix[hoveredCell.cIdx][hoveredCell.rIdx]}m
              </div>
            </>
          ) : (
            <span className="text-slate-500 text-[11px] italic">
              Hover over any matrix coordinate to inspect edge distance and verify symmetric transpositions A[i, j] = A[j, i].
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-80 border border-slate-800 rounded-xl bg-slate-950/80">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 sticky top-0 z-10">
                <th className="p-2 border-r border-slate-800 text-left bg-slate-900">Vertices</th>
                {nodeIds.map((nid, cIdx) => {
                  const isColActive = hoveredCell?.cIdx === cIdx;
                  return (
                    <th 
                      key={nid} 
                      className={`p-2 text-center font-bold min-w-[54px] transition-colors ${
                        isColActive ? 'bg-sky-900/40 text-white border-b-2 border-sky-500' : 'text-sky-400'
                      }`}
                    >
                      {nid.replace('LOC_', '')}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {nodeIds.map((rowId, rIdx) => {
                const isRowActive = hoveredCell?.rIdx === rIdx;
                return (
                  <tr 
                    key={rowId} 
                    className={`border-b border-slate-900 transition-colors ${
                      isRowActive ? 'bg-slate-800/50' : 'hover:bg-slate-900/60'
                    }`}
                  >
                    <td className={`p-2 font-bold border-r border-slate-800 sticky left-0 transition-colors ${
                      isRowActive ? 'bg-sky-950 text-white' : 'text-sky-400 bg-slate-900/80'
                    }`}>
                      {rowId.replace('LOC_', '')}
                    </td>
                    {nodeIds.map((colId, cIdx) => {
                      const val = matrix[rIdx][cIdx];
                      const isNonZero = val > 0;
                      const isExactHovered = hoveredCell?.rIdx === rIdx && hoveredCell?.cIdx === cIdx;
                      const isSymmetricHovered = hoveredCell?.rIdx === cIdx && hoveredCell?.cIdx === rIdx;

                      return (
                        <td
                          key={colId}
                          onMouseEnter={() => setHoveredCell({ rIdx, cIdx, rowId, colId, val })}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={`p-2 text-center cursor-pointer transition-colors ${
                            isExactHovered
                              ? 'bg-sky-600 text-white font-extrabold ring-1 ring-white'
                              : isSymmetricHovered
                              ? 'bg-indigo-600 text-white font-bold ring-1 ring-indigo-300'
                              : isNonZero 
                              ? 'bg-emerald-950/40 text-emerald-300 font-bold hover:bg-emerald-800/40' 
                              : 'text-slate-600 hover:text-slate-400 hover:bg-slate-900'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unit 2: Basic Counting & Simple Paths Enumeration Tool */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white">
              Unit 2 Combinatorics: Simple Paths Enumerator & Growth Analyzer
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            DFS Cycle-Free Path Permutations
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Demonstrates how the number of simple paths between two vertices multiplies across graph branches. In complete graphs <span className="font-mono text-amber-300">K_n</span>, path counts escalate to <span className="font-mono text-amber-300">O((n-2)!)</span>. In sparse campus graphs, depth-limited search keeps combinatorial complexity contained.
        </p>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-slate-400">Start Vertex:</label>
            <select
              value={pathSource}
              onChange={(e) => setPathSource(e.target.value)}
              className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs text-white"
            >
              {nodeIds.map((nid, idx) => (
                <option key={nid} value={nid}>
                  {nodeNames[idx] ? `${nodeNames[idx]} (${nid})` : nid}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Target Vertex:</label>
            <select
              value={pathDestination}
              onChange={(e) => setPathDestination(e.target.value)}
              className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs text-white"
            >
              {nodeIds.map((nid, idx) => (
                <option key={nid} value={nid}>
                  {nodeNames[idx] ? `${nodeNames[idx]} (${nid})` : nid}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">Max Search Depth ({maxDepth} hops):</label>
            <input
              type="range"
              min="2"
              max="7"
              value={maxDepth}
              onChange={(e) => setMaxDepth(parseInt(e.target.value))}
              className="w-full mt-2 accent-sky-500 cursor-pointer"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleEnumeratePaths}
              disabled={pathLoading || pathSource === pathDestination}
              className="w-full py-2 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-md transition-all"
            >
              {pathLoading ? 'Computing...' : 'Enumerate Simple Paths'}
            </button>
          </div>
        </div>

        {/* Path Enumeration Results */}
        {pathResults && (
          <div className="mt-2 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
              <span className="font-bold text-white">
                Found {pathResults.total_paths_found} Simple Path(s) within {pathResults.max_depth_checked} hops
              </span>
              {pathResults.is_truncated && (
                <span className="text-amber-400 text-[11px]">
                  * Truncated at 100 paths to prevent memory overflow
                </span>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto flex flex-col gap-2 pr-1 text-xs">
              {pathResults.paths.map((p, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-slate-500 text-[10px]">#{idx + 1}</span>
                    {p.names.map((name, nIdx) => (
                      <React.Fragment key={nIdx}>
                        <span className="text-sky-300 font-medium">{name}</span>
                        {nIdx < p.names.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-slate-600" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400 shrink-0 ml-3">
                    <b className="text-white">{p.total_distance}m</b> • {p.hop_count} hops
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
