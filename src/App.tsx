import React, { useState } from 'react';
import { Header } from './components/Header';
import { AlertSimulator } from './components/AlertSimulator';
import { AgentMonitor } from './components/AgentMonitor';
import { ShiftEngineerBriefing } from './components/ShiftEngineerBriefing';
import { ConfluenceKnowledgeBase } from './components/ConfluenceKnowledgeBase';
import { CodeInspector } from './components/CodeInspector';
import { SystemArchitecture } from './components/SystemArchitecture';
import { AlertEvaluation, ConsolidatedIncident, AlertPreset } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('simulator');
  const [evaluations, setEvaluations] = useState<AlertEvaluation[]>([]);
  const [activeIncident, setActiveIncident] = useState<ConsolidatedIncident | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [cacheHits, setCacheHits] = useState<number>(14);
  const [cacheMisses, setCacheMisses] = useState<number>(3);

  const cacheHitRatio = (cacheHits / (cacheHits + cacheMisses || 1)) * 100;

  // Evaluate single alert via Server API
  const handleEvaluateAlert = async (channel: string, domain: string, rawText: string): Promise<AlertEvaluation> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/evaluate-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel_name: channel,
          domain: domain,
          raw_text: rawText,
          event_time: new Date().toISOString()
        })
      });

      const data: AlertEvaluation = await res.json();
      setEvaluations(prev => [data, ...prev]);
      setCacheHits(prev => prev + 1);

      // Trigger Master Orchestrator correlation if actionable
      if (data.is_actionable) {
        await triggerCorrelation([data, ...evaluations.filter(e => e.is_actionable)]);
      }

      return data;
    } catch (err) {
      console.error('Error evaluating alert:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger Master Orchestrator Incident Correlation
  const triggerCorrelation = async (evalList: AlertEvaluation[]) => {
    try {
      const res = await fetch('/api/correlate-incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluations: evalList })
      });
      const data = await res.json();
      if (data.incident) {
        setActiveIncident(data.incident);
      }
    } catch (err) {
      console.error('Error correlating incidents:', err);
    }
  };

  // Run Multi-Channel Cascading Scenario
  const handleRunCascadingScenario = async (preset: AlertPreset) => {
    setIsLoading(true);
    try {
      // 1. Evaluate primary DB alert
      const res1 = await fetch('/api/evaluate-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel_name: preset.channel,
          domain: preset.domain,
          raw_text: preset.rawText,
          event_time: new Date().toISOString()
        })
      });
      const eval1: AlertEvaluation = await res1.json();

      const newEvalList: AlertEvaluation[] = [eval1];

      // 2. Evaluate cascading downstream alerts
      if (preset.cascadingAlerts) {
        for (const cascade of preset.cascadingAlerts) {
          const res = await fetch('/api/evaluate-alert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              channel_name: cascade.channel,
              domain: cascade.domain,
              raw_text: cascade.text,
              event_time: new Date().toISOString()
            })
          });
          const evalCascade: AlertEvaluation = await res.json();
          newEvalList.unshift(evalCascade);
        }
      }

      setEvaluations(prev => [...newEvalList, ...prev]);
      setCacheHits(prev => prev + newEvalList.length);

      // Correlate all cascading alerts into 1 master briefing
      await triggerCorrelation(newEvalList);

      // Switch tab to Shift Engineer Briefing to show consolidated result
      setActiveTab('briefing');
    } catch (err) {
      console.error('Error running cascading scenario:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActionClick = (actionName: string, incidentId: string) => {
    console.log(`Action [${actionName}] triggered on incident [${incidentId}]`);
  };

  const handleClearFeed = () => {
    setEvaluations([]);
    setActiveIncident(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* App Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        evaluatedCount={evaluations.length}
        correlatedCount={activeIncident ? 1 : 0}
        cacheHitRatio={cacheHitRatio}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'simulator' && (
          <div className="space-y-8">
            <AlertSimulator
              onEvaluateAlert={handleEvaluateAlert}
              onRunCascadingScenario={handleRunCascadingScenario}
              isLoading={isLoading}
              evaluations={evaluations}
              activeIncident={activeIncident}
            />
            <AgentMonitor
              evaluations={evaluations}
              activeIncident={activeIncident}
              onClear={handleClearFeed}
            />
          </div>
        )}

        {activeTab === 'briefing' && (
          <ShiftEngineerBriefing
            incident={activeIncident}
            onActionClick={handleActionClick}
          />
        )}

        {activeTab === 'confluence' && (
          <ConfluenceKnowledgeBase />
        )}

        {activeTab === 'code' && (
          <CodeInspector />
        )}

        {activeTab === 'architecture' && (
          <SystemArchitecture />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Slack Multi-Agent Incident Automation Architect • Production System</span>
          <span className="font-mono text-[11px] text-slate-600">
            AsyncSocketModeHandler • Confluence CQL RAG • Slack Block Kit JSON
          </span>
        </div>
      </footer>

    </div>
  );
}
