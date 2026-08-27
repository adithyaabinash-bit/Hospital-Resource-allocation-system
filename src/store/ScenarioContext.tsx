import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { Scenario, Resource, Service, CoefficientMatrix, ValidationResult } from '../types/scenario';
import { presets } from '../data/presets';

interface ScenarioContextType {
  scenario: Scenario;
  loadPreset: (presetId: string) => void;
  updateResource: (id: string, updates: Partial<Resource>) => void;
  addResource: () => void;
  removeResource: (id: string) => void;
  updateService: (id: string, updates: Partial<Service>) => void;
  addService: () => void;
  removeService: (id: string) => void;
  reorderService: (id: string, direction: 'up' | 'down') => void;
  updateCoefficient: (serviceId: string, resourceId: string, value: number) => void;
  validation: ValidationResult;
}

const ScenarioContext = createContext<ScenarioContextType | undefined>(undefined);

function validateScenario(scenario: Scenario): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check resources
  scenario.resources.forEach(r => {
    if (r.totalAvailable < 0) errors.push(`Resource '${r.name}' has negative availability.`);
    if (isNaN(r.totalAvailable)) errors.push(`Resource '${r.name}' has an invalid numeric value.`);
  });

  // Check services
  scenario.services.forEach(s => {
    if (s.demand < 0) errors.push(`Service '${s.name}' has negative demand.`);
    if (s.minAllocation > s.maxAllocation) errors.push(`Service '${s.name}' has min > max allocation.`);
    if (s.minAllocation < 0) errors.push(`Service '${s.name}' has negative min allocation.`);
    if (isNaN(s.demand) || isNaN(s.benefit) || isNaN(s.minAllocation) || isNaN(s.maxAllocation)) {
      errors.push(`Service '${s.name}' has invalid numeric values.`);
    }
  });

  // Check coefficients
  scenario.services.forEach(s => {
    scenario.resources.forEach(r => {
      const val = scenario.coefficients[s.id]?.[r.id];
      if (val === undefined || isNaN(val)) {
        errors.push(`Missing coefficient for Service '${s.name}' and Resource '${r.name}'.`);
      } else if (val < 0) {
        errors.push(`Negative coefficient found for Service '${s.name}' and Resource '${r.name}'.`);
      }
    });
  });

  if (scenario.services.length === 0) errors.push('At least one service is required.');
  if (scenario.resources.length === 0) errors.push('At least one resource is required.');

  return { isValid: errors.length === 0, errors, warnings };
}

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenario] = useState<Scenario>(JSON.parse(JSON.stringify(presets[0])));

  const loadPreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (preset) setScenario(JSON.parse(JSON.stringify(preset)));
  };

  const updateResource = (id: string, updates: Partial<Resource>) => {
    setScenario(prev => ({
      ...prev,
      resources: prev.resources.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
  };

  const addResource = () => {
    const newId = `res-${Date.now()}`;
    setScenario(prev => {
      const newCoeffs = { ...prev.coefficients };
      prev.services.forEach(s => {
        newCoeffs[s.id] = { ...newCoeffs[s.id], [newId]: 0 };
      });
      return {
        ...prev,
        resources: [...prev.resources, { id: newId, name: 'New Resource', totalAvailable: 100 }],
        coefficients: newCoeffs
      };
    });
  };

  const removeResource = (id: string) => {
    setScenario(prev => {
      const newCoeffs = { ...prev.coefficients };
      Object.keys(newCoeffs).forEach(sId => {
        const row = { ...newCoeffs[sId] };
        delete row[id];
        newCoeffs[sId] = row;
      });
      return {
        ...prev,
        resources: prev.resources.filter(r => r.id !== id),
        coefficients: newCoeffs
      };
    });
  };

  const updateService = (id: string, updates: Partial<Service>) => {
    setScenario(prev => ({
      ...prev,
      services: prev.services.map(s => s.id === id ? { ...s, ...updates } : s)
    }));
  };

  const addService = () => {
    const newId = `svc-${Date.now()}`;
    setScenario(prev => {
      const newRow: Record<string, number> = {};
      prev.resources.forEach(r => { newRow[r.id] = 0; });
      return {
        ...prev,
        services: [...prev.services, { id: newId, name: 'New Service', demand: 10, benefit: 10, minAllocation: 0, maxAllocation: 100, variableType: 'integer' }],
        coefficients: { ...prev.coefficients, [newId]: newRow }
      };
    });
  };

  const removeService = (id: string) => {
    setScenario(prev => {
      const newCoeffs = { ...prev.coefficients };
      delete newCoeffs[id];
      return {
        ...prev,
        services: prev.services.filter(s => s.id !== id),
        coefficients: newCoeffs
      };
    });
  };

  const reorderService = (id: string, direction: 'up' | 'down') => {
    setScenario(prev => {
      const idx = prev.services.findIndex(s => s.id === id);
      if (idx < 0) return prev;
      if (direction === 'up' && idx === 0) return prev;
      if (direction === 'down' && idx === prev.services.length - 1) return prev;
      
      const newServices = [...prev.services];
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      const temp = newServices[idx];
      newServices[idx] = newServices[targetIdx];
      newServices[targetIdx] = temp;
      
      return { ...prev, services: newServices };
    });
  };

  const updateCoefficient = (serviceId: string, resourceId: string, value: number) => {
    setScenario(prev => ({
      ...prev,
      coefficients: {
        ...prev.coefficients,
        [serviceId]: {
          ...prev.coefficients[serviceId],
          [resourceId]: value
        }
      }
    }));
  };

  const validation = useMemo(() => validateScenario(scenario), [scenario]);

  return (
    <ScenarioContext.Provider value={{
      scenario, loadPreset, updateResource, addResource, removeResource,
      updateService, addService, removeService, reorderService, updateCoefficient, validation
    }}>
      {children}
    </ScenarioContext.Provider>
  );
}

export function useScenario() {
  const context = useContext(ScenarioContext);
  if (!context) throw new Error('useScenario must be used within ScenarioProvider');
  return context;
}
