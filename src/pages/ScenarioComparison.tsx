import React, { useState, useEffect } from 'react';
import { useScenario } from '../store/ScenarioContext';
import { Scenario } from '../types/scenario';
import { runOptimization } from '../engine/optimization/solver';
import { deriveLinearSystem } from '../engine/numerical/derivation';
import { analyzeMatrix } from '../engine/numerical/matrixAnalysis';
import { solveGaussianElimination } from '../engine/numerical/directSolvers';

export default function ScenarioComparison() {
  const { scenario } = useScenario();
  
  const [savedScenarios, setSavedScenarios] = useState<{name: string, data: Scenario}[]>([]);
  const [newScenarioName, setNewScenarioName] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('savedScenarios');
    if (saved) {
      setSavedScenarios(JSON.parse(saved));
    }
  }, []);

  const saveCurrentScenario = () => {
    if (!newScenarioName.trim()) return;
    const newScenarios = [...savedScenarios, { name: newScenarioName, data: scenario }];
    setSavedScenarios(newScenarios);
    localStorage.setItem('savedScenarios', JSON.stringify(newScenarios));
    setNewScenarioName('');
  };

  const removeScenario = (index: number) => {
    const newScenarios = [...savedScenarios];
    newScenarios.splice(index, 1);
    setSavedScenarios(newScenarios);
    localStorage.setItem('savedScenarios', JSON.stringify(newScenarios));
  };

  const scenariosToCompare = [{ name: 'Current (Active)', data: scenario }, ...savedScenarios];

  const results = scenariosToCompare.map(sc => {
    let optValue = 0;
    let optStatus = 'failed';
    try {
      const res = runOptimization(sc.data, 'MAX_BENEFIT');
      optValue = res.optimalObjectiveValue;
      optStatus = res.status;
    } catch (e) { }

    const system = deriveLinearSystem(sc.data);
    const analysis = analyzeMatrix(system.A);
    const solveRes = solveGaussianElimination(system.A, system.b);

    return {
      name: sc.name,
      numServices: sc.data.services.length,
      numResources: sc.data.resources.length,
      optStatus,
      optValue,
      cond: analysis.conditionNumberEst || Infinity,
      residual: solveRes.residualNorm || 0,
    };
  });

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scenario Comparison</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Compare different hospital states: normal operations, staff shortages, and crises.
          </p>
        </div>
        
        <div className="flex gap-2 items-center bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 p-2 rounded-lg">
          <input 
            type="text" 
            placeholder="Scenario Name (e.g. ICU Crisis)" 
            value={newScenarioName} 
            onChange={e => setNewScenarioName(e.target.value)} 
            className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-sm w-48 text-zinc-800 outline-none focus:border-zinc-900" 
          />
          <button 
            onClick={saveCurrentScenario}
            disabled={!newScenarioName.trim()}
            className="bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-50"
          >
            Save Active
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-zinc-500 uppercase bg-zinc-50/50 border-b border-zinc-200">
            <tr>
              <th className="px-4 py-3">Scenario Name</th>
              <th className="px-4 py-3">Services x Resources</th>
              <th className="px-4 py-3">Opt Status</th>
              <th className="px-4 py-3">Objective Value</th>
              <th className="px-4 py-3">Condition Number κ(A)</th>
              <th className="px-4 py-3">Residual (Direct)</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {results.map((res, i) => (
              <tr key={i} className="hover:bg-zinc-100/30">
                <td className="px-4 py-3 font-medium text-zinc-800">{res.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{res.numServices} x {res.numResources}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${res.optStatus === 'success' ? 'bg-emerald-50/50 text-emerald-700 border border-emerald-200/50' : 'bg-amber-50/50 text-amber-700 border border-amber-200/50'}`}>
                    {res.optStatus}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-900 font-medium">{res.optValue.toFixed(2)}</td>
                <td className="px-4 py-3 font-mono text-xs">{res.cond === Infinity ? '∞' : res.cond.toExponential(4)}</td>
                <td className="px-4 py-3 font-mono text-xs">{res.residual.toExponential(4)}</td>
                <td className="px-4 py-3">
                  {i > 0 && (
                    <button 
                      onClick={() => removeScenario(i - 1)}
                      className="text-red-400 hover:text-red-300 text-xs transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {results.length === 1 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-500 italic">
                  Save the current scenario to begin comparison. Try modifying resources then saving again.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
