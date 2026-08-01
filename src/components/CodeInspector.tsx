import React, { useState, useEffect } from 'react';
import { 
  FileCode2, 
  Copy, 
  Check, 
  Download, 
  Search, 
  Layers, 
  Terminal, 
  FolderCheck,
  CheckCircle2
} from 'lucide-react';

export const CodeInspector: React.FC = () => {
  const [files, setFiles] = useState<Record<string, string>>({});
  const [selectedFileName, setSelectedFileName] = useState<string>('config.py');
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCodeFiles = async () => {
      try {
        const res = await fetch('/api/python-files');
        const data = await res.json();
        if (data.files) {
          setFiles(data.files);
        }
      } catch (err) {
        console.error('Error loading Python code files:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCodeFiles();
  }, []);

  const currentContent = files[selectedFileName] || '# Loading code file...';

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const FILE_DESCRIPTIONS: Record<string, string> = {
    'config.py': 'Pydantic Settings module containing Slack OAuth tokens, Atlassian domain, space keys, channel mappings, and rate limit constants.',
    'confluence_client.py': 'Async REST v2 & Rovo search client using Confluence Query Language (CQL), exponential backoff rate limit retry (429), and 15-min TTL caching.',
    'channel_agent.py': 'Worker node class with domain system prompts, heuristic noise filter, Pydantic entity extraction (Service, Metric, Error Code), and runbook retrieval.',
    'master_agent.py': 'Master Orchestrator Agent reading AsyncIO Queue, deduplicating cascading channel alerts, identifying root causes, and generating Slack Block Kit briefings.',
    'main.py': 'Async main entrypoint initializing Slack Bolt Socket Mode (AsyncSocketModeHandler), queue tasks, signal handlers, and graceful shutdown loops.',
    'requirements.txt': 'Production Python dependencies (slack-bolt, pydantic, httpx, cachetools, structlog, google-genai).'
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileCode2 className="w-4 h-4" />
            <span>Modular Production Architecture</span>
          </div>
          <h2 className="text-xl font-bold text-white">Python Multi-Agent Code Inspector</h2>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl">
            Inspect, copy, or download the exact modular Python architecture files powering this Slack alert monitoring & Confluence RAG escalation framework.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCopy}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl transition flex items-center space-x-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-indigo-400" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy Source'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-indigo-600/20 flex items-center space-x-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download {selectedFileName}</span>
          </button>
        </div>
      </div>

      {/* File Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {Object.keys(FILE_DESCRIPTIONS).map((fileName) => {
          const isActive = selectedFileName === fileName;
          return (
            <button
              key={fileName}
              onClick={() => setSelectedFileName(fileName)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-indigo-950/40 border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`font-mono text-xs font-bold ${isActive ? 'text-indigo-300' : 'text-slate-200'}`}>
                  {fileName}
                </span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>}
              </div>
              <span className="text-[10px] text-slate-400 block line-clamp-1">
                {fileName.endsWith('.py') ? 'Python Module' : 'Dependencies'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected File Description Bar */}
      <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-xs flex items-center justify-between text-slate-300">
        <div className="flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-amber-400" />
          <span className="font-mono text-indigo-300 font-bold">/python_agent/{selectedFileName}</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">{FILE_DESCRIPTIONS[selectedFileName]}</span>
        </div>
        <span className="font-mono text-[11px] text-slate-500 hidden sm:inline">
          {currentContent.split('\n').length} lines
        </span>
      </div>

      {/* Code Viewer Container */}
      <div className="bg-[#0D1117] border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs shadow-2xl">
        <div className="bg-[#161B22] px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-slate-400">
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
            <span className="ml-2 font-bold text-slate-300 text-[11px]">{selectedFileName}</span>
          </div>

          <div className="relative w-48">
            <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0D1117] border border-slate-800 rounded px-2 pl-7 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="p-4 overflow-x-auto max-h-[600px]">
          {loading ? (
            <div className="p-8 text-center text-slate-400">Loading code module...</div>
          ) : (
            <table className="w-full border-collapse">
              <tbody>
                {currentContent.split('\n').map((line, index) => {
                  const lineNum = index + 1;
                  const isMatch = searchQuery && line.toLowerCase().includes(searchQuery.toLowerCase());
                  return (
                    <tr
                      key={index}
                      className={`hover:bg-slate-800/40 ${isMatch ? 'bg-amber-500/20' : ''}`}
                    >
                      <td className="pr-4 text-right text-slate-600 select-none w-10 text-[10px]">
                        {lineNum}
                      </td>
                      <td className="pl-2 text-slate-200 whitespace-pre leading-relaxed">
                        {line}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
};
