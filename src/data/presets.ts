import { Scenario, Resource, Service, CoefficientMatrix } from '../types/scenario';

function createDefaultResources(): Resource[] {
  return [
    { id: 'res-doc', name: 'Doctor Hours', totalAvailable: 1000 },
    { id: 'res-nur', name: 'Nursing Hours', totalAvailable: 3000 },
    { id: 'res-bed', name: 'Beds', totalAvailable: 200 },
    { id: 'res-sup', name: 'Medical Supplies', totalAvailable: 5000 },
    { id: 'res-or', name: 'Operating Room Hours', totalAvailable: 160 },
    { id: 'res-icu', name: 'ICU Capacity', totalAvailable: 30 },
    { id: 'res-diag', name: 'Diagnostic Capacity', totalAvailable: 400 },
  ];
}

function createDefaultServices(): Service[] {
  return [
    { id: 'svc-gen', name: 'General Medicine', demand: 100, benefit: 10, minAllocation: 20, maxAllocation: 150, variableType: 'integer' },
    { id: 'svc-sur', name: 'Surgery', demand: 40, benefit: 50, minAllocation: 5, maxAllocation: 60, variableType: 'integer' },
    { id: 'svc-emr', name: 'Emergency Care', demand: 80, benefit: 80, minAllocation: 30, maxAllocation: 100, variableType: 'integer' },
    { id: 'svc-icu', name: 'ICU', demand: 25, benefit: 100, minAllocation: 10, maxAllocation: 30, variableType: 'integer' },
    { id: 'svc-ped', name: 'Pediatrics', demand: 40, benefit: 15, minAllocation: 10, maxAllocation: 50, variableType: 'integer' },
    { id: 'svc-car', name: 'Cardiology', demand: 30, benefit: 40, minAllocation: 5, maxAllocation: 40, variableType: 'integer' },
    { id: 'svc-ort', name: 'Orthopedics', demand: 35, benefit: 30, minAllocation: 5, maxAllocation: 45, variableType: 'integer' },
    { id: 'svc-dia', name: 'Diagnostics', demand: 150, benefit: 5, minAllocation: 50, maxAllocation: 200, variableType: 'continuous' },
  ];
}

function createDefaultCoefficients(): CoefficientMatrix {
  // Base requirement logic
  return {
    'svc-gen': { 'res-doc': 2, 'res-nur': 5, 'res-bed': 1, 'res-sup': 2, 'res-or': 0, 'res-icu': 0, 'res-diag': 1 },
    'svc-sur': { 'res-doc': 5, 'res-nur': 8, 'res-bed': 1, 'res-sup': 10, 'res-or': 2, 'res-icu': 0.2, 'res-diag': 2 },
    'svc-emr': { 'res-doc': 3, 'res-nur': 6, 'res-bed': 1, 'res-sup': 5, 'res-or': 0.5, 'res-icu': 0.1, 'res-diag': 3 },
    'svc-icu': { 'res-doc': 8, 'res-nur': 12, 'res-bed': 0, 'res-sup': 15, 'res-or': 0, 'res-icu': 1, 'res-diag': 4 },
    'svc-ped': { 'res-doc': 2, 'res-nur': 4, 'res-bed': 1, 'res-sup': 2, 'res-or': 0, 'res-icu': 0, 'res-diag': 1 },
    'svc-car': { 'res-doc': 4, 'res-nur': 6, 'res-bed': 1, 'res-sup': 4, 'res-or': 1, 'res-icu': 0.3, 'res-diag': 3 },
    'svc-ort': { 'res-doc': 3, 'res-nur': 4, 'res-bed': 1, 'res-sup': 6, 'res-or': 1.5, 'res-icu': 0, 'res-diag': 2 },
    'svc-dia': { 'res-doc': 0.5, 'res-nur': 1, 'res-bed': 0, 'res-sup': 1, 'res-or': 0, 'res-icu': 0, 'res-diag': 1 },
  };
}

export const presets: Scenario[] = [
  {
    id: 'preset-general',
    name: 'General Hospital',
    resources: createDefaultResources(),
    services: createDefaultServices(),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-small',
    name: 'Small Community Hospital',
    resources: createDefaultResources().map(r => ({ ...r, totalAvailable: r.totalAvailable * 0.3 })),
    services: createDefaultServices().map(s => ({ ...s, demand: Math.floor(s.demand * 0.4), minAllocation: Math.floor(s.minAllocation * 0.4), maxAllocation: Math.floor(s.maxAllocation * 0.4) })),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-large',
    name: 'Large Multi-Specialty Hospital',
    resources: createDefaultResources().map(r => ({ ...r, totalAvailable: r.totalAvailable * 2.5 })),
    services: createDefaultServices().map(s => ({ ...s, demand: Math.floor(s.demand * 2), minAllocation: Math.floor(s.minAllocation * 2), maxAllocation: Math.floor(s.maxAllocation * 2) })),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-surge',
    name: 'Emergency Surge',
    resources: createDefaultResources(),
    services: createDefaultServices().map(s => 
      s.id === 'svc-emr' ? { ...s, demand: s.demand * 3, benefit: 100 } : 
      s.id === 'svc-icu' ? { ...s, demand: s.demand * 2, benefit: 120 } : s
    ),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-shortage',
    name: 'Staff Shortage',
    resources: createDefaultResources().map(r => 
      (r.id === 'res-doc' || r.id === 'res-nur') ? { ...r, totalAvailable: r.totalAvailable * 0.6 } : r
    ),
    services: createDefaultServices(),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-high-demand',
    name: 'High Demand',
    resources: createDefaultResources(),
    services: createDefaultServices().map(s => ({ ...s, demand: Math.floor(s.demand * 1.8) })),
    coefficients: createDefaultCoefficients(),
  },
  {
    id: 'preset-icu-crisis',
    name: 'ICU Crisis',
    resources: createDefaultResources().map(r => 
      r.id === 'res-icu' ? { ...r, totalAvailable: 15 } : r // severe ICU shortage
    ),
    services: createDefaultServices().map(s => 
      s.id === 'svc-icu' ? { ...s, demand: s.demand * 2, benefit: 200 } : s
    ),
    coefficients: createDefaultCoefficients(),
  },
];
