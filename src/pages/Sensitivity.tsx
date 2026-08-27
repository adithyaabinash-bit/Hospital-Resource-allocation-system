import React, { useState, useMemo } from 'react';
import { useScenario } from '../store/ScenarioContext';
import { runOptimization } from '../engine/optimization/solver';
import { deriveLinearSystem } from '../engine/numerical/derivation';
import { analyzeMatrix } from '../engine/numerical/matrixAnalysis';
import { solveGaussianElimination } from '../engine/numerical/directSolvers';

export default function Sensitivity() {
  const { scenario } = useScenario();
  
  const [targetType, setTargetType] = useState<'resource' | 'demand' | 'coefficient'>('resource');
  const [targetId, setTargetId] = useState<string>('');
  const [targetId2, setTargetId2] = useState<string>(''); // For coefficient (serviceId + resourceId)

  // Initialize target IDs if empty
  if (!targetId && scenario.resources.length > 0) {
    setTargetId(scenario.resources[0].id);
  }
  if (!targetId2 && scenario.services.length > 0) {
    setTargetId2(scenario.services[0].id);
  }

  const results = useMemo(() => {
    if (!targetId) return [];

    const variations = [-0.10, -0.05, 0, 0.05, 0.10];
    return variations.map(pct => {
      // Clone scenario
      const s = JSON.parse(JSON.stringify(scenario));
      let baseValue = 0;
      
      if (targetType === 'resource') {
        const r = s.resources.find((r: any) => r.id === targetId);
        if (r) {
          baseValue = r.totalAvailable;
          r.totalAvailable *= (1 + pct);
        }
      } else if (targetType === 'demand') {
        const svc = s.services.find((svc: any) => svc.id === targetId);
        if (svc) {
          baseValue = svc.demand;
          svc.demand *= (1 + pct);
        }
      } else if (targetType === 'coefficient') {
        if (s.coefficients[targetId2] && s.coefficients[targetId2][targetId]) {
          baseValue = s.coefficients[targetId2][targetId];
          s.coefficients[targetId2][targetId] *= (1 + pct);
        }
      }

      // Run optimization
      let optValue = 0;
      let optStatus = 'failed';
      try {
        const res = runOptimization(s, 'MAX_BENEFIT');
        optValue = res.optimalObjectiveValue;
        optStatus = res.status;
      } catch (e) { }

      // Run numerical analysis
      const system = deriveLinearSystem(s);
      const analysis = analyzeMatrix(system.A);
      const solveRes = solveGaussianElimination(system.A, system.b);

      return {
        pct,
        value: baseValue * (1 + pct),
        optStatus,
        optValue,
        cond: analysis.conditionNumberEst || Infinity,
        residual: solveRes.residualNorm || 0,
        iterations: '—'
      };
    });
  }, [scenario, targetType, targetId, targetId2]);

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Sensitivity Analysis</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Analyze solution robustness by perturbing resources, demand, and coefficients.
        </p>
      </div>
      
      <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5 flex flex-wrap gap-4 mb-6">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-zinc-500 uppercase">Parameter Type</label>
          <select 
            value={targetType} 
            onChange={e => setTargetType(e.target.value as any)}
            className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm text-zinc-800 outline-none focus:border-zinc-900"
          >
            <option value="resource">Resource Limit</option>
            <option value="demand">Service Demand</option>
            <option value="coefficient">Consumption Coefficient</option>
          </select>
        </div>

        {targetType === 'resource' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-500 uppercase">Select Resource</label>
            <select 
              value={targetId} 
              onChange={e => setTargetId(e.target.value)}
              className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm text-zinc-800 outline-none focus:border-zinc-900"
            >
              {scenario.resources.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        )}

        {targetType === 'demand' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-500 uppercase">Select Service</label>
            <select 
              value={targetId} 
              onChange={e => setTargetId(e.target.value)}
              className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm text-zinc-800 outline-none focus:border-zinc-900"
            >
              {scenario.services.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {targetType === 'coefficient' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase">Service</label>
              <select 
                value={targetId2} 
                onChange={e => setTargetId2(e.target.value)}
                className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm text-zinc-800 outline-none focus:border-zinc-900"
              >
                {scenario.services.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase">Resource</label>
              <select 
                value={targetId} 
                onChange={e => setTargetId(e.target.value)}
                className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm text-zinc-800 outline-none focus:border-zinc-900"
              >
                {scenario.resources.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      <div className="flex-1 overflow-auto bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-zinc-500 uppercase bg-zinc-50/50 border-b border-zinc-200">
            <tr>
              <th className="px-4 py-3">Perturbation</th>
              <th className="px-4 py-3">Value</th>
              <th className="px-4 py-3">Opt Status</th>
              <th className="px-4 py-3">Objective Value</th>
              <th className="px-4 py-3">Condition Number κ(A)</th>
              <th className="px-4 py-3">Residual (Direct)</th>
              <th className="px-4 py-3">Solver Iterations</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {results.map((res, i) => (
              <tr key={i} className={res.pct === 0 ? "bg-zinc-100/40" : "hover:bg-zinc-100/30"}>
                <td className="px-4 py-3 font-medium text-zinc-800">
                  {res.pct > 0 ? '+' : ''}{(res.pct * 100).toFixed(0)}% {res.pct === 0 ? '(Baseline)' : ''}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{res.value.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${res.optStatus === 'success' ? 'bg-emerald-50/50 text-emerald-700' : 'bg-amber-50/50 text-amber-700'}`}>
                    {res.optStatus}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-900 font-medium">{res.optValue.toFixed(2)}</td>
                <td className="px-4 py-3 font-mono text-xs">{res.cond === Infinity ? '∞' : res.cond.toExponential(4)}</td>
                <td className="px-4 py-3 font-mono text-xs">{res.residual.toExponential(4)}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">{res.iterations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
