import React from 'react';
import { useNumericalSystem } from '../store/NumericalSystemContext';
import { StabilityView } from '../components/numerical/StabilityView';

export default function Stability() {
  const { system } = useNumericalSystem();

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Numerical Stability</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Condition numbers, perturbation bounds, and the limits of computational accuracy.
        </p>
      </div>
      <div className="flex-1">
        <StabilityView system={system} />
      </div>
    </div>
  );
}
