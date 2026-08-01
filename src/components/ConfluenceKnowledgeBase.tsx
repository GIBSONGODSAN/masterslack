import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  Database, 
  Plus, 
  Clock, 
  CheckCircle2, 
  ExternalLink, 
  RefreshCw,
  Zap,
  Tag
} from 'lucide-react';
import { RunbookPage, CacheStats } from '../types';

export const ConfluenceKnowledgeBase: React.FC = () => {
  const [pages, setPages] = useState<RunbookPage[]>([]);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cqlQuery, setCqlQuery] = useState('space in ("OPS","INC","RUNBOOKS") AND text ~ "database" ORDER BY lastmodified DESC');
  const [isSearching, setIsSearching] = useState(false);
  
  // New Runbook modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSpaceKey, setNewSpaceKey] = useState('OPS');
  const [newExcerpt, setNewExcerpt] = useState('');
  const [newContent, setNewContent] = useState('');

  const fetchKnowledgeBase = async () => {
    setIsSearching(true);
    try {
      const res = await fetch('/api/confluence/pages');
      const data = await res.json();
      setPages(data.pages || []);
      setCacheStats(data.cache_stats || null);
    } catch (err) {
      console.error('Error fetching Confluence pages:', err);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeBase();
  }, []);

  const handleAddRunbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    try {
      const res = await fetch('/api/confluence/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          space_key: newSpaceKey,
          excerpt: newExcerpt,
          content: newContent
        })
      });
      const data = await res.json();
      if (data.page) {
        setPages([data.page, ...pages]);
        setShowAddModal(false);
        setNewTitle('');
        setNewExcerpt('');
        setNewContent('');
      }
    } catch (err) {
      console.error('Error adding runbook:', err);
    }
  };

  const filteredPages = pages.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.space_key.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Cache Efficiency Gauge */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-400 font-semibold text-xs uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Atlassian Confluence & Rovo Context Engine</span>
          </div>
          <h2 className="text-xl font-bold text-white">Confluence Incident Runbooks & CQL RAG</h2>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl">
            Channel Agents query Confluence space pages using Confluence Query Language (CQL). Mappings are cached in memory with a 15-minute TTL to reduce API throttling.
          </p>
        </div>

        {cacheStats && (
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 flex items-center space-x-6 min-w-[280px]">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">15-Min TTL Cache</span>
              <div className="text-lg font-bold text-emerald-400 font-mono">
                {cacheStats.hits} Hits / {cacheStats.misses} Misses
              </div>
              <span className="text-[11px] text-slate-400">
                Hit Ratio: {(((cacheStats.hits) / (cacheStats.hits + cacheStats.misses || 1)) * 100).toFixed(0)}%
              </span>
            </div>

            <div className="border-l border-slate-800 pl-4">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">LRU Capacity</span>
              <div className="text-sm font-mono font-bold text-slate-200">
                {cacheStats.size} / {cacheStats.maxsize}
              </div>
              <span className="text-[10px] text-slate-400">TTL: {cacheStats.ttl_seconds}s</span>
            </div>
          </div>
        )}
      </div>

      {/* CQL Query Tester Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-200 flex items-center space-x-2">
            <Search className="w-4 h-4 text-indigo-400" />
            <span>Confluence Query Language (CQL) Tester</span>
          </label>
          <span className="text-[11px] font-mono text-slate-400">REST API v2 / Rovo Endpoint</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={cqlQuery}
            onChange={(e) => setCqlQuery(e.target.value)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-indigo-300 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={fetchKnowledgeBase}
            disabled={isSearching}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition flex items-center space-x-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSearching ? 'animate-spin' : ''}`} />
            <span>Execute CQL</span>
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Filter runbooks by keyword, title, space..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-lg transition flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>Add New Runbook Page</span>
        </button>
      </div>

      {/* Runbook Pages List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPages.map((page) => (
          <div
            key={page.page_id}
            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-all shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  Space: {page.space_key}
                </span>
                <span className="text-[11px] font-mono text-slate-500">{page.page_id}</span>
              </div>

              <h3 className="text-sm font-bold text-slate-100">{page.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{page.excerpt}</p>

              <div className="mt-3 p-3 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-line max-h-36 overflow-y-auto">
                {page.content}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-mono text-[10px]">CQL Relevance Score: {(page.score * 100).toFixed(0)}%</span>
              <a
                href={page.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 hover:text-indigo-300 font-mono text-[11px] flex items-center space-x-1"
              >
                <span>Atlassian Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Runbook Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Plus className="w-5 h-5 text-emerald-400" />
              <span>Create New Confluence Incident Runbook</span>
            </h3>

            <form onSubmit={handleAddRunbook} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Runbook Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Redis Session Store High Memory Failover"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Space Key</label>
                  <select
                    value={newSpaceKey}
                    onChange={(e) => setNewSpaceKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="OPS">OPS (Operations)</option>
                    <option value="RUNBOOKS">RUNBOOKS</option>
                    <option value="INC">INC (Incidents)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Excerpt</label>
                  <input
                    type="text"
                    placeholder="Short summary..."
                    value={newExcerpt}
                    onChange={(e) => setNewExcerpt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Remediation Steps Content (Markdown / Text)</label>
                <textarea
                  rows={4}
                  required
                  placeholder="1. Check active connections...\n2. Run cleanup script..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition shadow-md shadow-emerald-600/20"
                >
                  Save Runbook
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
