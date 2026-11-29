import { useMemo, useState } from 'react';
import { MAGIC_SIGNATURES, inputToBytes, matchAtOffset } from '../engine/operations/forensics';

interface HexViewerProps {
  data: string;
}

export function HexViewer({ data }: HexViewerProps) {
  const [selectedOffset, setSelectedOffset] = useState<number>(0);
  const [hoveredOffset, setHoveredOffset] = useState<number | null>(null);
  const [interpretHexInput, setInterpretHexInput] = useState<boolean>(false);

  const bytes = useMemo(() => {
    return inputToBytes(data, interpretHexInput ? 'hex' : 'raw');
  }, [data, interpretHexInput]);

  const activeOffset = hoveredOffset !== null ? hoveredOffset : selectedOffset;

  const detectedHeader = useMemo(() => {
    if (bytes.length === 0) return null;
    for (const sig of MAGIC_SIGNATURES) {
      if (matchAtOffset(bytes, sig, 0)) {
        return sig;
      }
    }
    return null;
  }, [bytes]);

  const inspectorValues = useMemo(() => {
    if (bytes.length === 0 || activeOffset >= bytes.length) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u8 = view.getUint8(activeOffset);
    const i8 = view.getInt8(activeOffset);
    const u16le = activeOffset + 2 <= bytes.length ? view.getUint16(activeOffset, true) : null;
    const u16be = activeOffset + 2 <= bytes.length ? view.getUint16(activeOffset, false) : null;
    const u32le = activeOffset + 4 <= bytes.length ? view.getUint32(activeOffset, true) : null;
    const u32be = activeOffset + 4 <= bytes.length ? view.getUint32(activeOffset, false) : null;

    return {
      offsetHex: `0x${activeOffset.toString(16).padStart(8, '0').toUpperCase()}`,
      offsetDec: activeOffset,
      hex: `0x${u8.toString(16).padStart(2, '0').toUpperCase()}`,
      binary: u8.toString(2).padStart(8, '0'),
      u8,
      i8,
      u16le,
      u16be,
      u32le,
      u32be,
      ascii: u8 >= 32 && u8 <= 126 ? String.fromCharCode(u8) : 'Non-Printable',
    };
  }, [bytes, activeOffset]);

  const maxDisplayBytes = Math.min(bytes.length, 4096);
  const rowCount = Math.ceil(maxDisplayBytes / 16);

  if (bytes.length === 0) {
    return (
      <div className="p-6 text-xs font-mono text-slate-500">
        (0 bytes — enter data in Input or run a recipe to inspect bytes)
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 select-none">
      {/* Top Bar: Magic Signature Alert + Parse Mode + Live Byte Data Inspector */}
      <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          {detectedHeader ? (
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-medium">
              Magic Match: {detectedHeader.name} (.{detectedHeader.extension})
            </span>
          ) : (
            <span className="text-slate-400">
              Click or hover any byte to inspect integer & binary representations
            </span>
          )}
        </div>

        <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-300">
          <input
            type="checkbox"
            checked={interpretHexInput}
            onChange={(e) => setInterpretHexInput(e.target.checked)}
            className="rounded border-slate-700 bg-slate-950 text-cyan-500"
          />
          <span>Parse text as raw Hex string</span>
        </label>
      </div>

      {/* Live Multi-Width Byte Data Inspector Bar */}
      {inspectorValues && (
        <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px] font-mono">
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Offset</div>
            <div className="text-cyan-300 font-semibold">
              {inspectorValues.offsetHex} ({inspectorValues.offsetDec})
            </div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Hex / ASCII</div>
            <div className="text-emerald-300 font-semibold">
              {inspectorValues.hex} · '{inspectorValues.ascii}'
            </div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Binary (8-bit)</div>
            <div className="text-amber-300">{inspectorValues.binary}</div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Uint8 / Int8</div>
            <div className="text-slate-200">
              {inspectorValues.u8} / {inspectorValues.i8}
            </div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Uint16 (LE)</div>
            <div className="text-slate-200">{inspectorValues.u16le ?? 'N/A'}</div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Uint16 (BE)</div>
            <div className="text-slate-200">{inspectorValues.u16be ?? 'N/A'}</div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Uint32 (LE)</div>
            <div className="text-slate-200">{inspectorValues.u32le ?? 'N/A'}</div>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-500">Uint32 (BE)</div>
            <div className="text-slate-200">{inspectorValues.u32be ?? 'N/A'}</div>
          </div>
        </div>
      )}

      {/* Interactive 16-Byte Hex Grid + Synchronized ASCII Column */}
      <div className="flex-1 overflow-auto p-4 font-mono text-xs">
        <div className="inline-block min-w-full">
          {/* Column Header */}
          <div className="flex items-center gap-4 pb-1.5 mb-1.5 border-b border-slate-800 text-slate-500 text-[11px]">
            <span className="w-20">Offset</span>
            <div className="grid grid-cols-16 gap-1 w-[380px]">
              {Array.from({ length: 16 }).map((_, col) => (
                <span key={col} className="text-center">
                  {col.toString(16).toUpperCase().padStart(2, '0')}
                </span>
              ))}
            </div>
            <span className="pl-2">Decoded ASCII</span>
          </div>

          {/* Hex Rows */}
          <div className="space-y-0.5">
            {Array.from({ length: rowCount }).map((_, rowIdx) => {
              const rowOffset = rowIdx * 16;
              return (
                <div
                  key={rowOffset}
                  className="flex items-center gap-4 py-0.5 hover:bg-slate-900/50 rounded px-1"
                >
                  <span className="w-20 text-slate-500 select-all">
                    {rowOffset.toString(16).padStart(8, '0')}
                  </span>

                  {/* 16 Hex Byte Cells */}
                  <div className="grid grid-cols-16 gap-1 w-[380px]">
                    {Array.from({ length: 16 }).map((__, colIdx) => {
                      const byteOffset = rowOffset + colIdx;
                      if (byteOffset >= maxDisplayBytes) {
                        return <span key={colIdx} className="text-center">  </span>;
                      }
                      const b = bytes[byteOffset];
                      const isActive = byteOffset === activeOffset;
                      const isNull = b === 0x00;

                      return (
                        <button
                          type="button"
                          key={colIdx}
                          onClick={() => setSelectedOffset(byteOffset)}
                          onMouseEnter={() => setHoveredOffset(byteOffset)}
                          onMouseLeave={() => setHoveredOffset(null)}
                          className={`text-center rounded px-0.5 transition ${
                            isActive
                              ? 'bg-cyan-500 text-slate-950 font-bold'
                              : isNull
                              ? 'text-slate-600 hover:bg-slate-800'
                              : 'text-emerald-300 hover:bg-slate-800'
                          }`}
                        >
                          {b.toString(16).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>

                  {/* Synchronized ASCII Cells */}
                  <div className="flex items-center pl-2 border-l border-slate-800">
                    {Array.from({ length: 16 }).map((__, colIdx) => {
                      const byteOffset = rowOffset + colIdx;
                      if (byteOffset >= maxDisplayBytes) return null;
                      const b = bytes[byteOffset];
                      const isActive = byteOffset === activeOffset;
                      const isPrintable = b >= 32 && b <= 126;
                      const ch = isPrintable ? String.fromCharCode(b) : '.';

                      return (
                        <button
                          type="button"
                          key={colIdx}
                          onClick={() => setSelectedOffset(byteOffset)}
                          onMouseEnter={() => setHoveredOffset(byteOffset)}
                          onMouseLeave={() => setHoveredOffset(null)}
                          className={`w-[9px] text-center rounded transition ${
                            isActive
                              ? 'bg-cyan-500 text-slate-950 font-bold'
                              : isPrintable
                              ? 'text-cyan-200'
                              : 'text-slate-600'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {bytes.length > maxDisplayBytes && (
            <div className="mt-3 text-xs text-slate-500">
              Showing first {maxDisplayBytes.toLocaleString()} of {bytes.length.toLocaleString()} bytes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
