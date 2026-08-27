import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { ObjectiveType, OptimizationResult } from '../types/optimization';
import { useScenario } from './ScenarioContext';
import { runOptimization } from '../engine/optimization/solver';

interface OptimizationContextType {
  objectiveType: ObjectiveType;
  setObjectiveType: (obj: ObjectiveType) => void;
  result: OptimizationResult | null;
  isSolving: boolean;
  solve: () => void;
  clearResult: () => void;
}

const OptimizationContext = createContext<OptimizationContextType | undefined>(undefined);

export function OptimizationProvider({ children }: { children: ReactNode }) {
  const { scenario } = useScenario();
  const [objectiveType, setObjectiveType] = useState<ObjectiveType>('MAX_BENEFIT');
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [isSolving, setIsSolving] = useState<boolean>(false);

  const solve = useCallback(() => {
    setIsSolving(true);
    // Slight tick to allow UI to render solving indicator
    setTimeout(() => {
      try {
        const res = runOptimization(scenario, objectiveType);
        setResult(res);
      } catch (err: any) {
        setResult({
          status: 'error',
          statusMessage: `Computation failure: ${err?.message || 'Unknown error'}`,
          objectiveType,
          objectiveName: objectiveType,
          optimalObjectiveValue: 0,
          allocations: {},
          serviceResults: [],
          resourceResults: [],
          bindingConstraints: [],
          stats: {
            solverType: 'LP (Simplex)',
            iterations: 0,
            nodesExplored: 0,
            executionTimeMs: 0,
            totalVariables: 0,
            integerVariables: 0,
            totalConstraints: 0
          },
          timestamp: new Date().toISOString(),
          rawSolutionVector: []
        });
      } finally {
        setIsSolving(false);
      }
    }, 50);
  }, [scenario, objectiveType]);

  const clearResult = () => {
    setResult(null);
  };

  return (
    <OptimizationContext.Provider value={{
      objectiveType,
      setObjectiveType,
      result,
      isSolving,
      solve,
      clearResult
    }}>
      {children}
    </OptimizationContext.Provider>
  );
}

export function useOptimization() {
  const context = useContext(OptimizationContext);
  if (!context) throw new Error('useOptimization must be used within OptimizationProvider');
  return context;
}
