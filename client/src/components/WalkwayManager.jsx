import React, { useState } from 'react';
import { 
  X, AlertTriangle, ShieldCheck, RotateCcw, 
  Search, CheckCircle, Ban, Filter
} from 'lucide-react';

export default function WalkwayManager({
  isOpen = false,
  onClose,
  walkways = [],
  locations = [],
  blockedWalkways = [],
  onToggleBlock,
  onResetAll,
}) {
  const [filter, setFilter] = useState('all'); // 'all', 'blocked', 'open'
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const locMap = {};
  locations.forEach(loc => {
    locMap[loc.id] = loc;
  });

  const blockedSet = new Set(blockedWalkways);

  const filteredWalkways = walkways.filter(w => {
    const isBlocked = blockedSet.has(w.id);
    if (filter === 'blocked' && !isBlocked) return false;
    if (filter === 'open' && isBlocked) return false;

    const srcName = locMap[w.source]?.name || '';
    const dstName = locMap[w.destination]?.name || '';
    const desc = w.description || '';
    const q = search.toLowerCase();

    return w.id.toLowerCase().includes(q) ||
           srcName.toLowerCase().includes(q) ||
           dstName.toLowerCase().includes(q) ||
           desc.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] shadow-2xl flex flex-col text-slate-100 overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Campus Walkway Obstruction Manager
              </h3>
              <p className="text-xs text-slate-400">
                Simulate campus maintenance, construction closures, or hazards. Blocked edges are excluded from Dijkstra path calculations.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters and Search Bar */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search walkways by ID or building..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'all' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              All ({walkways.length})
            </button>
            <button
              onClick={() => setFilter('blocked')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'blocked' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Blocked ({blockedSet.size})
            </button>
            <button
              onClick={() => setFilter('open')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'open' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Open ({walkways.length - blockedSet.size})
            </button>
          </div>
        </div>

        {/* Walkway List */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
          {filteredWalkways.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No walkways found matching criteria.
            </div>
          ) : (
            filteredWalkways.map(w => {
              const isBlocked = blockedSet.has(w.id);
              const src = locMap[w.source];
              const dst = locMap[w.destination];

              return (
                <div
                  key={w.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    isBlocked
                      ? 'bg-rose-950/20 border-rose-900/60'
                      : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-slate-400 px-2 py-1 rounded bg-slate-800">
                      {w.id}
                    </span>
                    <div className="flex flex-col">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{src?.name}</span>
                        <span className="text-slate-500">↔</span>
                        <span>{dst?.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{w.distance_meters}m</span>
                        <span>•</span>
                        <span>~{Math.round(w.estimated_time_seconds / 60 * 10) / 10} min</span>
                        <span>•</span>
                        <span className={w.is_accessible !== false ? 'text-emerald-400' : 'text-amber-400'}>
                          {w.is_accessible !== false ? '♿ Accessible' : '⚠️ Stairs Only'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleBlock(w.id)}
                    className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                      isBlocked
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isBlocked ? (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        <span>Blocked (Click to Open)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Open (Click to Block)</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            {blockedSet.size === 0 ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> All campus walkways open & navigable.
              </span>
            ) : (
              <span className="text-amber-400">
                {blockedSet.size} walkway(s) currently closed.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {blockedSet.size > 0 && (
              <button
                onClick={onResetAll}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All to Open</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="py-1.5 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
