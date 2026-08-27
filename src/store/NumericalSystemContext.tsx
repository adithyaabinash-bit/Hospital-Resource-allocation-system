import React, { createContext, useContext, useState, useMemo, useCallback, useEffect, ReactNode } from 'react';
import { LinearSystem, MatrixProperties, DerivedConstraintSource } from '../types/numerical';
import { analyzeMatrix } from '../engine/numerical/matrixAnalysis';
import { extractAvailableConstraints, buildLinearSystemFromConstraints } from '../engine/numerical/derivation';
import { MATRIX_PRESETS, parseCSVMatrix, parseJSONMatrix } from '../engine/numerical/presets';
import { useScenario } from './ScenarioContext';
import { useOptimization } from './OptimizationContext';

interface NumericalSystemContextType {
  system: LinearSystem;
  properties: MatrixProperties;
  availableConstraints: DerivedConstraintSource[];
  selectedConstraintIds: string[];
  setSelectedConstraintIds: (ids: string[]) => void;
  toggleConstraintSelection: (id: string) => void;
  reduceToActiveVariables: boolean;
  setReduceToActiveVariables: (reduce: boolean) => void;
  applyDerivedConstraints: () => void;
  loadPreset: (presetId: string) => void;
  updateSystem: (A: number[][], b: number[], name?: string, xVariables?: string[], rowNames?: string[]) => void;
  importCSV: (csvText: string, name?: string) => { success: boolean; error?: string };
  importJSON: (jsonText: string, name?: string) => { success: boolean; error?: string };
  resetToDefault: () => void;
}

const NumericalSystemContext = createContext<NumericalSystemContextType | undefined>(undefined);

export function NumericalSystemProvider({ children }: { children: ReactNode }) {
  const { scenario } = useScenario();
  const { result } = useOptimization();

  // Initialize with the hospital equilibrium preset
  const defaultPreset = MATRIX_PRESETS[0];
  const [system, setSystem] = useState<LinearSystem>({
    id: defaultPreset.id,
    name: defaultPreset.name,
    description: defaultPreset.description,
    source: 'preset',
    A: defaultPreset.A,
    b: defaultPreset.b,
    xVariables: defaultPreset.xVariables || ['x₁', 'x₂', 'x₃', 'x₄'],
    rowNames: defaultPreset.rowNames || ['Row 1', 'Row 2', 'Row 3', 'Row 4'],
    createdAt: new Date().toISOString()
  });

  const [availableConstraints, setAvailableConstraints] = useState<DerivedConstraintSource[]>([]);
  const [selectedConstraintIds, setSelectedConstraintIds] = useState<string[]>([]);
  const [reduceToActiveVariables, setReduceToActiveVariables] = useState<boolean>(false);

  // Sync available constraints when scenario or optimization result updates
  useEffect(() => {
    const extracted = extractAvailableConstraints(scenario, result);
    setAvailableConstraints(extracted);

    // If optimization converged and user has no custom selection yet, auto-select binding constraints
    const bindingIds = extracted.filter(c => c.isBinding).map(c => c.id);
    if (bindingIds.length > 0) {
      setSelectedConstraintIds(bindingIds);
    } else {
      // Fallback: select first 3-4 resource constraints
      setSelectedConstraintIds(extracted.slice(0, Math.min(4, scenario.resources.length)).map(c => c.id));
    }
  }, [scenario, result]);

  // Compute matrix properties whenever A changes
  const properties = useMemo(() => {
    return analyzeMatrix(system.A);
  }, [system.A]);

  const toggleConstraintSelection = useCallback((id: string) => {
    setSelectedConstraintIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  }, []);

  const applyDerivedConstraints = useCallback(() => {
    const derived = buildLinearSystemFromConstraints(
      scenario,
      availableConstraints,
      selectedConstraintIds,
      reduceToActiveVariables
    );
    setSystem(derived);
  }, [scenario, availableConstraints, selectedConstraintIds, reduceToActiveVariables]);

  const loadPreset = useCallback((presetId: string) => {
    const preset = MATRIX_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setSystem({
      id: preset.id,
      name: preset.name,
      description: preset.description,
      source: 'preset',
      A: preset.A.map(row => [...row]),
      b: [...preset.b],
      xVariables: preset.xVariables || preset.A[0].map((_, j) => `x_${j + 1}`),
      rowNames: preset.rowNames || preset.A.map((_, i) => `Row ${i + 1}`),
      createdAt: new Date().toISOString()
    });
  }, []);

  const updateSystem = useCallback((
    A: number[][], 
    b: number[], 
    name: string = 'Custom Linear System',
    xVariables?: string[],
    rowNames?: string[]
  ) => {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;

    setSystem({
      id: `custom-${Date.now()}`,
      name,
      description: `User-defined system with ${m} equations and ${n} variables.`,
      source: 'manual',
      A,
      b,
      xVariables: xVariables || Array.from({ length: n }, (_, j) => `x_${j + 1}`),
      rowNames: rowNames || Array.from({ length: m }, (_, i) => `Eq ${i + 1}`),
      createdAt: new Date().toISOString()
    });
  }, []);

  const importCSV = useCallback((csvText: string, name: string = 'Imported CSV System') => {
    const parsed = parseCSVMatrix(csvText);
    if (parsed.error || parsed.A.length === 0) {
      return { success: false, error: parsed.error || 'Failed to parse CSV matrix' };
    }

    updateSystem(parsed.A, parsed.b, name);
    return { success: true };
  }, [updateSystem]);

  const importJSON = useCallback((jsonText: string, name: string = 'Imported JSON System') => {
    const parsed = parseJSONMatrix(jsonText);
    if (parsed.error || parsed.A.length === 0) {
      return { success: false, error: parsed.error || 'Failed to parse JSON matrix' };
    }

    updateSystem(parsed.A, parsed.b, name);
    return { success: true };
  }, [updateSystem]);

  const resetToDefault = useCallback(() => {
    loadPreset('hospital-equilibrium-4x4');
  }, [loadPreset]);

  return (
    <NumericalSystemContext.Provider value={{
      system,
      properties,
      availableConstraints,
      selectedConstraintIds,
      setSelectedConstraintIds,
      toggleConstraintSelection,
      reduceToActiveVariables,
      setReduceToActiveVariables,
      applyDerivedConstraints,
      loadPreset,
      updateSystem,
      importCSV,
      importJSON,
      resetToDefault
    }}>
      {children}
    </NumericalSystemContext.Provider>
  );
}

export function useNumericalSystem() {
  const context = useContext(NumericalSystemContext);
  if (!context) throw new Error('useNumericalSystem must be used within NumericalSystemProvider');
  return context;
}
