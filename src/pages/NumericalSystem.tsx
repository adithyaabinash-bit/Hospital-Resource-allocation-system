import React, { useState } from 'react';
import { useNumericalSystem } from '@/store/NumericalSystemContext';
import { useOptimization } from '@/store/OptimizationContext';
import { useScenario } from '@/store/ScenarioContext';
import { MATRIX_PRESETS } from '@/engine/numerical/presets';
import { MatrixValidationCard } from '@/components/numerical/MatrixValidationCard';
import { LinearSystemEquationView } from '@/components/numerical/LinearSystemEquationView';
import { MatrixHeatmap } from '@/components/numerical/MatrixHeatmap';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { 
  Calculator, 
  Layers, 
  Upload, 
  Edit3, 
  Sparkles, 
  CheckSquare, 
  Square, 
  RotateCcw, 
  Flame, 
  FileText,
  AlertCircle,
  ArrowRight,
  Info,
  CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function NumericalSystem() {
  const { scenario } = useScenario();
  const { result } = useOptimization();
  const {
    system,
    properties,
    availableConstraints,
    selectedConstraintIds,
    toggleConstraintSelection,
    setSelectedConstraintIds,
    reduceToActiveVariables,
    setReduceToActiveVariables,
    applyDerivedConstraints,
    loadPreset,
    updateSystem,
    importCSV,
    importJSON
  } = useNumericalSystem();

  const [activeTab, setActiveTab] = useState<'derived' | 'presets' | 'manual' | 'import'>('derived');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);

  // Manual editor state
  const [manualRows, setManualRows] = useState<number>(system.A.length || 3);
  const [manualCols, setManualCols] = useState<number>(system.A[0]?.length || 3);
  const [manualA, setManualA] = useState<number[][]>(
    system.A.length > 0 ? system.A.map(r => [...r]) : [[2, 1, 0], [1, 3, 1], [0, 1, 2]]
  );
  const [manualB, setManualB] = useState<number[]>(
    system.b.length > 0 ? [...system.b] : [10, 15, 8]
  );
  const [manualSystemName, setManualSystemName] = useState<string>('Custom Hospital Balance System');

  // Import text state
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);

  // Quick selection helpers for derived mode
  const handleSelectAllBinding = () => {
    const bindingIds = availableConstraints.filter(c => c.isBinding).map(c => c.id);
    setSelectedConstraintIds(bindingIds);
  };

  const handleSelectAll = () => {
    setSelectedConstraintIds(availableConstraints.map(c => c.id));
  };

  const handleClearSelection = () => {
    setSelectedConstraintIds([]);
  };

  const handleApplyDerived = () => {
    applyDerivedConstraints();
  };

  // Manual Matrix resizing
  const handleResizeManual = (newRows: number, newCols: number) => {
    const rows = Math.max(1, Math.min(20, newRows));
    const cols = Math.max(1, Math.min(20, newCols));
    setManualRows(rows);
    setManualCols(cols);

    const nextA: number[][] = Array.from({ length: rows }, (_, i) => {
      const row = new Array(cols).fill(0);
      for (let j = 0; j < cols; j++) {
        if (manualA[i] && manualA[i][j] !== undefined) {
          row[j] = manualA[i][j];
        } else if (i === j) {
          row[j] = 1;
        }
      }
      return row;
    });

    const nextB: number[] = Array.from({ length: rows }, (_, i) => {
      return manualB[i] !== undefined ? manualB[i] : 10;
    });

    setManualA(nextA);
    setManualB(nextB);
  };

  const handleManualCellChange = (i: number, j: number, valStr: string) => {
    const val = parseFloat(valStr) || 0;
    const nextA = manualA.map((row, rIdx) => 
      rIdx === i ? row.map((cell, cIdx) => cIdx === j ? val : cell) : [...row]
    );
    setManualA(nextA);
  };

  const handleManualBChange = (i: number, valStr: string) => {
    const val = parseFloat(valStr) || 0;
    const nextB = [...manualB];
    nextB[i] = val;
    setManualB(nextB);
  };

  const handleSaveManualSystem = () => {
    updateSystem(manualA, manualB, manualSystemName);
  };

  const handleImportSubmit = () => {
    setImportError(null);
    if (!importText.trim()) {
      setImportError('Please enter matrix data.');
      return;
    }

    if (importFormat === 'csv') {
      const res = importCSV(importText, 'User Uploaded CSV System');
      if (!res.success) setImportError(res.error || 'CSV Parsing Error');
    } else {
      const res = importJSON(importText, 'User Uploaded JSON System');
      if (!res.success) setImportError(res.error || 'JSON Parsing Error');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportText(content);
      if (file.name.endsWith('.json')) {
        setImportFormat('json');
      } else {
        setImportFormat('csv');
      }
    };
    reader.readAsText(file);
  };

  const bindingCount = availableConstraints.filter(c => c.isBinding).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2.5">
            <Calculator className="h-6 w-6 text-zinc-900 font-medium" />
            Numerical System Layer (Ax = b)
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Construct, validate, and analyze linear algebraic systems derived from active hospital constraints or benchmark matrix models.
          </p>
        </div>

        {/* Source Mode Tabs */}
        <div className="flex items-center gap-1 bg-zinc-50 p-1 rounded-lg border border-zinc-200 self-start">
          <Button
            variant={activeTab === 'derived' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('derived')}
            className={cn("text-xs gap-1.5", activeTab === 'derived' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Derived from LP
          </Button>
          <Button
            variant={activeTab === 'presets' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('presets')}
            className={cn("text-xs gap-1.5", activeTab === 'presets' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Layers className="h-3.5 w-3.5" />
            Presets
          </Button>
          <Button
            variant={activeTab === 'manual' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('manual')}
            className={cn("text-xs gap-1.5", activeTab === 'manual' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Manual A, b
          </Button>
          <Button
            variant={activeTab === 'import' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('import')}
            className={cn("text-xs gap-1.5", activeTab === 'import' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Upload className="h-3.5 w-3.5" />
            Import File
          </Button>
        </div>
      </div>

      {/* Mode Configuration Panels */}
      {activeTab === 'derived' && (
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-zinc-900 font-medium" />
                  Derive Linear Subsystem from Optimization Solution
                </CardTitle>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Select binding resource bottlenecks and capacity bounds to formulate the local equality system Ax = b.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllBinding}
                  className="text-xs text-zinc-700 border-zinc-300"
                >
                  Select Active ({bindingCount})
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="text-xs text-zinc-700 border-zinc-300"
                >
                  Select All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearSelection}
                  className="text-xs text-zinc-700 border-zinc-300"
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  onClick={handleApplyDerived}
                  disabled={selectedConstraintIds.length === 0}
                  className="text-xs bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white gap-1.5"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Construct System ({selectedConstraintIds.length} Eqs)
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            {/* Optimization Status Badge & Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-zinc-600">Optimization Status:</span>
                {result ? (
                  result.status === 'optimal' ? (
                    <Badge variant="default" className="bg-emerald-100 text-emerald-800 border-emerald-300">
                      Optimal Solution Available
                    </Badge>
                  ) : (
                    <Badge variant="warning">{result.status}</Badge>
                  )
                ) : (
                  <Badge variant="secondary">No LP run yet (Using default scenario constraints)</Badge>
                )}
              </div>

              <label className="flex items-center gap-2 text-zinc-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={reduceToActiveVariables}
                  onChange={(e) => setReduceToActiveVariables(e.target.checked)}
                  className="rounded border-zinc-300 text-cyan-600 focus:ring-cyan-500 bg-white"
                />
                <span>Reduce matrix to only actively participating variables</span>
              </label>
            </div>

            {/* Constraint Selection Table */}
            <div className="overflow-x-auto border border-zinc-200 rounded-lg">
              <table className="w-full text-xs font-mono text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-100 text-zinc-600 border-b border-zinc-200">
                    <th className="p-2.5 w-12 text-center">Include</th>
                    <th className="p-2.5">Constraint Equation</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5 text-right">RHS (b)</th>
                    <th className="p-2.5 text-right">Slack</th>
                    <th className="p-2.5 text-center">Binding Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {availableConstraints.map((c) => {
                    const isSelected = selectedConstraintIds.includes(c.id);
                    return (
                      <tr 
                        key={c.id} 
                        className={cn(
                          "hover:bg-zinc-100 transition-colors cursor-pointer",
                          isSelected ? "bg-zinc-50/20" : "bg-transparent"
                        )}
                        onClick={() => toggleConstraintSelection(c.id)}
                      >
                        <td className="p-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => toggleConstraintSelection(c.id)}
                            className="text-zinc-600 hover:text-zinc-900 font-medium focus:outline-hidden"
                          >
                            {isSelected ? (
                              <CheckSquare className="h-4 w-4 text-zinc-900 font-medium" />
                            ) : (
                              <Square className="h-4 w-4 text-zinc-600" />
                            )}
                          </button>
                        </td>
                        <td className="p-2.5">
                          <div className="font-semibold text-zinc-800 font-sans">{c.name}</div>
                          <div className="text-zinc-500 text-[11px] font-mono mt-0.5">{c.equationLatex}</div>
                        </td>
                        <td className="p-2.5">
                          <span className="text-zinc-600 font-sans text-[11px]">{c.category}</span>
                        </td>
                        <td className="p-2.5 text-right text-emerald-700 font-semibold">{c.rhs}</td>
                        <td className="p-2.5 text-right text-zinc-600 font-mono">
                          {c.slack.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-center">
                          {c.isBinding ? (
                            <Badge variant="default" className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                              Active / Binding
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-zinc-500 text-[10px]">
                              Inactive (Slack &gt; 0)
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Preset Library Tab */}
      {activeTab === 'presets' && (
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-zinc-200">
            <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-zinc-900 font-medium" />
              Benchmark Numerical Systems & Stress Tests
            </CardTitle>
            <p className="text-xs text-zinc-600">
              Load classical numerical systems designed to test conditioning, iterative convergence, and solver stability.
            </p>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {MATRIX_PRESETS.map((p) => {
              const isCurrent = system.id === p.id;
              const dimM = p.A.length;
              const dimN = dimM > 0 ? p.A[0].length : 0;

              return (
                <div
                  key={p.id}
                  className={cn(
                    "p-3.5 rounded-lg border transition-all flex flex-col justify-between gap-3",
                    isCurrent 
                      ? "border-zinc-900 bg-zinc-50/30 shadow-sm shadow-cyan-950/30" 
                      : "border-zinc-200 bg-zinc-50 hover:border-zinc-300"
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-zinc-800">{p.name}</h4>
                      <Badge variant="outline" className="text-[10px] font-mono border-zinc-300">
                        {dimM}×{dimN}
                      </Badge>
                    </div>
                    <Badge variant="secondary" className="text-[10px] bg-zinc-850 text-zinc-600">
                      {p.category}
                    </Badge>
                    <p className="text-[11px] text-zinc-600 line-clamp-3 leading-relaxed">
                      {p.description}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={isCurrent ? "secondary" : "outline"}
                    onClick={() => loadPreset(p.id)}
                    className={cn("w-full text-xs gap-1.5", isCurrent ? "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white" : "border-zinc-300")}
                  >
                    {isCurrent ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                    {isCurrent ? "Active System" : "Load System"}
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Manual Matrix & Vector Editor */}
      {activeTab === 'manual' && (
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <Edit3 className="h-4 w-4 text-zinc-900 font-medium" />
                  Manual Matrix (A) & Vector (b) Editor
                </CardTitle>
                <p className="text-xs text-zinc-600">
                  Directly configure coefficients, right-hand side vectors, and system dimensions.
                </p>
              </div>

              {/* Dimension Controls */}
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-zinc-600 font-sans">Rows (m):</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={manualRows}
                  onChange={(e) => handleResizeManual(parseInt(e.target.value) || 1, manualCols)}
                  className="w-14 px-2 py-1 bg-white border border-zinc-300 rounded text-center text-zinc-900 shadow-sm"
                />
                <span className="text-zinc-600 font-sans ml-2">Cols (n):</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={manualCols}
                  onChange={(e) => handleResizeManual(manualRows, parseInt(e.target.value) || 1)}
                  className="w-14 px-2 py-1 bg-white border border-zinc-300 rounded text-center text-zinc-900 shadow-sm"
                />
                <Button
                  size="sm"
                  onClick={handleSaveManualSystem}
                  className="ml-3 text-xs bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white"
                >
                  Apply System
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs text-zinc-600 whitespace-nowrap">System Name:</label>
              <input
                type="text"
                value={manualSystemName}
                onChange={(e) => setManualSystemName(e.target.value)}
                className="w-full max-w-md px-3 py-1.5 bg-white border border-zinc-300 rounded text-xs text-zinc-900 shadow-sm"
              />
            </div>

            {/* Editable Matrix & Vector Table */}
            <div className="overflow-x-auto p-2 bg-zinc-50 rounded-lg border border-zinc-200">
              <table className="border-collapse font-mono text-xs">
                <thead>
                  <tr>
                    <th className="p-1.5 text-zinc-500 text-[10px]">Row</th>
                    {Array.from({ length: manualCols }, (_, j) => (
                      <th key={j} className="p-1.5 text-center text-zinc-900 font-medium text-[11px] min-w-[70px]">
                        x{j + 1}
                      </th>
                    ))}
                    <th className="p-1.5 text-center text-zinc-500 px-2">=</th>
                    <th className="p-1.5 text-center text-emerald-700 text-[11px] min-w-[70px]">
                      Vector b
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {manualA.map((row, i) => (
                    <tr key={i}>
                      <td className="p-1.5 text-zinc-500 text-[10px]">Row {i + 1}</td>
                      {row.map((val, j) => (
                        <td key={j} className="p-1">
                          <input
                            type="number"
                            step="any"
                            value={val}
                            onChange={(e) => handleManualCellChange(i, j, e.target.value)}
                            className="w-20 px-2 py-1 bg-white border border-zinc-300 rounded text-center text-zinc-900 font-mono text-xs focus:border-zinc-900 focus:outline-hidden"
                          />
                        </td>
                      ))}
                      <td className="p-1 text-center text-zinc-600 font-bold">=</td>
                      <td className="p-1">
                        <input
                          type="number"
                          step="any"
                          value={manualB[i] ?? 0}
                          onChange={(e) => handleManualBChange(i, e.target.value)}
                          className="w-20 px-2 py-1 bg-white border border-emerald-800/80 rounded text-center text-emerald-300 font-mono text-xs focus:border-emerald-500 focus:outline-hidden"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* File Import / Upload Tab */}
      {activeTab === 'import' && (
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-zinc-200">
            <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Upload className="h-4 w-4 text-zinc-900 font-medium" />
              Import Matrix Data (CSV / JSON)
            </CardTitle>
            <p className="text-xs text-zinc-600">
              Upload a file or paste raw matrix rows. For CSV: each row contains `A_1, A_2, ..., A_n, b`. For JSON: &#123; A: number[][], b: number[] &#125;.
            </p>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            {/* Format toggle & file input */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-600">Format:</span>
                <Button
                  size="sm"
                  variant={importFormat === 'csv' ? 'default' : 'outline'}
                  onClick={() => setImportFormat('csv')}
                  className={cn("text-xs", importFormat === 'csv' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm")}
                >
                  CSV / TSV
                </Button>
                <Button
                  size="sm"
                  variant={importFormat === 'json' ? 'default' : 'outline'}
                  onClick={() => setImportFormat('json')}
                  className={cn("text-xs", importFormat === 'json' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm")}
                >
                  JSON Object
                </Button>
              </div>

              <div>
                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-zinc-300 text-xs text-zinc-900 hover:bg-zinc-50 transition-colors">
                  <Upload className="h-3.5 w-3.5 text-zinc-900 font-medium" />
                  Choose File (.csv, .json, .txt)
                  <input
                    type="file"
                    accept=".csv,.tsv,.json,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Textarea */}
            <div>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  importFormat === 'csv'
                    ? "Example CSV:\n4.0, 1.0, 0.0, 20\n1.0, 5.0, 2.0, 35\n0.0, 2.0, 6.0, 40"
                    : '{\n  "A": [[4, 1], [1, 5]],\n  "b": [20, 35]\n}'
                }
                rows={6}
                className="w-full p-3 rounded-lg bg-zinc-50 border border-zinc-200 font-mono text-xs text-zinc-800 focus:outline-hidden focus:border-zinc-900"
              />
            </div>

            {importError && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {importError}
              </div>
            )}

            <Button
              onClick={handleImportSubmit}
              className="text-xs bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" />
              Parse and Load System
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Main Linear System Display (Ax = b) */}
      <LinearSystemEquationView system={system} />

      {/* Structural Validation Card */}
      <MatrixValidationCard properties={properties} />

      {/* Matrix Heatmap & Visual Inspection */}
      <Card className="border-zinc-200 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-zinc-200">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Flame className="h-4 w-4 text-zinc-900 font-medium" />
              Matrix Coefficient Heatmap
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHeatmap(!showHeatmap)}
              className="text-xs text-zinc-700 border-zinc-300"
            >
              {showHeatmap ? 'Collapse Heatmap' : 'Expand Heatmap'}
            </Button>
          </div>
        </CardHeader>
        {showHeatmap && (
          <CardContent className="p-4">
            <MatrixHeatmap
              matrix={system.A}
              rowNames={system.rowNames}
              colNames={system.xVariables}
            />
          </CardContent>
        )}
      </Card>
    </div>
  );
}
