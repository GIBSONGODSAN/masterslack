import React from 'react';
import { 
  Bot, 
  Terminal, 
  BookOpen, 
  Layers, 
  ShieldCheck, 
  Activity, 
  Radio, 
  Database, 
  FileCode2,
  Cpu
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  evaluatedCount: number;
  correlatedCount: number;
  cacheHitRatio: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  evaluatedCount,
  correlatedCount,
  cacheHitRatio
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & System Name */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400 flex items-center justify-center">
              <Bot className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold text-slate-100 tracking-tight">
                  Slack Incident Automation Architect
                </h1>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Multi-Agent Live
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Slack Alert Monitoring • Confluence Rovo CQL RAG • Master Deduplication
              </p>
            </div>
          </div>

          {/* Quick Real-Time Metrics Header */}
          <div className="hidden lg:flex items-center space-x-6 text-xs text-slate-400">
            <div className="flex items-center space-x-2 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>Channels Monitored: <strong className="text-slate-200">4 Active</strong></span>
            </div>
            <div className="flex items-center space-x-2 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>Alerts Evaluated: <strong className="text-slate-200">{evaluatedCount}</strong></span>
            </div>
            <div className="flex items-center space-x-2 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <Database className="w-3.5 h-3.5 text-amber-400" />
              <span>Confluence TTL Cache: <strong className="text-emerald-400">{cacheHitRatio.toFixed(0)}% Hit</strong></span>
            </div>
          </div>

        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 overflow-x-auto pb-2 pt-1 border-t border-slate-800/60 no-scrollbar">
          {[
            { id: 'simulator', label: 'Alert Simulator & Multi-Agent Flow', icon: Terminal },
            { id: 'briefing', label: 'Shift Engineer Briefing', icon: ShieldCheck, badge: correlatedCount > 0 ? correlatedCount : null },
            { id: 'confluence', label: 'Confluence Runbook RAG Engine', icon: BookOpen },
            { id: 'code', label: 'Python Source Code Inspector', icon: FileCode2 },
            { id: 'architecture', label: 'System Architecture', icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
