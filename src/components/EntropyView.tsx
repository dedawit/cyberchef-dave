import { useMemo } from 'react';
import {
  MAGIC_SIGNATURES,
  classifyEntropy,
  computeShannonEntropy,
  inputToBytes,
  matchAtOffset,
} from '../engine/operations/forensics';

interface EntropyViewProps {
  data: string;
}

export function EntropyView({ data }: EntropyViewProps) {
  const analysis = useMemo(() => {
    const bytes = inputToBytes(data, 'auto');
    if (bytes.length === 0) return null;

    const overallEntropy = computeShannonEntropy(bytes);
    const classification = classifyEntropy(overallEntropy);

    let nullCount = 0;
    let printableCount = 0;
    let controlCount = 0;
    let highCount = 0;

    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b === 0) nullCount++;
      else if ((b >= 32 && b <= 126) || b === 9 || b === 10 || b === 13) printableCount++;
      else if (b < 32 || b === 127) controlCount++;
      else highCount++;
    }

    const blockSize = Math.max(16, Math.ceil(bytes.length / 24));
    const blocks: Array<{ offsetHex: string; entropy: number }> = [];
    for (let offset = 0; offset < bytes.length && blocks.length < 24; offset += blockSize) {
      const slice = bytes.subarray(offset, offset + blockSize);
      blocks.push({
        offsetHex: `0x${offset.toString(16).padStart(4, '0')}`,
        entropy: computeShannonEntropy(slice),
      });
    }

    const magicMatches = MAGIC_SIGNATURES.filter((sig) => matchAtOffset(bytes, sig, 0));

    return {
      totalBytes: bytes.length,
      overallEntropy,
      classification,
      nullPct: Number(((nullCount / bytes.length) * 100).toFixed(1)),
      printablePct: Number(((printableCount / bytes.length) * 100).toFixed(1)),
      controlPct: Number(((controlCount / bytes.length) * 100).toFixed(1)),
      highPct: Number(((highCount / bytes.length) * 100).toFixed(1)),
      blocks,
      magicMatches,
    };
  }, [data]);

  if (!analysis) {
    return (
      <div className="p-6 text-xs font-mono text-slate-500">
        (0 bytes — enter data in Input or run a recipe to view Forensics & Shannon Entropy analysis)
      </div>
    );
  }

  const entropyPercent = Math.min(100, Math.round((analysis.overallEntropy / 8) * 100));

  return (
    <div className="p-4 space-y-4 overflow-y-auto h-full text-xs">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Shannon Entropy Score Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-1">
            <span className="text-slate-400 font-medium">Shannon Entropy</span>
            <span className="font-mono text-sm font-bold text-cyan-300">
              {analysis.overallEntropy} / 8.000 bits
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 my-2">
            <div
              className={`h-full transition-all ${
                analysis.overallEntropy > 7.2
                  ? 'bg-rose-500'
                  : analysis.overallEntropy > 5.5
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${entropyPercent}%` }}
            />
          </div>
          <div className="font-semibold text-slate-200">{analysis.classification.level}</div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
            {analysis.classification.assessment}
          </p>
        </div>

        {/* Byte Class Breakdown Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="text-slate-400 font-medium">
            Byte Distribution ({analysis.totalBytes.toLocaleString()} B)
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500">Printable ASCII</div>
              <div className="text-emerald-300 font-bold">{analysis.printablePct}%</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500">High-Bit (0x80-FF)</div>
              <div className="text-amber-300 font-bold">{analysis.highPct}%</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500">Null Bytes (0x00)</div>
              <div className="text-cyan-300 font-bold">{analysis.nullPct}%</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500">Control Chars</div>
              <div className="text-rose-300 font-bold">{analysis.controlPct}%</div>
            </div>
          </div>
        </div>

        {/* File Magic Signatures Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="text-slate-400 font-medium mb-2">Magic Header Signature</div>
          {analysis.magicMatches.length > 0 ? (
            <div className="space-y-1.5">
              {analysis.magicMatches.map((m) => (
                <div
                  key={m.name}
                  className="p-2 rounded bg-emerald-950/50 border border-emerald-500/40"
                >
                  <div className="font-semibold text-emerald-300">{m.name}</div>
                  <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                    Ext: .{m.extension} · MIME: {m.mime}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{m.description}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
              No binary file header detected at offset 0x0000. Payload appears to be plain text,
              encoded text, or raw stream data.
            </div>
          )}
        </div>
      </div>

      {/* Block-by-Block Sliding Window Entropy Chart */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold text-slate-200">
            Sliding-Window Block Entropy Profile (0.0 – 8.0 bits/byte)
          </span>
          <span className="text-[11px] text-slate-400">
            Red = Encrypted/Compressed (&gt;7.2) · Amber = Binary · Green = Plaintext
          </span>
        </div>

        <div className="h-32 flex items-end gap-1.5 pt-4 pb-1 px-2 bg-slate-950 rounded-lg border border-slate-800">
          {analysis.blocks.map((blk, i) => {
            const heightPct = Math.max(6, Math.round((blk.entropy / 8) * 100));
            const colorClass =
              blk.entropy > 7.2
                ? 'bg-rose-500'
                : blk.entropy > 5.5
                ? 'bg-amber-400'
                : 'bg-emerald-400';

            return (
              <div
                key={i}
                className="flex-1 flex flex-col items-center justify-end h-full group relative"
                title={`Offset ${blk.offsetHex}: ${blk.entropy} bits/byte`}
              >
                <div
                  className={`w-full rounded-t transition-all ${colorClass} opacity-85 group-hover:opacity-100`}
                  style={{ height: `${heightPct}%` }}
                />
                <span className="text-[9px] font-mono text-slate-500 mt-1 truncate max-w-full">
                  {blk.offsetHex}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
