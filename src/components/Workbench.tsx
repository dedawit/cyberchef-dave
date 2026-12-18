import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Upload,
  ArrowUpLeft,
  FileCode2,
  Binary,
  GitCompare,
  Trash2,
  Pin,
  Activity,
  Wand2,
} from 'lucide-react';
import { StepExecutionSnapshot } from '../types/engine';
import { MagicDetectionResult, MagicDetectedStep, detectMagicChain } from '../engine/magic';
import { HexViewer } from './HexViewer';
import { EntropyView } from './EntropyView';

interface WorkbenchProps {
  input: string;
  onChangeInput: (val: string) => void;
  finalOutput: string;
  inspectedStep: StepExecutionSnapshot | null;
  onClearInspectedStep: () => void;
  totalDurationMs: number;
  isRunning: boolean;
  activeError?: {
    stepIndex: number;
    operationName: string;
    message: string;
  };
  currentOperationIds?: string[];
  onApplyMagicChain?: (steps: MagicDetectedStep[]) => void;
}

type OutputViewMode = 'text' | 'hex' | 'entropy' | 'diff';

export function Workbench({
  input,
  onChangeInput,
  finalOutput,
  inspectedStep,
  onClearInspectedStep,
  totalDurationMs,
  isRunning,
  activeError,
  currentOperationIds = [],
  onApplyMagicChain,
}: WorkbenchProps) {
  const [viewMode, setViewMode] = useState<OutputViewMode>('text');
  const [copied, setCopied] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const magicResult: MagicDetectionResult | null = useMemo(() => {
    if (!input.trim()) return null;
    const detected = detectMagicChain(input);
    if (!detected) return null;
    const detectedIds = detected.steps.map((s) => s.operationId).join(',');
    const currentIds = currentOperationIds.join(',');
    if (detectedIds === currentIds) return null;
    return detected;
  }, [input, currentOperationIds]);

  const displayedOutput = inspectedStep ? inspectedStep.outputSnapshot : finalOutput;
  const forensicsTargetData = displayedOutput || input;

  const inputStats = useMemo(() => {
    const bytes = new TextEncoder().encode(input).length;
    const lines = input ? input.split(/\r?\n/).length : 0;
    return { chars: input.length, bytes, lines };
  }, [input]);

  const outputStats = useMemo(() => {
    const bytes = new TextEncoder().encode(displayedOutput).length;
    const lines = displayedOutput ? displayedOutput.split(/\r?\n/).length : 0;
    return { chars: displayedOutput.length, bytes, lines };
  }, [displayedOutput]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(displayedOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const blob = new Blob([displayedOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberchef-dave-output-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const buffer = reader.result as ArrayBuffer;
      const bytes = new Uint8Array(buffer);
      // Detect if file contains binary non-UTF8 / null bytes
      let nonTextCount = 0;
      const checkLen = Math.min(bytes.length, 512);
      for (let i = 0; i < checkLen; i++) {
        const b = bytes[i];
        if (b === 0 || (b < 9 && b !== 0) || (b > 13 && b < 32)) {
          nonTextCount++;
        }
      }
      if (checkLen > 0 && nonTextCount / checkLen > 0.05) {
        // Binary file: load as space-separated hex bytes for forensics inspection
        const hexStr = Array.from(bytes)
          .map((b: number) => b.toString(16).padStart(2, '0'))
          .join(' ');
        onChangeInput(hexStr);
      } else {
        onChangeInput(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const diffLines = useMemo(() => {
    const inLines = input.split(/\r?\n/);
    const outLines = displayedOutput.split(/\r?\n/);
    const maxLen = Math.max(inLines.length, outLines.length);
    const rows: Array<{ line: number; left?: string; right?: string; changed: boolean }> = [];
    for (let i = 0; i < maxLen; i++) {
      const left = inLines[i];
      const right = outLines[i];
      rows.push({
        line: i + 1,
        left,
        right,
        changed: left !== right,
      });
    }
    return rows;
  }, [input, displayedOutput]);

  return (
    <main className="flex-1 flex flex-col h-full bg-slate-950 min-w-0">
      {/* Top Half: INPUT Panel */}
      <div className="flex-1 flex flex-col border-b border-slate-800 min-h-0">
        <div className="px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Input Payload
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {inputStats.bytes.toLocaleString()} bytes · {inputStats.chars.toLocaleString()} chars ·{' '}
              {inputStats.lines} lines
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Load text or binary file into Input (binary files automatically convert to Hex)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Open File (Text / Binary)</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeInput('')}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
              title="Clear Input"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Smart Magic Multi-Layer Chain Detector Banner */}
        {magicResult && onApplyMagicChain && (
          <div className="px-4 py-2 bg-cyan-950/35 border-b border-cyan-500/30 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Wand2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 flex-wrap">
                  <span>Magic Chain Detected ({magicResult.confidence}):</span>
                  <span className="font-mono text-[11px] text-slate-100">
                    {magicResult.steps.map((s) => s.operationName).join(' → ')}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  Preview: {magicResult.previewOutput}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onApplyMagicChain(magicResult.steps)}
              className="px-3 py-1 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shrink-0 transition"
            >
              Apply Magic Recipe
            </button>
          </div>
        )}

        <textarea
          value={input}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder="Paste raw text, Base64, Hex, JWT, JSON, or open any binary file here..."
          spellCheck={false}
          className="flex-1 w-full p-4 bg-slate-950 text-slate-100 font-mono text-sm leading-relaxed resize-none focus:outline-none"
        />
      </div>

      {/* Bottom Half: OUTPUT & FORENSICS Panel */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {inspectedStep
                ? `Pinned Step #${inspectedStep.stepIndex + 1}: ${inspectedStep.operationName}`
                : 'Baked Output'}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {outputStats.bytes.toLocaleString()} bytes · {outputStats.chars.toLocaleString()} chars ·{' '}
              {totalDurationMs} ms
            </span>
            {isRunning && (
              <span className="text-xs text-cyan-300 animate-pulse font-mono">Running...</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {inspectedStep && (
              <button
                type="button"
                onClick={onClearInspectedStep}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 transition"
              >
                <Pin className="w-3 h-3" />
                <span>Back to Final Output</span>
              </button>
            )}

            {/* View Mode Switcher: Text | Interactive Hex | Entropy & Forensics | Diff */}
            <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 mr-2">
              <button
                type="button"
                onClick={() => setViewMode('text')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  viewMode === 'text'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Text</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('hex')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  viewMode === 'hex'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Binary className="w-3.5 h-3.5" />
                <span>Hex Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('entropy')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  viewMode === 'entropy'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Entropy & Magic</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('diff')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  viewMode === 'diff'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Diff</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeInput(displayedOutput)}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Replace Input with current Output"
            >
              <ArrowUpLeft className="w-3.5 h-3.5 text-cyan-400" />
              <span>Use as Input</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Download Output as file"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Error Banner if a step failed */}
        {activeError && (
          <div className="px-4 py-2 bg-rose-950/80 border-b border-rose-500/40 text-xs text-rose-200 flex items-center justify-between">
            <span>
              <strong>
                Step #{activeError.stepIndex + 1} ({activeError.operationName}) Error:
              </strong>{' '}
              {activeError.message}
            </span>
          </div>
        )}

        {/* Output Viewer Body */}
        <div className="flex-1 overflow-auto bg-slate-950">
          {viewMode === 'text' && (
            <textarea
              readOnly
              value={displayedOutput}
              placeholder="Output will appear here automatically..."
              spellCheck={false}
              className="w-full h-full p-4 bg-slate-950 text-cyan-100 font-mono text-sm leading-relaxed resize-none focus:outline-none"
            />
          )}

          {viewMode === 'hex' && <HexViewer data={forensicsTargetData} />}

          {viewMode === 'entropy' && <EntropyView data={forensicsTargetData} />}

          {viewMode === 'diff' && (
            <div className="p-4 font-mono text-xs space-y-1">
              <div className="grid grid-cols-2 gap-4 pb-2 mb-2 border-b border-slate-800 text-slate-400 font-sans font-semibold">
                <div>Original Input</div>
                <div>Current Output</div>
              </div>
              {diffLines.map((row) => (
                <div
                  key={row.line}
                  className={`grid grid-cols-2 gap-4 px-2 py-0.5 rounded ${
                    row.changed ? 'bg-amber-500/10' : ''
                  }`}
                >
                  <div className="text-rose-300/90 break-all whitespace-pre-wrap">
                    <span className="text-slate-600 select-none mr-2">{row.line}</span>
                    {row.left ?? ''}
                  </div>
                  <div className="text-emerald-300/90 break-all whitespace-pre-wrap">
                    <span className="text-slate-600 select-none mr-2">{row.line}</span>
                    {row.right ?? ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
