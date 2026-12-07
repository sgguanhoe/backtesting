import React from 'react';
import { SupplyChainNode } from '../types/market';
import { Cpu, Layers, ArrowDown, ChevronRight, AlertCircle, ShieldCheck } from 'lucide-react';

interface SupplyChainTabProps {
  nodes: SupplyChainNode[];
  onSelectTicker: (symbol: string) => void;
}

export const SupplyChainTab: React.FC<SupplyChainTabProps> = ({
  nodes,
  onSelectTicker,
}) => {
  return (
    <div className="space-y-4 pb-20">
      {/* Intro banner */}
      <div className="bg-gradient-to-br from-indigo-950/40 via-[#0e1526] to-[#0b101d] border border-indigo-500/30 rounded-2xl p-4">
        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
          <Cpu className="w-4 h-4 text-emerald-400" />
          AI Silicon & HBM Value Chain Architecture
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed mt-1">
          How money and hardware flows from toolmakers to <strong className="text-emerald-400">SK Hynix & TSMC</strong>, into <strong className="text-indigo-400">Nvidia GPUs</strong>, and finally into the <strong className="text-amber-400">Mag 7 Cloud Hyperscalers</strong>.
        </p>
      </div>

      {/* Vertical chain */}
      <div className="space-y-3">
        {nodes.map((node, index) => {
          const isMemory = node.id === 'memory';
          const isFoundry = node.id === 'foundry';
          const isAccelerators = node.id === 'accelerators';

          return (
            <React.Fragment key={node.id}>
              <div
                className={`bg-[#0e1526] border rounded-2xl p-4 space-y-3 transition-all ${
                  isMemory
                    ? 'border-emerald-500/50 shadow-lg shadow-emerald-950/20 bg-emerald-950/10'
                    : 'border-slate-800'
                }`}
              >
                {/* Node Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                        STAGE {index + 1}
                      </span>
                      <h4 className="font-bold text-sm text-slate-100">
                        {node.category}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-snug">
                      {node.description}
                    </p>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                    node.chokepointRisk === 'Critical'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {node.chokepointRisk} Chokepoint
                  </span>
                </div>

                {/* Key Companies in this stage */}
                <div className="space-y-2 pt-1">
                  {node.tickers.map((co) => (
                    <div
                      key={co.symbol}
                      onClick={() => onSelectTicker(co.symbol)}
                      className="bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800/80 p-2.5 rounded-xl flex items-center justify-between cursor-pointer transition-all active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-100">
                          {co.symbol}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          ({co.country})
                        </span>
                        <div className="text-xs text-slate-300 truncate max-w-[190px]">
                          {co.name}
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Down connector arrow between nodes */}
              {index < nodes.length - 1 && (
                <div className="flex justify-center">
                  <div className="w-6 h-6 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
