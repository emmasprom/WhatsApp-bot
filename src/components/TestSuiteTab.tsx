import React, { useState } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { TestCaseResult } from '../types';

export const TestSuiteTab: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestCaseResult[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'passed' | 'failed'>('all');

  const runAllTests = async () => {
    setIsRunning(true);
    setResults([]);
    try {
      const res = await fetch('/api/test/run-all', { method: 'POST' });
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Error running test harness:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;
  const totalCount = results.length;

  const filteredResults = results.filter((r) => {
    if (filter === 'passed') return r.status === 'passed';
    if (filter === 'failed') return r.status === 'failed';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">20-Scenario Specification Verification Harness</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Automated testing against all 20 business requirements defined in Section 38 of the Master Project Archive.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="run-all-tests-btn"
            onClick={runAllTests}
            disabled={isRunning}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm"
          >
            {isRunning ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                <span>Running Test Suite...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Execute All 20 Scenarios</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Summary Scorecard */}
      {totalCount > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Scenarios Tested</span>
            <span className="text-xl font-bold text-slate-900 font-mono">{totalCount} / 20</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Passed Requirements</span>
            <span className="text-xl font-bold text-emerald-700 font-mono">{passedCount}</span>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">Failed / Regressions</span>
            <span className="text-xl font-bold text-rose-700 font-mono">{failedCount}</span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-2">
            {(['all', 'passed', 'failed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3.5 py-1.5 rounded-lg capitalize font-semibold transition-all ${
                  filter === f
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                {f} ({f === 'all' ? totalCount : f === 'passed' ? passedCount : failedCount})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Test Cases List */}
      {results.length === 0 && !isRunning && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Test Run Executed Yet</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1 mb-5 leading-relaxed">
            Click the button above to run all 20 required test scenarios including Buyer/Renter group delivery, 0 & 9 navigation stacks, technician introduction templates, and customer support ticket logging.
          </p>
          <button
            onClick={runAllTests}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            Launch 20-Scenario Verification
          </button>
        </div>
      )}

      <div className="space-y-3">
        {filteredResults.map((test) => {
          const isExpanded = expandedId === test.id;
          const isPass = test.status === 'passed';

          return (
            <div
              key={test.id}
              className={`bg-white border rounded-xl overflow-hidden transition-all shadow-2xs ${
                isPass ? 'border-slate-200 hover:border-slate-300' : 'border-rose-300 bg-rose-50/20'
              }`}
            >
              <button
                id={`test-case-row-${test.id}`}
                onClick={() => toggleExpand(test.id)}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isPass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-slate-800">{test.title}</span>
                </div>

                <div className="flex items-center gap-3">
                  {test.durationMs !== undefined && (
                    <span className="text-[11px] text-slate-400 font-mono">{test.durationMs}ms</span>
                  )}
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase font-mono ${
                      isPass
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {test.status}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/80 text-xs space-y-3">
                  <div>
                    <span className="text-slate-500 font-bold">Verification Detail:</span>
                    <p className="text-slate-800 mt-0.5">{test.details}</p>
                  </div>

                  {test.inputs.length > 0 && (
                    <div>
                      <span className="text-slate-500 font-bold">Input Sequence:</span>
                      <div className="bg-white border border-slate-200 p-2 rounded-lg font-mono text-blue-700 font-semibold text-[11px] mt-1 overflow-x-auto shadow-2xs">
                        {test.inputs.join(' ➔ ')}
                      </div>
                    </div>
                  )}

                  {test.outputs.length > 0 && (
                    <div>
                      <span className="text-slate-500 font-bold">Bot WhatsApp Output:</span>
                      <div className="bg-white p-3 rounded-lg text-slate-800 font-mono text-[11px] mt-1 whitespace-pre-wrap leading-relaxed border border-slate-200 shadow-2xs">
                        {test.outputs[0]}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
