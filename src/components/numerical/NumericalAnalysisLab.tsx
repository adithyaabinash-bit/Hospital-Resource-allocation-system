import React, { useState } from 'react';
import { LinearSystem } from '../../types/numerical';
import { StabilityView } from './StabilityView';
import { ConvergenceView } from './ConvergenceView';
import { clsx } from 'clsx';

interface NumericalAnalysisLabProps {
  system: LinearSystem;
}

type TabType = 'stability' | 'convergence';

export function NumericalAnalysisLab({ system }: NumericalAnalysisLabProps) {
  const [activeTab, setActiveTab] = useState<TabType>('stability');

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-zinc-200">
        <div className="flex px-4 md:px-6 space-x-6">
          <button
            onClick={() => setActiveTab('stability')}
            className={clsx(
              "py-4 text-sm font-medium transition-colors border-b-2",
              activeTab === 'stability' 
                ? "border-zinc-900 text-zinc-900 font-medium" 
                : "border-transparent text-zinc-500 hover:text-zinc-600 hover:border-zinc-300"
            )}
          >
            Numerical Stability
          </button>
          <button
            onClick={() => setActiveTab('convergence')}
            className={clsx(
              "py-4 text-sm font-medium transition-colors border-b-2",
              activeTab === 'convergence' 
                ? "border-zinc-900 text-zinc-900 font-medium" 
                : "border-transparent text-zinc-500 hover:text-zinc-600 hover:border-zinc-300"
            )}
          >
            Convergence Analysis
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-zinc-50">
        <div className="max-w-5xl mx-auto">
          {activeTab === 'stability' && <StabilityView system={system} />}
          {activeTab === 'convergence' && <ConvergenceView system={system} />}
        </div>
      </div>
    </div>
  );
}
