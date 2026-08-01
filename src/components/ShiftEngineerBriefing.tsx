import React, { useState } from 'react';
import { 
  ShieldAlert, 
  CheckCircle2, 
  Terminal, 
  BookOpen, 
  MessageSquare, 
  Copy, 
  Check, 
  Code, 
  Layers, 
  AlertTriangle,
  Play
} from 'lucide-react';
import { ConsolidatedIncident } from '../types';

interface ShiftEngineerBriefingProps {
  incident: ConsolidatedIncident | null;
  onActionClick: (action: string, incidentId: string) => void;
}

export const ShiftEngineerBriefing: React.FC<ShiftEngineerBriefingProps> = ({
  incident,
  onActionClick
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [actionStatus, setActionStatus] = useState<string | null>(null);

  if (!incident) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center shadow-xl">
        <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-200">No Shift Engineer Briefing Active</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          The Master Orchestrator Agent will post consolidated briefings to <span className="font-mono text-indigo-400">#shift-engineer-oncall</span> once actionable channel alerts are received and correlated.
        </p>
      </div>
    );
  }

  const copyCommand = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleAction = (actionName: string) => {
    onActionClick(actionName, incident.incident_id);
    setActionStatus(`Action triggered: [${actionName}] for incident ${incident.incident_id}`);
    setTimeout(() => setActionStatus(null), 4000);
  };

  // Generate exact Slack Block Kit JSON representation
  const slackBlocksJson = JSON.stringify([
    {
      "type": "header",
      "text": {
        "type": "plain_text",
        "text": `${incident.max_severity === 'P1' ? '🔴' : '🟠'} [${incident.max_severity}] SHIFT ENGINEER INCIDENT BRIEFING`,
        "emoji": true
      }
    },
    {
      "type": "section",
      "fields": [
        {"type": "mrkdwn", "text": `*Incident ID:*\n\`${incident.incident_id}\``},
        {"type": "mrkdwn", "text": `*Root Domain:*\n\`${incident.root_cause_domain.upper()}\``},
        {"type": "mrkdwn", "text": `*Primary Service:*\n*${incident.root_service}*`},
        {"type": "mrkdwn", "text": `*Correlated Channels:*\n${incident.affected_channels.join(', ')}`}
      ]
    },
    { "type": "divider" },
    {
      "type": "section",
      "text": {
        "type": "mrkdwn",
        "text": `*🔍 Synthesized Intelligence & Root Cause:* \n${incident.synthesized_summary}`
      }
    },
    {
      "type": "section",
      "text": {
        "type": "mrkdwn",
        "text": "*🛠️ Recommended Step-by-Step Remediation Commands:*\n" + incident.combined_remediation_steps.map(s => `• \`${s}\``).join("\n")
      }
    },
    {
      "type": "actions",
      "elements": [
        {"type": "button", "text": {"type": "plain_text", "text": "✅ Acknowledge Incident"}, "style": "primary", "value": incident.incident_id},
        {"type": "button", "text": {"type": "plain_text", "text": "🚀 Execute Auto-Remediation"}, "style": "danger", "value": incident.incident_id}
      ]
    }
  ], null, 2);

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 font-mono text-xs font-bold">
              {incident.max_severity} ESCALATED BRIEFING
            </span>
            <span className="text-xs font-mono text-slate-400">Target Channel: #shift-engineer-oncall</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-1">{incident.title}</h2>
        </div>

        <button
          onClick={() => setShowRawJson(!showRawJson)}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition border border-slate-700 flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Code className="w-3.5 h-3.5" />
          <span>{showRawJson ? 'View Rendered Slack UI' : 'Inspect Slack Block Kit JSON'}</span>
        </button>
      </div>

      {actionStatus && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{actionStatus}</span>
        </div>
      )}

      {showRawJson ? (
        /* Raw Block Kit JSON View */
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs text-slate-300 relative">
          <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800">
            <span className="text-slate-400 font-bold">Slack Block Kit Payload (JSON)</span>
            <button
              onClick={() => navigator.clipboard.writeText(slackBlocksJson)}
              className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center gap-1"
            >
              <Copy className="w-3 h-3" /> Copy JSON
            </button>
          </div>
          <pre className="overflow-x-auto p-2 text-indigo-300">{slackBlocksJson}</pre>
        </div>
      ) : (
        /* Rendered Slack UI Container */
        <div className="bg-[#1A1D21] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl font-sans text-slate-200 max-w-4xl mx-auto">
          
          {/* Mock Slack Channel Header */}
          <div className="bg-[#111315] px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
              <span className="text-slate-500">#</span>
              <span>shift-engineer-oncall</span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">App Bot: Shift-Escalator</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">{incident.timestamp}</span>
          </div>

          <div className="p-6 space-y-5">
            
            {/* Title Header */}
            <div className="flex items-center space-x-2">
              <span className="text-xl">
                {incident.max_severity === 'P1' ? '🔴' : '🟠'}
              </span>
              <h3 className="text-lg font-bold text-white tracking-tight">
                [{incident.max_severity}] SHIFT ENGINEER INCIDENT BRIEFING
              </h3>
            </div>

            {/* Key Properties Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Incident ID</span>
                <span className="font-mono font-bold text-indigo-300">{incident.incident_id}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Root Cause Domain</span>
                <span className="font-mono font-bold text-amber-300 uppercase">{incident.root_cause_domain}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Primary Service</span>
                <span className="font-bold text-slate-100">{incident.root_service}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Correlated Channels</span>
                <span className="text-slate-300 font-mono text-[11px]">{incident.affected_channels.join(', ')}</span>
              </div>
            </div>

            <div className="border-t border-slate-800 my-2"></div>

            {/* Synthesized Intelligence Summary */}
            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center space-x-2">
                <span>🔍 Synthesized Intelligence & Root Cause Analysis</span>
              </h4>
              <p className="text-xs leading-relaxed text-slate-300 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                {incident.synthesized_summary}
              </p>
            </div>

            {/* Step-by-Step Remediation Commands */}
            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center space-x-2">
                <span>🛠️ Recommended Step-by-Step Remediation Commands</span>
              </h4>

              <div className="space-y-2">
                {incident.combined_remediation_steps.map((step, idx) => (
                  <div key={idx} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-mono text-indigo-300 text-[11px] pr-2">{step}</span>
                    <button
                      onClick={() => copyCommand(step, idx)}
                      className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition flex-shrink-0 cursor-pointer"
                      title="Copy command"
                    >
                      {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Confluence Runbook References */}
            {incident.confluence_links && incident.confluence_links.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center space-x-2">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Verified Confluence Knowledge Base Runbooks</span>
                </h4>
                <div className="space-y-1 text-xs">
                  {incident.confluence_links.map((link, i) => (
                    <a
                      key={i}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-indigo-400 hover:underline font-mono text-[11px] bg-slate-900/50 p-2 rounded border border-slate-800/60"
                    >
                      • {link}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-slate-800 my-2"></div>

            {/* Interactive Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => handleAction('ack_incident')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Acknowledge Incident</span>
              </button>

              <button
                onClick={() => handleAction('exec_remediation')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-lg transition shadow-md shadow-rose-600/20 flex items-center space-x-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Execute Auto-Remediation</span>
              </button>

              <button
                onClick={() => handleAction('create_war_room')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition border border-slate-700 flex items-center space-x-1.5 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>Create Slack War Room</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
