import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import NavigatorPage from './pages/NavigatorPage';
import GraphAnalyticsPage from './pages/GraphAnalyticsPage';
import DiscreteMathLab from './pages/DiscreteMathLab';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100 selection:bg-sky-500 selection:text-white">
        {/* Sticky Global Navigation */}
        <Navbar />

        {/* Main Application Content */}
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<NavigatorPage />} />
            <Route path="/navigator" element={<Navigate to="/" replace />} />
            <Route path="/analytics" element={<GraphAnalyticsPage />} />
            <Route path="/discrete-math" element={<DiscreteMathLab />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Global Academic Footer */}
        <footer className="border-t border-slate-800 bg-slate-900 py-6 text-xs text-slate-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-200">IIT Bombay Smart Campus Navigation</span>
              <span>— Course MM0705: Discrete Mathematics</span>
            </div>
            <div className="flex items-center gap-4 text-slate-500">
              <span>Graph Theory (Unit 6)</span>
              <span>•</span>
              <span>Dijkstra Shortest Path</span>
              <span>•</span>
              <span>Yen's K-Shortest Paths</span>
              <span>•</span>
              <span>Handshaking Lemma Verified</span>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}
