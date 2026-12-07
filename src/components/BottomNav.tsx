import React from 'react';
import { BarChart3, Landmark, Zap, Compass, Layers, Target } from 'lucide-react';

export type MainNavTab = 'markets' | 'smart_money' | 'options' | 'ai_pulse' | 'backtest' | 'supply_chain';

interface BottomNavProps {
  activeTab: MainNavTab;
  onTabChange: (tab: MainNavTab) => void;
  whaleAlertCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  whaleAlertCount = 0,
}) => {
  const tabs = [
    { id: 'markets', label: 'Markets', icon: BarChart3 },
    { id: 'smart_money', label: 'Big Money', icon: Landmark },
    { id: 'options', label: 'Options', icon: Zap, badge: whaleAlertCount > 0 ? 'Live' : undefined },
    { id: 'backtest', label: 'Backtest', icon: Target, badge: 'Quant' },
    { id: 'ai_pulse', label: 'Pulse', icon: Compass },
    { id: 'supply_chain', label: 'Chain', icon: Layers },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#090d16]/95 backdrop-blur-lg border-t border-slate-800/80 px-2 py-1.5 pb-safe">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id as MainNavTab)}
              className={`relative flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-150 active:scale-95 ${
                isActive
                  ? 'text-emerald-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                {tab.badge && (
                  <span className="absolute -top-1 -right-2 px-1 py-0.2 rounded-full bg-rose-500 text-[9px] font-bold text-white leading-none">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1 font-medium tracking-tight">
                {tab.label}
              </span>

              {/* Active indicator dot */}
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-emerald-400 mt-0.5 shadow-sm shadow-emerald-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
