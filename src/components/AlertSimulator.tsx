import React, { useState } from 'react';
import { Send, Play, Zap, CheckCircle2, ShieldAlert, Cpu, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import { AlertPreset, AlertEvaluation, ConsolidatedIncident } from '../types';

interface AlertSimulatorProps {
  onEvaluateAlert: (channel: string, domain: string, rawText: string) => Promise<AlertEvaluation>;
  onRunCascadingScenario: (preset: AlertPreset) => Promise<void>;
  isLoading: boolean;
  evaluations: AlertEvaluation[];
  activeIncident: ConsolidatedIncident | null;
}

const PRESET_SCENARIOS: AlertPreset[] = [
  {
    id: 'cascade-db-pay',
    name: '🔴 Cascading Outage: PostgreSQL Pool -> Payment 503 Timeout',
    channel: '#alerts-database',
    domain: 'database',
    description: 'Triggers DB connection pool exhaustion which cascades into payment gateway HTTP 500 timeouts across channels. Tests Master Agent deduplication.',
    rawText: 'ALERT [CRITICAL] postgres-db: Max client connections exceeded (100/100). FATAL: remaining connection slots reserved for non-replication superuser connections. PGERROR-53300.',
    isCascadingScenario: true,
    cascadingAlerts: [
      {
        channel: '#alerts-payment',
        domain: 'payment',
        text: 'ALERT [HIGH] payment-gateway: HTTP 503 Service Unavailable spikes to 88% on /v1/charges. Gateway timeout waiting for database session pool lock.'
      },
      {
        channel: '#alerts-auth',
        domain: 'auth',
        text: 'ALERT [WARNING] auth-service: JWT verification latency degraded (p99 > 3200ms). Redis connection pool waiting for db session handle.'
      }
    ]
  },
  {
    id: 'k8s-oom',
    name: '🟠 Kubernetes Pod OOMKilled & CrashLoopBackOff',
    channel: '#alerts-k8s',
    domain: 'kubernetes',
    description: 'OOMKilled event on core API pods due to memory leak during batch execution.',
    rawText: 'ALERT [HIGH] k8s-cluster: Pod payment-service-7f9b8c-x9z2 terminated with exit code 137 (OOMKilled). Memory limit 1Gi breached. Container restarting (CrashLoopBackOff).'
  },
  {
    id: 'noise-spam',
    name: '🟢 Informational Noise Filter Test (Non-Actionable Log)',
    channel: '#alerts-database',
    domain: 'database',
    description: 'Verifies Channel Agent noise filter flags routine informational logs as non-actionable.',
    rawText: 'INFO: Routine database backup completed successfully in 42s. Storage snapshot uploaded to s3://company-db-backups/daily-20260801.tar.gz. 0 errors.'
  },
  {
    id: 'auth-redis',
    name: '🟡 Auth Service Redis Session Latency',
    channel: '#alerts-auth',
    domain: 'auth',
    description: 'Redis cluster memory fragmentation causing session token verification drops.',
    rawText: 'ALERT [WARNING] auth-service: Redis session store memory fragmentation ratio = 1.84. Latency spikes on token validation endpoint.'
  }
];

export const AlertSimulator: React.FC<AlertSimulatorProps> = ({
  onEvaluateAlert,
  onRunCascadingScenario,
  isLoading,
  evaluations,
  activeIncident
}) => {
  const [selectedChannel, setSelectedChannel] = useState('#alerts-database');
  const [selectedDomain, setSelectedDomain] = useState('database');
  const [rawText, setRawText] = useState('ALERT [CRITICAL] postgres-db: Max client connections exceeded (100/100). FATAL: remaining connection slots reserved. PGERROR-53300.');

  const handleChannelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const ch = e.target.value;
    setSelectedChannel(ch);
    if (ch === '#alerts-database') setSelectedDomain('database');
    else if (ch === '#alerts-k8s') setSelectedDomain('kubernetes');
    else if (ch === '#alerts-payment') setSelectedDomain('payment');
    else if (ch === '#alerts-auth') setSelectedDomain('auth');
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    onEvaluateAlert(selectedChannel, selectedDomain, rawText);
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Multi-Agent Operational Sandbox</span>
            </div>
            <h2 className="text-xl font-bold text-white">Automated Slack Alert Dispatcher</h2>
            <p className="text-slate-400 text-sm mt-1 max-w-2xl">
              Simulate incoming Slack bot alerts across domain channels. Watch Channel Agents extract entities and query Confluence runbooks, while the Master Orchestrator deduplicates cascading outages in real time.
            </p>
          </div>
          <div className="flex items-center space-x-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <Cpu className="w-8 h-8 text-indigo-400" />
            <div>
              <div className="text-xs font-semibold text-slate-300">Agent Reasoning Engine</div>
              <div className="text-xs text-emerald-400 font-mono flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                Gemini 3.6 Flash Active
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preset Scenarios Grid */}
      <div>
        <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center space-x-2">
          <Play className="w-4 h-4 text-indigo-400" />
          <span>Pre-Configured Test Scenarios</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PRESET_SCENARIOS.map((preset) => (
            <div
              key={preset.id}
              className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition-all hover:shadow-lg hover:shadow-indigo-500/5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
                    {preset.channel}
                  </span>
                  {preset.isCascadingScenario && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      Multi-Channel Cascade
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-slate-100">{preset.name}</h4>
                <p className="text-xs text-slate-400 mt-1">{preset.description}</p>
                <div className="mt-3 p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 text-[11px] font-mono text-slate-300 line-clamp-2">
                  {preset.rawText}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">Domain: {preset.domain}</span>
                <button
                  disabled={isLoading}
                  onClick={() => {
                    if (preset.isCascadingScenario) {
                      onRunCascadingScenario(preset);
                    } else {
                      onEvaluateAlert(preset.channel, preset.domain, preset.rawText);
                    }
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{preset.isCascadingScenario ? 'Trigger Cascade' : 'Send Alert'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Alert Dispatcher Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
        <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center space-x-2">
          <Send className="w-4 h-4 text-emerald-400" />
          <span>Dispatch Custom Slack Alert Message</span>
        </h3>

        <form onSubmit={handleSubmitCustom} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Target Slack Channel</label>
              <select
                value={selectedChannel}
                onChange={handleChannelChange}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="#alerts-database">#alerts-database (Database Domain)</option>
                <option value="#alerts-k8s">#alerts-k8s (Kubernetes Domain)</option>
                <option value="#alerts-payment">#alerts-payment (Payment Gateway Domain)</option>
                <option value="#alerts-auth">#alerts-auth (Auth & Security Domain)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Operational Domain Context</label>
              <input
                type="text"
                readOnly
                value={selectedDomain.toUpperCase()}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-indigo-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Raw Slack Alert Payload Message</label>
            <textarea
              rows={3}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="e.g. ALERT [CRITICAL] postgres-db: Max client connections exceeded (100/100)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading || !rawText.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-lg shadow-emerald-600/20 flex items-center space-x-2 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{isLoading ? 'Agents Processing...' : 'Dispatch Alert to Channel Agent'}</span>
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};
