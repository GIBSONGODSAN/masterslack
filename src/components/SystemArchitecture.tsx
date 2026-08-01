import React from 'react';
import { 
  Layers, 
  Bot, 
  Database, 
  BookOpen, 
  ShieldCheck, 
  Cpu, 
  Radio, 
  CheckCircle2, 
  ArrowRight,
  Zap,
  Server,
  Lock,
  MessageSquare
} from 'lucide-react';

export const SystemArchitecture: React.FC = () => {
  return (
    <div className="space-y-6">
      
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider mb-1">
          <Layers className="w-4 h-4" />
          <span>System Specifications & Architectural Deep-Dive</span>
        </div>
        <h2 className="text-xl font-bold text-white">Slack Multi-Agent Incident Automation Architect</h2>
        <p className="text-slate-400 text-sm mt-1 max-w-3xl">
          An async-first Python multi-agent system designed to monitor automated Slack alerts, cross-reference Atlassian Confluence incident runbooks via CQL, deduplicate cascading outages, and escalate actionable intelligence to Shift Engineers.
        </p>
      </div>

      {/* Visual Architectural Data Flow Diagram */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-indigo-400" />
          <span>End-to-End Async Data Flow Architecture</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 relative text-xs">
          
          {/* Node 1 */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="font-mono text-[10px] uppercase font-bold">1. Input Ingestion</span>
                <Radio className="w-4 h-4 text-emerald-400" />
              </div>
              <h4 className="font-bold text-white text-xs">Slack Socket Mode</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                `AsyncSocketModeHandler` connects to WebSocket endpoints. Dynamically listens to `#alerts-database`, `#alerts-k8s`, `#alerts-payment`, `#alerts-auth`.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800 font-mono text-[10px] text-indigo-400">
              `slack_bolt.async_app`
            </div>
          </div>

          {/* Node 2 */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="font-mono text-[10px] uppercase font-bold">2. Channel Agents</span>
                <Bot className="w-4 h-4 text-indigo-400" />
              </div>
              <h4 className="font-bold text-white text-xs">Domain Worker Nodes</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Filters noise/spam. Extracts entities (`Service`, `Metric`, `Error Code`, `Environment`) using Pydantic schemas.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800 font-mono text-[10px] text-emerald-400">
              `ChannelAgent.process_alert()`
            </div>
          </div>

          {/* Node 3 */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="font-mono text-[10px] uppercase font-bold">3. Context Engine</span>
                <BookOpen className="w-4 h-4 text-amber-400" />
              </div>
              <h4 className="font-bold text-white text-xs">Confluence CQL RAG</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Executes CQL queries across `OPS`, `INC`, `RUNBOOKS` spaces. Implements 15-minute TTL LRU cache with 429 backoff retry.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800 font-mono text-[10px] text-amber-400">
              `ConfluenceKnowledgeBase`
            </div>
          </div>

          {/* Node 4 */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="font-mono text-[10px] uppercase font-bold">4. Queue & Correlator</span>
                <Server className="w-4 h-4 text-indigo-400" />
              </div>
              <h4 className="font-bold text-white text-xs">Master Orchestrator</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Consumes from `asyncio.Queue`. Deduplicates cascading alerts within 180s window into 1 root incident.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800 font-mono text-[10px] text-indigo-400">
              `asyncio.Queue` + `MasterAgent`
            </div>
          </div>

          {/* Node 5 */}
          <div className="bg-slate-950 p-4 rounded-xl border border-indigo-500/40 bg-indigo-950/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="font-mono text-[10px] uppercase font-bold text-indigo-400">5. Escalation</span>
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
              </div>
              <h4 className="font-bold text-white text-xs">Shift Engineer Briefing</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Generates Slack Block Kit JSON with root cause analysis, remediation commands, and runbook links to `#shift-engineer-oncall`.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800 font-mono text-[10px] text-rose-400">
              #shift-engineer-oncall
            </div>
          </div>

        </div>
      </div>

      {/* Deep Dive Specification Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Module 1 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs">
            <Radio className="w-4 h-4" />
            <span>1. Channel Listener & Socket Mode</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Uses `slack-bolt` AsyncApp and `AsyncSocketModeHandler` to eliminate inbound HTTP webhook requirements. Listens across multiple channels simultaneously (`#alerts-database`, `#alerts-k8s`, `#alerts-payment`, `#alerts-auth`) with thread-safe async loops.
          </p>
        </div>

        {/* Module 2 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs">
            <Bot className="w-4 h-4" />
            <span>2. Domain Worker Agents & Entity Extraction</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Instantiates worker nodes per channel. Uses regex heuristics and Gemini AI to filter out noise/spam (e.g. routine backup logs) and extract structured entities (`Service`, `Metric`, `Error Code`, `Environment`) validated with Pydantic.
          </p>
        </div>

        {/* Module 3 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
            <BookOpen className="w-4 h-4" />
            <span>3. Confluence & Rovo Context Engine (CQL)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Queries Atlassian Confluence REST API v2 using Confluence Query Language (CQL). Uses `cachetools.TTLCache` (15-min TTL, 500 max entries) to store runbook mappings and prevent Atlassian API rate throttling on HTTP 429 errors.
          </p>
        </div>

        {/* Module 4 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center space-x-2 text-rose-400 font-bold text-xs">
            <ShieldCheck className="w-4 h-4" />
            <span>4. Master Orchestrator & Deduplication</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Consumes evaluated alerts from `asyncio.Queue`. Groups cascading alerts occurring within a 180-second window into a single root cause incident. Renders Slack Block Kit UI with step-by-step remediation commands.
          </p>
        </div>

      </div>

    </div>
  );
};
