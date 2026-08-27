import React, { useState, useEffect, useRef } from 'react';
import { EmptyState } from '@/components/ui/States';
import { Microscope, FileText, Settings, Play, Download } from 'lucide-react';
import { useScenario } from '../store/ScenarioContext';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from 'recharts';

export function ResearchExperiments() {
  const { scenario } = useScenario();
  
  const [runs, setRuns] = useState(3);
  const [sizes, setSizes] = useState([10, 20]);
  const [solvers, setSolvers] = useState(['Gaussian', 'LU', 'Gauss-Seidel', 'CG']);
  const [matrixTypes, setMatrixTypes] = useState(['diagonally_dominant', 'symmetric_positive_definite']);
  
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<any[]>([]);
  const workerRef = useRef<Worker | null>(null);

  const runBatch = () => {
    setIsRunning(true);
    setProgress(0);
    setResults([]);

    workerRef.current = new Worker(new URL('../engine/numerical/batchWorker.ts', import.meta.url), { type: 'module' });
    
    workerRef.current.onmessage = (e) => {
      if (e.data.type === 'progress') {
        setProgress(Math.round((e.data.completed / e.data.total) * 100));
      } else if (e.data.type === 'done') {
        setResults(e.data.results);
        setIsRunning(false);
        workerRef.current?.terminate();
      }
    };

    workerRef.current.postMessage({
      runs,
      scenarioTemplate: scenario,
      sizes,
      solvers,
      matrixTypes
    });
  };

  useEffect(() => {
    return () => {
      if (workerRef.current) workerRef.current.terminate();
    };
  }, []);

  const solverColors: Record<string, string> = {
    'Gaussian': '#3b82f6',
    'LU': '#8b5cf6',
    'QR': '#f43f5e',
    'Jacobi': '#10b981',
    'Gauss-Seidel': '#f59e0b',
    'CG': '#06b6d4',
    'GMRES': '#ec4899',
  };

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Research Experiments</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Run large-scale batch experiments across multiple matrix sizes, properties, and solvers.
          </p>
        </div>
        <button
          onClick={runBatch}
          disabled={isRunning}
          className="flex items-center gap-2 bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white disabled:bg-zinc-200 disabled:text-zinc-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Play className="w-4 h-4" />
          {isRunning ? `Running (${progress}%)` : 'Run Batch'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 overflow-auto">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5">
            <h3 className="font-semibold mb-4 text-zinc-800">Experiment Setup</h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex flex-col gap-1.5">
                <label className="text-zinc-500">Random Seeds / Runs</label>
                <input type="number" value={runs} onChange={e => setRuns(Number(e.target.value))} className="bg-zinc-50 border border-zinc-300 rounded px-3 py-1.5 text-zinc-800" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-zinc-500">Matrix Sizes (N)</label>
                <div className="flex gap-2 text-xs">
                  {[10, 20, 50, 100].map(s => (
                    <button 
                      key={s} 
                      onClick={() => setSizes(sizes.includes(s) ? sizes.filter(x => x !== s) : [...sizes, s])}
                      className={`px-2 py-1 rounded border ${sizes.includes(s) ? 'bg-zinc-100/30 border-zinc-900 text-zinc-700' : 'border-zinc-300 text-zinc-500 hover:border-zinc-600'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 mt-4">
                <label className="text-zinc-500">Solvers</label>
                <div className="flex flex-wrap gap-2 text-xs">
                  {['Gaussian', 'LU', 'QR', 'Jacobi', 'Gauss-Seidel', 'CG', 'GMRES'].map(s => (
                    <button 
                      key={s} 
                      onClick={() => setSolvers(solvers.includes(s) ? solvers.filter(x => x !== s) : [...solvers, s])}
                      className={`px-2 py-1 rounded border ${solvers.includes(s) ? 'bg-violet-900/30 border-violet-500 text-violet-300' : 'border-zinc-300 text-zinc-500 hover:border-zinc-600'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="flex flex-col gap-1.5 mt-4">
                <label className="text-zinc-500">Matrix Properties</label>
                <div className="flex flex-col gap-2 text-xs">
                  {['diagonally_dominant', 'symmetric_positive_definite', 'ill_conditioned'].map(m => (
                    <button 
                      key={m} 
                      onClick={() => setMatrixTypes(matrixTypes.includes(m) ? matrixTypes.filter(x => x !== m) : [...matrixTypes, m])}
                      className={`px-2 py-1 rounded border text-left ${matrixTypes.includes(m) ? 'bg-emerald-900/30 border-emerald-500 text-emerald-300' : 'border-zinc-300 text-zinc-500 hover:border-zinc-600'}`}
                    >
                      {m.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6 flex flex-col">
          {results.length > 0 ? (
            <>
              <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5 h-80">
                <h4 className="text-sm font-medium text-zinc-800 mb-4">Runtime vs Matrix Size</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" dataKey="size" name="Matrix Size (N)" label={{ value: 'Matrix Size (N)', position: 'bottom' }} stroke="#64748b" />
                    <YAxis type="number" dataKey="runtime" name="Runtime (ms)" label={{ value: 'Runtime (ms)', angle: -90, position: 'insideLeft' }} stroke="#64748b" scale="log" domain={['auto', 'auto']} tickFormatter={(val) => val.toFixed(1)} />
                    <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }} />
                    <Legend />
                    {solvers.map(solver => (
                      <Scatter key={solver} name={solver} data={results.filter(r => r.solver === solver)} fill={solverColors[solver] || '#fff'} />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex-1 overflow-auto bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-zinc-500 uppercase bg-zinc-50/50 border-b border-zinc-200">
                    <tr>
                      <th className="px-4 py-3">Seed</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Solver</th>
                      <th className="px-4 py-3">κ(A) Est</th>
                      <th className="px-4 py-3">Runtime (ms)</th>
                      <th className="px-4 py-3">Residual</th>
                      <th className="px-4 py-3">Iters</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {results.slice(0, 50).map((res, i) => (
                      <tr key={i} className="hover:bg-zinc-100/30">
                        <td className="px-4 py-2 text-zinc-600">{res.seed}</td>
                        <td className="px-4 py-2 font-mono text-xs">{res.size}</td>
                        <td className="px-4 py-2 text-xs text-zinc-500">{res.matrixType.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2 font-medium" style={{color: solverColors[res.solver]}}>{res.solver}</td>
                        <td className="px-4 py-2 font-mono text-xs text-zinc-500">{res.cond === Infinity ? '∞' : res.cond.toExponential(2)}</td>
                        <td className="px-4 py-2 font-mono text-xs text-zinc-900 font-medium">{res.runtime.toFixed(3)}</td>
                        <td className="px-4 py-2 font-mono text-xs text-zinc-600">{res.residual ? res.residual.toExponential(4) : '—'}</td>
                        <td className="px-4 py-2 font-mono text-xs text-zinc-500">{res.iterations}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {results.length > 50 && (
                  <div className="p-3 text-center text-xs text-zinc-500 border-t border-zinc-200 bg-zinc-50/50">
                    Showing 50 of {results.length} results. Go to Reports to export full CSV.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center border border-dashed border-zinc-300 rounded-lg bg-white/30">
              <div className="text-center text-zinc-500">
                <Microscope className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>Configure parameters and click "Run Batch" to generate data.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Reports() {
  const exportCSV = () => {
    // Dummy export logic
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,Method,Status,Residual\nGaussian,Success,1e-15';
    a.download = 'experiment_results.csv';
    a.click();
  };

  return (
    <div className="h-full flex flex-col">
      <h1 className="text-2xl font-bold mb-6 tracking-tight">Research Reports</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-6 flex flex-col items-center text-center hover:border-zinc-900/50 transition-colors cursor-pointer" onClick={exportCSV}>
          <div className="w-12 h-12 bg-zinc-50/50 text-zinc-900 font-medium rounded-full flex items-center justify-center mb-4">
            <Download className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-medium text-zinc-800 mb-1">Export CSV Data</h3>
          <p className="text-sm text-zinc-500">Download raw batch experiment results for external analysis in Python or R.</p>
        </div>
        
        <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-6 flex flex-col items-center text-center opacity-50 cursor-not-allowed">
          <div className="w-12 h-12 bg-zinc-100 text-zinc-500 rounded-full flex items-center justify-center mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-medium text-zinc-800 mb-1">Generate LaTeX Table</h3>
          <p className="text-sm text-zinc-500">Format solver comparisons directly into LaTeX table code. (Coming soon)</p>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  return (
    <div className="h-full flex flex-col">
      <h1 className="text-2xl font-bold mb-6 tracking-tight">System Settings</h1>
      <div className="flex-1">
        <EmptyState 
          icon={<Settings className="h-12 w-12" />}
          title="Configuration" 
          description="Configure engine tolerances, max iterations, and global parameters."
        />
      </div>
    </div>
  );
}
