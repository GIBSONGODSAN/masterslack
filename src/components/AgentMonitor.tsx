import React from 'react';
import { 
  Bot, 
  ArrowRight, 
  Database, 
  BookOpen, 
  CheckCircle, 
  XCircle, 
  AlertOctagon, 
  ExternalLink, 
  ListFilter,
  Check,
  Cpu,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { AlertEvaluation, ConsolidatedIncident } from '../types';

interface AgentMonitorProps {
  evaluations: AlertEvaluation[];
  activeIncident: ConsolidatedIncident | null;
  onClear: () => void;
}

export const AgentMonitor: React.FC<AgentMonitorProps> = ({
  evaluations,
  activeIncident,
  onClear
}) => {
  return (
    <div className="space-y-6">
      
      {/* Visual Agent Pipeline Architecture Flow */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-100">Async Multi-Agent Execution Pipeline</h3>
          </div>
          <button
            onClick={onClear}
            className="text-xs text-slate-400 hover:text-slate-200 hover:underline transition"
          >
            Clear Activity Feed
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
          
          {/* Step 1: Slack Channel Ingestion */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase font-bold text-slate-500">Step 1: Listening</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <h4 className="text-xs font-bold text-slate-200">Slack Socket Mode</h4>
              <p className="text-[11px] text-slate-400 mt-1">Multi-channel listener parsing bot alerts across domains.</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] font-mono text-indigo-400">
              {evaluations.length} payload(s) ingested
            </div>
          </div>

          {/* Step 2: Channel Worker Agents */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase font-bold text-slate-500">Step 2: Channel Agents</span>
                <Bot className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <h4 className="text-xs font-bold text-slate-200">Domain Entity Extractor</h4>
              <p className="text-[11px] text-slate-400 mt-1">Noise filtering & key entity extraction (Service, Metric, Error Code).</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] font-mono text-emerald-400">
              Noise Filter Active
            </div>
          </div>

          {/* Step 3: Confluence RAG Knowledge Base */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase font-bold text-slate-500">Step 3: Confluence RAG</span>
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <h4 className="text-xs font-bold text-slate-200">Confluence / Rovo CQL</h4>
              <p className="text-[11px] text-slate-400 mt-1">CQL runbook queries with 15-min in-memory TTL caching.</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] font-mono text-amber-400">
              LRU Cache TTL 900s
            </div>
          </div>

          {/* Step 4: Master Orchestrator */}
          <div className="bg-slate-950 border border-indigo-500/30 rounded-xl p-4 flex flex-col justify-between bg-indigo-950/10">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase font-bold text-indigo-400">Step 4: Master Agent</span>
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <h4 className="text-xs font-bold text-slate-100">Correlation & Briefing</h4>
              <p className="text-[11px] text-slate-400 mt-1">Deduplicates cascading outages into 1 Shift Engineer Briefing.</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] font-mono text-rose-400">
              {activeIncident ? `Correlated: ${activeIncident.incident_id}` : 'Queue Listening'}
            </div>
          </div>

        </div>
      </div>

      {/* Evaluated Alert Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
            <ListFilter className="w-4 h-4 text-indigo-400" />
            <span>Channel Agent Evaluation Feed ({evaluations.length})</span>
          </h3>
        </div>

        {evaluations.length === 0 ? (
          <div className="bg-slate-900 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-400">
            <Zap className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">No alerts evaluated yet.</p>
            <p className="text-xs text-slate-500 mt-1">Use the Alert Simulator above to trigger test Slack alerts.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {evaluations.map((ev) => (
              <div
                key={ev.alert_id}
                className={`border rounded-xl p-4 transition-all ${
                  ev.is_actionable
                    ? (ev.severity === 'P1' 
                        ? 'bg-rose-950/20 border-rose-500/30' 
                        : 'bg-slate-900 border-slate-800')
                    : 'bg-slate-950/50 border-slate-800/60 opacity-75'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-slate-200">{ev.alert_id}</span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                      {ev.channel_name}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      ev.severity === 'P1' ? 'bg-rose-500 text-white' :
                      ev.severity === 'P2' ? 'bg-amber-500 text-slate-950' :
                      ev.severity === 'P3' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {ev.severity}
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-xs">
                    {ev.is_actionable ? (
                      <span className="flex items-center space-x-1 text-emerald-400 font-semibold text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Actionable Incident</span>
                      </span>
                    ) : (
                      <span className="flex items-center space-x-1 text-slate-400 text-[11px]">
                        <XCircle className="w-3.5 h-3.5 text-slate-500" />
                        <span>Informational Noise</span>
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">
                      Confidence: {(ev.confidence_score * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-200 font-medium">{ev.incident_summary}</p>

                {/* Entity extraction chips */}
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800 font-mono text-slate-300">
                    Service: <strong className="text-indigo-300">{ev.extracted_entities.service}</strong>
                  </span>
                  <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800 font-mono text-slate-300">
                    Env: <strong className="text-slate-200">{ev.extracted_entities.environment}</strong>
                  </span>
                  {ev.extracted_entities.metric && (
                    <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800 font-mono text-amber-300">
                      Metric: {ev.extracted_entities.metric}
                    </span>
                  )}
                  {ev.extracted_entities.error_code && (
                    <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800 font-mono text-rose-400">
                      Error: {ev.extracted_entities.error_code}
                    </span>
                  )}
                </div>

                {/* Confluence Runbook Link */}
                {ev.confluence_reference_urls && ev.confluence_reference_urls.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                      <span>Confluence Runbook Reference:</span>
                    </span>
                    <a
                      href={ev.confluence_reference_urls[0]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 font-mono text-[11px]"
                    >
                      <span>Open Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
