import React from 'react';
import { useNumericalSystem } from '../store/NumericalSystemContext';
import { ConvergenceView } from '../components/numerical/ConvergenceView';

export default function Convergence() {
  const { system } = useNumericalSystem();

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Convergence Analysis</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Logarithmic analysis of residual decay, backward error, and forward error for iterative solvers.
        </p>
      </div>
      
      <div className="flex-1">
        <ConvergenceView system={system} />
      </div>
    </div>
  );
}
