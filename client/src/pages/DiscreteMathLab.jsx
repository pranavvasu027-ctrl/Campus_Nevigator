import React, { useState, useEffect } from 'react';
import { 
  BookOpen, CheckSquare, Hash, Layers, 
  RotateCw, Network, Lightbulb, ShieldAlert, Cpu, Sparkles,
  ArrowRight, CheckCircle2, XCircle, AlertTriangle, Scale, Activity
} from 'lucide-react';
import CampusAPI from '../services/api';

export default function DiscreteMathLab() {
  const [activeUnit, setActiveUnit] = useState('unit1');
  const [locations, setLocations] = useState([]);
  const [graphAnalysis, setGraphAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);

  // Unit 1: Logic State
  const [u1Source, setU1Source] = useState('LOC_MG');
  const [u1Destination, setU1Destination] = useState('LOC_LIB');
  const [u1Result, setU1Result] = useState(null);
  const [u1Evaluating, setU1Evaluating] = useState(false);

  // Unit 2: Path Counting State
  const [u2Source, setU2Source] = useState('LOC_MG');
  const [u2Destination, setU2Destination] = useState('LOC_MAIN');
  const [u2Depth, setU2Depth] = useState(4);
  const [u2Paths, setU2Paths] = useState(null);
  const [u2Loading, setU2Loading] = useState(false);

  // Unit 3: Pigeonhole Interactive State
  const [studyGroups, setStudyGroups] = useState(14);
  const [libraryRooms, setLibraryRooms] = useState(4);

  // Unit 4: Fibonacci Recurrence State
  const [fibN, setFibN] = useState(8);

  // Unit 5: Modular Arithmetic State
  const [patrolHour, setPatrolHour] = useState(14);
  const [checkpointCount, setCheckpointCount] = useState(5);

  useEffect(() => {
    loadLabData();
  }, []);

  const loadLabData = async () => {
    try {
      setLoading(true);
      const [locRes, analysisRes] = await Promise.all([
        CampusAPI.getLocations(),
        CampusAPI.getGraphAnalysis(),
      ]);
      setLocations(locRes.locations || []);
      setGraphAnalysis(analysisRes.analysis || null);
    } catch (err) {
      console.error('Failed to load lab data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Evaluate Unit 1 Logic dynamically using actual graph engine
  const handleEvaluateLogic = async () => {
    setU1Evaluating(true);
    const p = Boolean(locations.find(l => l.id === u1Source));
    const q = Boolean(locations.find(l => l.id === u1Destination));
    const r = u1Source !== u1Destination;
    let s = false;
    let distance = null;
    let routeError = null;

    if (p && q && r) {
      try {
        const routeData = await CampusAPI.calculateRoute({
          source: u1Source,
          destination: u1Destination,
          weight_metric: 'distance',
        });
        s = true;
        distance = routeData.route?.total_distance_meters;
      } catch (err) {
        s = false;
        routeError = err.message;
      }
    }

    const compoundValid = p && q && r && s;

    setU1Result({
      p,
      q,
      r,
      s,
      compoundValid,
      distance,
      routeError,
    });
    setU1Evaluating(false);
  };

  // Automatically evaluate on source/destination change
  useEffect(() => {
    if (locations.length > 0) {
      handleEvaluateLogic();
    }
  }, [u1Source, u1Destination, locations]);

  // Unit 2: Enumerate Paths using backend graph engine
  const handleEnumeratePaths = async () => {
    if (!u2Source || !u2Destination || u2Source === u2Destination) return;
    try {
      setU2Loading(true);
      const res = await CampusAPI.countSimplePaths({
        source: u2Source,
        destination: u2Destination,
        max_depth: u2Depth,
      });
      setU2Paths(res.data);
    } catch (err) {
      alert(`Error enumerating paths: ${err.message}`);
    } finally {
      setU2Loading(false);
    }
  };

  // Unit 3 calculation
  const pigeonholeMin = Math.ceil(studyGroups / libraryRooms);

  // Unit 4 calculation
  const computeFib = (n) => {
    if (n <= 0) return [0];
    if (n === 1) return [0, 1];
    const seq = [0, 1];
    for (let i = 2; i <= n; i++) {
      seq.push(seq[i - 1] + seq[i - 2]);
    }
    return seq;
  };
  const fibSequence = computeFib(fibN);

  // Unit 5 patrol checkpoints (IIT Bombay Campus)
  const patrolCheckpoints = [
    { id: 'LOC_MG', name: 'IIT Main Gate (v1)', icon: '🚪' },
    { id: 'LOC_MAIN', name: 'Main Building (v8)', icon: '🏛️' },
    { id: 'LOC_LIB', name: 'Central Library (v11)', icon: '📚' },
    { id: 'LOC_CON', name: 'Convocation Hall (v7)', icon: '🎭' },
    { id: 'LOC_KRE', name: 'KReSIT CSE Dept (v5)', icon: '💻' },
    { id: 'LOC_GUL', name: 'Gulmohar Canteen (v3)', icon: '☕' },
  ].slice(0, checkpointCount);

  const activeCheckpointIdx = ((patrolHour % checkpointCount) + checkpointCount) % checkpointCount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8 text-slate-100">
      {/* Header Banner */}
      <div className="flex flex-col gap-1 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
          <BookOpen className="w-4 h-4" />
          <span>Course MM0705 Discrete Mathematics — Academic Laboratory</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Discrete Mathematics Principles in Campus Navigation
        </h1>
        <p className="text-sm text-slate-400 max-w-3xl">
          Interactive conceptual demonstrations connecting classroom theory to algorithmic implementation across Units 1 through 6, executing on live campus graph topology.
        </p>
      </div>

      {/* Unit Selection Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800 scrollbar-none text-xs font-semibold">
        {[
          { id: 'unit1', label: 'Unit 1: Logic & Proofs' },
          { id: 'unit2', label: 'Unit 2: Basic Counting' },
          { id: 'unit3', label: 'Unit 3: Pigeonhole Principle' },
          { id: 'unit4', label: 'Unit 4: Recurrence Relations' },
          { id: 'unit5', label: 'Unit 5: Modular Arithmetic' },
          { id: 'unit6', label: 'Unit 6: Graph Theory' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveUnit(tab.id)}
            className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
              activeUnit === tab.id
                ? 'bg-sky-600 text-white shadow-md'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* UNIT 1: LOGIC AND PROOFS */}
      {activeUnit === 'unit1' && (
        <div className="flex flex-col gap-6 animate-in fade-in">
          {/* Propositional Logic Compound Predicate Evaluator */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-sky-400" />
                Unit 1: Propositional Logic in Route Request Validation
              </h2>
              <span className="text-xs font-mono text-sky-400 bg-sky-950/80 px-2.5 py-1 rounded-lg border border-sky-800">
                P ∧ Q ∧ R ∧ S
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Every route calculation is conditioned upon the satisfaction of a composite compound proposition. If any atomic proposition evaluates to False, the system halts with a formal contradiction:
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-sky-300">
              ValidRoute(s, t) ⟺ (s ∈ V) ∧ (t ∈ V) ∧ (s ≠ t) ∧ Reachable(s, t)
            </div>

            {/* Interactive Campus Origin & Destination Selector for Truth Table */}
            <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Test Proposition with Live Campus Vertices:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400">Start Vertex s:</label>
                  <select
                    value={u1Source}
                    onChange={(e) => setU1Source(e.target.value)}
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  >
                    {locations.map(loc => (
                      <option key={loc.id} value={loc.id}>{loc.name} ({loc.id})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Destination Vertex t:</label>
                  <select
                    value={u1Destination}
                    onChange={(e) => setU1Destination(e.target.value)}
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  >
                    {locations.map(loc => (
                      <option key={loc.id} value={loc.id}>{loc.name} ({loc.id})</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Live Evaluated Predicates Grid */}
            {u1Result && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div className={`p-3 rounded-xl border ${u1Result.p ? 'bg-emerald-950/20 border-emerald-800/60' : 'bg-red-950/20 border-red-800/60'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Predicate P: s ∈ V</span>
                    {u1Result.p ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Value: <b className={u1Result.p ? "text-emerald-400" : "text-rose-400"}>{u1Result.p ? "TRUE" : "FALSE"}</b>
                  </div>
                  <p className="text-slate-400 text-[10px] mt-0.5">Source vertex is verified in campus graph.</p>
                </div>

                <div className={`p-3 rounded-xl border ${u1Result.q ? 'bg-emerald-950/20 border-emerald-800/60' : 'bg-red-950/20 border-red-800/60'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Predicate Q: t ∈ V</span>
                    {u1Result.q ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Value: <b className={u1Result.q ? "text-emerald-400" : "text-rose-400"}>{u1Result.q ? "TRUE" : "FALSE"}</b>
                  </div>
                  <p className="text-slate-400 text-[10px] mt-0.5">Destination vertex is verified in campus graph.</p>
                </div>

                <div className={`p-3 rounded-xl border ${u1Result.r ? 'bg-emerald-950/20 border-emerald-800/60' : 'bg-red-950/20 border-red-800/60'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Predicate R: s ≠ t</span>
                    {u1Result.r ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Value: <b className={u1Result.r ? "text-emerald-400" : "text-rose-400"}>{u1Result.r ? "TRUE" : "FALSE"}</b>
                  </div>
                  <p className="text-slate-400 text-[10px] mt-0.5">Distinct endpoints guarantee non-reflexive path.</p>
                </div>

                <div className={`p-3 rounded-xl border ${u1Result.s ? 'bg-emerald-950/20 border-emerald-800/60' : 'bg-red-950/20 border-red-800/60'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Predicate S: Reachable(s, t)</span>
                    {u1Result.s ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Value: <b className={u1Result.s ? "text-emerald-400" : "text-rose-400"}>{u1Result.s ? "TRUE" : "FALSE"}</b>
                  </div>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    {u1Result.s ? `Dijkstra path exists (${u1Result.distance}m).` : "No connecting path in active graph."}
                  </p>
                </div>
              </div>
            )}

            {/* Compound Proposition Result Callout */}
            {u1Result && (
              <div className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                u1Result.compoundValid 
                  ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200' 
                  : 'bg-rose-950/40 border-rose-800 text-rose-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  {u1Result.compoundValid ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-rose-400" />}
                  <div>
                    <span className="font-bold">
                      Compound Conclusion: ValidRoute({u1Source}, {u1Destination}) = {u1Result.compoundValid ? 'TRUE' : 'FALSE'}
                    </span>
                    <p className="text-[11px] opacity-80 mt-0.5">
                      {u1Result.compoundValid
                        ? 'All conjuncts evaluate to True. Dijkstra route computation proceeds deterministically.'
                        : 'Conjunction failure: At least one proposition evaluates to False, terminating route execution.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mathematical Proof of Dijkstra Correctness */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-400" />
              Mathematical Proof of Dijkstra's Algorithm Correctness (Loop Invariant)
            </h3>
            
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-3 leading-relaxed">
              <p>
                <b className="text-white">Theorem:</b> When Dijkstra's algorithm adds a vertex <span className="font-mono text-sky-300">u</span> to the settled set <span className="font-mono text-sky-300">S</span>, its tentative distance <span className="font-mono text-sky-300">dist[u]</span> equals the true shortest path distance <span className="font-mono text-sky-300">δ(s, u)</span> from the source <span className="font-mono text-sky-300">s</span>.
              </p>

              <div className="border-l-2 border-sky-500 pl-3 space-y-1">
                <div className="font-semibold text-sky-300">Proof by Contradiction:</div>
                <p>
                  Assume towards a contradiction that <span className="font-mono text-white">v</span> is the <i>first</i> vertex extracted from the min-heap for which <span className="font-mono text-amber-300">dist[v] &gt; δ(s, v)</span>.
                </p>
                <p>
                  Consider an actual shortest path <span className="font-mono text-white">P</span> from <span className="font-mono text-white">s</span> to <span className="font-mono text-white">v</span>. Since <span className="font-mono text-white">s ∈ S</span> and <span className="font-mono text-white">v ∉ S</span>, there must exist an edge <span className="font-mono text-white">(x, y)</span> on <span className="font-mono text-white">P</span> such that <span className="font-mono text-white">x ∈ S</span> and <span className="font-mono text-white">y ∉ S</span>.
                </p>
                <p>
                  Because edge weights are non-negative (<span className="font-mono text-emerald-300">w(e) ≥ 0</span>), subpaths of shortest paths are shortest paths. Therefore:
                  <br />
                  <span className="font-mono text-white font-bold block my-1">
                    dist[y] = δ(s, y) ≤ δ(s, v) &lt; dist[v]
                  </span>
                </p>
                <p>
                  However, our min-heap priority queue selected <span className="font-mono text-white">v</span> before <span className="font-mono text-white">y</span>, which by definition means <span className="font-mono text-amber-300">dist[v] ≤ dist[y]</span>. This is a direct contradiction! Hence <span className="font-mono text-emerald-300">dist[u] = δ(s, u)</span> holds for all settled vertices.
                </p>
              </div>

              <div className="bg-red-950/40 border border-red-800/60 p-3 rounded-lg text-red-200">
                <b className="text-red-400">Why Negative Weights Violate the Greedy Choice Property:</b>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  If negative weights were allowed, a future edge on a path from <span className="font-mono">y</span> could reduce the distance below <span className="font-mono">dist[v]</span> after <span className="font-mono">v</span> has already been marked final and closed, rendering the greedy local choice invalid.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNIT 2: BASIC COUNTING */}
      {activeUnit === 'unit2' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Hash className="w-5 h-5 text-sky-400" />
              Unit 2: Basic Counting & Combinatorial Path Enumeration
            </h2>
            <span className="text-xs text-amber-400 font-mono">
              Rule of Product • Permutations P(n, k)
            </span>
          </div>

          <div className="text-xs text-slate-300 leading-relaxed space-y-3">
            <p>
              In graph theory and combinatorics, finding the total number of simple paths between two vertices is a fundamental problem governed by the <b>Rule of Product</b> and <b>Permutations</b>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
                <span className="font-bold text-amber-400">Complete Graphs K_n (Worst Case Factorial Explosion):</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  In a complete graph on <span className="font-mono text-white">n</span> vertices, any ordered subset of intermediate vertices forms a valid simple path. The number of paths between two vertices is:
                </p>
                <div className="bg-slate-900 p-2.5 rounded font-mono text-center text-sky-300 text-xs">
                  Total Paths = ∑_(k=0)^(n-2) P(n-2, k) = ∑_(k=0)^(n-2) (n-2)! / (n-2-k)!
                </div>
                <p className="text-[11px] text-slate-400">
                  For n=10, there are <b className="text-white">109,601</b> simple paths. For our campus graph with n=16 vertices, a complete graph would possess over <b className="text-rose-400">237,490,000,000 (237 billion)</b> simple paths!
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
                <span className="font-bold text-emerald-400">Campus Graphs (Sparse & Planar Bounded Growth):</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Our actual campus graph is planar and sparse, with average degree <span className="font-mono text-white">d_avg ≈ 3.88</span>. Walkways intersect at physical junctions.
                </p>
                <div className="bg-slate-900 p-2.5 rounded font-mono text-center text-emerald-300 text-xs">
                  Search Tree Branching Factor ≤ Δ(G) = max deg(v) = 5
                </div>
                <p className="text-[11px] text-slate-400">
                  Depth bounding in DFS prevents exponential backtracking while allowing exact comparison of genuine alternate paths.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Simple Path Enumerator */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Live Campus Simple Path Counter:
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-slate-400">Origin Vertex:</label>
                <select
                  value={u2Source}
                  onChange={(e) => setU2Source(e.target.value)}
                  className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                >
                  {locations.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.short_name || loc.name} ({loc.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400">Destination Vertex:</label>
                <select
                  value={u2Destination}
                  onChange={(e) => setU2Destination(e.target.value)}
                  className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                >
                  {locations.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.short_name || loc.name} ({loc.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400">Max Depth Limit ({u2Depth} hops):</label>
                <input
                  type="range"
                  min="2"
                  max="6"
                  value={u2Depth}
                  onChange={(e) => setU2Depth(parseInt(e.target.value))}
                  className="w-full mt-2 accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleEnumeratePaths}
                  disabled={u2Loading || u2Source === u2Destination}
                  className="w-full py-2 px-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors shadow-sm"
                >
                  {u2Loading ? 'Counting...' : 'Enumerate Paths'}
                </button>
              </div>
            </div>

            {u2Paths && (
              <div className="mt-2 bg-slate-900 rounded-xl p-3 border border-slate-800 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    Found {u2Paths.total_paths_found} Simple Path(s) within depth ≤ {u2Paths.max_depth_checked}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    DFS Traversal Stack Bounded
                  </span>
                </div>

                <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5 pr-1 text-xs">
                  {u2Paths.paths.slice(0, 5).map((p, idx) => (
                    <div key={idx} className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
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
                      <div className="text-[11px] text-slate-400 shrink-0 ml-2">
                        <b className="text-white">{p.total_distance}m</b> • {p.hop_count} hops
                      </div>
                    </div>
                  ))}
                  {u2Paths.paths.length > 5 && (
                    <div className="text-center text-[11px] text-slate-500 italic py-1">
                      ...and {u2Paths.paths.length - 5} more simple paths
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UNIT 3: PIGEONHOLE PRINCIPLE */}
      {activeUnit === 'unit3' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              Unit 3: Advanced Counting — The Pigeonhole Principle Interactive Simulation
            </h2>
          </div>

          <div className="bg-indigo-950/30 border border-indigo-800/60 p-4 rounded-xl text-xs text-indigo-200 leading-relaxed">
            <b>Generalized Pigeonhole Principle (Dirichlet's Box Principle):</b> If <span className="font-mono text-white">N</span> objects are distributed among <span className="font-mono text-white">k</span> containers, then at least one container must contain at least <span className="font-mono text-white">⌈N / k⌉</span> objects.
          </div>

          {/* Interactive Campus Scenario */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Interactive Campus Simulation: Central Library Study Rooms Allocation
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-400">Number of Student Project Groups (N = {studyGroups}):</label>
                <input
                  type="range"
                  min="2"
                  max="40"
                  value={studyGroups}
                  onChange={(e) => setStudyGroups(parseInt(e.target.value))}
                  className="w-full mt-2 accent-sky-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-slate-400">Available Quiet Study Rooms in Library (k = {libraryRooms}):</label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={libraryRooms}
                  onChange={(e) => setLibraryRooms(parseInt(e.target.value))}
                  className="w-full mt-2 accent-sky-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Visual Pigeonhole Containers */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Pigeonhole Principle Formal Assertion:
                </span>
                <span className="font-bold text-emerald-400">
                  ⌈{studyGroups} / {libraryRooms}⌉ = {pigeonholeMin} group(s) per room minimum
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: libraryRooms }).map((_, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Room {idx + 1}</span>
                    <div className="text-sm font-bold text-sky-400 mt-1">
                      {idx === 0 ? `≥ ${pigeonholeMin} Groups` : 'Occupied'}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-400 mt-1">
                Conclusion: No matter how campus administration schedules {studyGroups} student groups across {libraryRooms} rooms, at least one study room is guaranteed to host {pigeonholeMin} or more groups concurrently.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* UNIT 4: RECURRENCE RELATIONS */}
      {activeUnit === 'unit4' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5 animate-in fade-in">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-sky-400" />
            Unit 4: Recurrence Relations & Algorithm Complexity Analysis
          </h2>

          <div className="text-xs text-slate-300 leading-relaxed space-y-3">
            <p>
              Recurrence relations express the runtime or combinatorial count of an entity in terms of smaller instances of the same problem.
            </p>

            {/* Fibonacci Demonstration */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                  Second-Order Linear Homogeneous Recurrence: Fibonacci Sequence
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">Step n:</span>
                  <input
                    type="number"
                    min="2"
                    max="15"
                    value={fibN}
                    onChange={(e) => setFibN(Math.max(2, Math.min(15, parseInt(e.target.value) || 2)))}
                    className="w-16 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-center font-bold text-white"
                  />
                </div>
              </div>

              <div className="bg-slate-900 p-3 rounded-lg font-mono text-center text-xs text-sky-300">
                F(n) = F(n-1) + F(n-2) with base cases F(0)=0, F(1)=1
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-mono">
                {fibSequence.map((val, idx) => (
                  <div key={idx} className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-center min-w-[48px]">
                    <span className="text-[10px] text-slate-500 block">F({idx})</span>
                    <span className="text-white font-bold">{val}</span>
                  </div>
                ))}
              </div>

              {/* Complexity Comparison Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 mt-2">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 text-slate-400">
                      <th className="p-2.5 text-left font-semibold">Algorithm / Recurrence</th>
                      <th className="p-2.5 text-left font-semibold">Recurrence Formula</th>
                      <th className="p-2.5 text-left font-semibold">Time Complexity</th>
                      <th className="p-2.5 text-left font-semibold">Paradigm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                    <tr>
                      <td className="p-2.5 font-sans font-medium text-white">Naive Fibonacci Tree</td>
                      <td className="p-2.5 text-purple-300">T(n) = T(n-1) + T(n-2) + c</td>
                      <td className="p-2.5 font-bold text-rose-400">O(2ⁿ) Exponential</td>
                      <td className="p-2.5 font-sans text-slate-400">Naive Recursion</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-sans font-medium text-white">Dijkstra Shortest Path</td>
                      <td className="p-2.5 text-emerald-300">Greedy min-heap relaxation</td>
                      <td className="p-2.5 font-bold text-emerald-400">O((V + E) log V)</td>
                      <td className="p-2.5 font-sans text-slate-400">Greedy Algorithm</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-sans font-medium text-white">Floyd-Warshall All-Pairs</td>
                      <td className="p-2.5 text-sky-300">d[i,j,k] = min(d[i,j,k-1], d[i,k,k-1]+d[k,j,k-1])</td>
                      <td className="p-2.5 font-bold text-amber-400">O(V³) Cubic</td>
                      <td className="p-2.5 font-sans text-slate-400">Dynamic Programming</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-purple-950/30 border border-purple-800/60 p-3.5 rounded-xl text-xs text-purple-200">
                <b className="text-purple-300">Faculty Defense Distinction:</b>
                <p className="mt-1 leading-relaxed text-[11px] text-purple-300/90">
                  Dijkstra's shortest-path algorithm is <b>not</b> defined by a Fibonacci recurrence. Dijkstra is an iterative greedy algorithm with complexity <span className="font-mono text-white">O((V + E) log V)</span> using a binary heap (or <span className="font-mono text-white">O(E + V log V)</span> using a Fibonacci heap data structure). The Fibonacci recurrence illustrates how naive recursive divide-and-conquer leads to exponential <span className="font-mono text-white">O(2^n)</span> trees, demonstrating why greedy graph algorithms are computationally superior.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNIT 5: MODULAR ARITHMETIC */}
      {activeUnit === 'unit5' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <RotateCw className="w-5 h-5 text-sky-400" />
              Unit 5: Modular Arithmetic & Campus Patrol Cyclic Shift Scheduling
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              a ≡ r (mod m)
            </span>
          </div>

          <div className="text-xs text-slate-300 leading-relaxed space-y-3">
            <p>
              Modular arithmetic (clock arithmetic) is applied in campus management for cyclic schedules, shift handovers, and circular buffer queues.
            </p>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Campus Security Patrol Scheduler Simulation:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-slate-400">Elapsed Campus Hours (t = {patrolHour} hrs):</label>
                  <input
                    type="range"
                    min="0"
                    max="48"
                    value={patrolHour}
                    onChange={(e) => setPatrolHour(parseInt(e.target.value) || 0)}
                    className="w-full mt-2 accent-sky-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-slate-400">Number of Checkpoint Stations (m = {checkpointCount}):</label>
                  <input
                    type="range"
                    min="3"
                    max="6"
                    value={checkpointCount}
                    onChange={(e) => setCheckpointCount(parseInt(e.target.value) || 3)}
                    className="w-full mt-2 accent-sky-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Cyclic Checkpoint Ring */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">
                    Modular Congruence: {patrolHour} mod {checkpointCount} = <b className="text-emerald-400">{activeCheckpointIdx}</b>
                  </span>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Station: Checkpoint #{activeCheckpointIdx + 1}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {patrolCheckpoints.map((cp, idx) => {
                    const isActive = idx === activeCheckpointIdx;
                    return (
                      <div
                        key={cp.id}
                        className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                          isActive
                            ? 'bg-emerald-950/60 border-emerald-500 text-white shadow-lg shadow-emerald-950'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-lg">{cp.icon}</span>
                        <span className="text-[10px] font-mono font-bold mt-1 text-sky-400">Index {idx}</span>
                        <span className="text-xs font-semibold mt-0.5 leading-tight">{cp.name}</span>
                        {isActive && (
                          <span className="mt-1 text-[9px] font-bold uppercase bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded-full">
                            Active Patrol
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between font-mono">
                  <span>m divides ({patrolHour} - {activeCheckpointIdx}) = {patrolHour - activeCheckpointIdx}</span>
                  <span className="text-white">Quotient Cycles Completed: {Math.floor(patrolHour / checkpointCount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNIT 6: GRAPH THEORY COMPREHENSIVE */}
      {activeUnit === 'unit6' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col gap-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Network className="w-5 h-5 text-sky-400" />
              Unit 6: Graph Theory Comprehensive Academic Foundation
            </h2>
            {graphAnalysis && (
              <span className="text-xs text-emerald-400 font-mono bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                Live Campus Graph: |V|={graphAnalysis.vertex_count}, |E|={graphAnalysis.active_edge_count}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <span className="font-bold text-sky-400">1. Undirected Graph Definition:</span>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                A campus graph is an ordered pair <span className="font-mono text-white">G = (V, E)</span> where <span className="font-mono text-white">V</span> is a non-empty set of vertices (|V|={graphAnalysis?.vertex_count ?? 16}) and <span className="font-mono text-white">E</span> is a set of unordered pairs representing bidirectional walkways (|E|={graphAnalysis?.active_edge_count ?? 31}).
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <span className="font-bold text-emerald-400">2. Weighted Metric Space:</span>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Weight functions <span className="font-mono text-white">w_d: E → ℝ+</span> (distance) and <span className="font-mono text-white">w_t: E → ℝ+</span> (estimated walking time) assign strictly non-negative real numbers to every walkway, ensuring optimal substructure and loop-free shortest paths under Dijkstra’s algorithm.
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <span className="font-bold text-purple-400">3. Handshaking Lemma Verification:</span>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Every walkway edge contributes exactly 2 to the sum of vertex degrees: <span className="font-mono text-white">∑ deg(v) = 2|E| = {graphAnalysis?.handshaking_lemma?.two_times_edges ?? 62}</span>. An immediate corollary is that the number of vertices with odd degree must be even.
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <span className="font-bold text-amber-400">4. Trees vs General Planar Graphs:</span>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                A spanning tree on {graphAnalysis?.vertex_count ?? 16} vertices contains exactly <span className="font-mono text-white">|V| - 1 = {(graphAnalysis?.vertex_count ?? 16) - 1}</span> edges. Our IITB campus graph contains <span className="font-mono text-white">{graphAnalysis?.active_edge_count ?? 31}</span> active edges and {Math.max(0, (graphAnalysis?.active_edge_count ?? 31) - (graphAnalysis?.vertex_count ?? 16) + 1)} fundamental cycles, providing path redundancy for alternative routes.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}