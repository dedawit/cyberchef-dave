export interface MagicDetectedStep {
  operationId: string;
  operationName: string;
  args: Record<string, any>;
}

export interface MagicDetectionResult {
  steps: MagicDetectedStep[];
  previewOutput: string;
  confidence: 'High' | 'Medium';
}

function isMostlyPrintableUtf8(str: string): boolean {
  if (!str || str.length === 0) return false;
  if (str.includes('\uFFFD')) return false;
  let printable = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (
      (code >= 0x20 && code <= 0x7e) ||
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      code >= 0xa0
    ) {
      printable++;
    }
  }
  return printable / str.length >= 0.88;
}

function tryFromBinary(input: string): string | null {
  const trimmed = input.trim();
  if (!/^[01\s]+$/.test(trimmed)) return null;
  const clean = trimmed.replace(/\s+/g, '');
  if (clean.length < 16 || clean.length % 8 !== 0) return null;
  const bytes = new Uint8Array(clean.length / 8);
  for (let i = 0; i < clean.length; i += 8) {
    bytes[i / 8] = parseInt(clean.slice(i, i + 8), 2);
  }
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return isMostlyPrintableUtf8(decoded) ? decoded : null;
}

function tryFromHex(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length < 8) return null;
  const clean = trimmed.replace(/0x/gi, '').replace(/\\x/gi, '').replace(/[\s:,-]/g, '');
  if (clean.length < 8 || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    return null;
  }
  // Avoid treating plain decimal numbers (e.g., 1732099200) as hex
  if (/^\d+$/.test(clean) && clean.length <= 16) return null;

  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return isMostlyPrintableUtf8(decoded) ? decoded : null;
}

function tryFromBase64(input: string): string | null {
  const trimmed = input.trim().replace(/\s+/g, '');
  if (trimmed.length < 8) return null;
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(trimmed)) return null;
  // Plain English words without +, /, =, digits, or mixed case are unlikely Base64
  if (/^[a-z]+$/i.test(trimmed) && trimmed.length < 12) return null;

  try {
    let b64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (decoded === trimmed || !isMostlyPrintableUtf8(decoded)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function tryFromBase32(input: string): string | null {
  const trimmed = input.trim().replace(/\s+/g, '');
  if (trimmed.length < 8 || trimmed.length % 8 !== 0) return null;
  if (!/^[A-Z2-7]+=*$/.test(trimmed)) return null;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = trimmed.replace(/=+$/, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = alphabet.indexOf(clean[i]);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(out));
  return isMostlyPrintableUtf8(decoded) ? decoded : null;
}

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function tryFromBase58(input: string): string | null {
  const trimmed = input.trim().replace(/\s+/g, '');
  if (trimmed.length < 8) return null;
  if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(trimmed)) return null;
  if (/^[a-z]+$/i.test(trimmed) && trimmed.length < 12) return null;

  let zeros = 0;
  while (zeros < trimmed.length && trimmed[zeros] === '1') zeros++;

  const bytes: number[] = [0];
  for (let i = zeros; i < trimmed.length; i++) {
    const val = BASE58_ALPHABET.indexOf(trimmed[i]);
    if (val === -1) return null;
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  const result = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < zeros; i++) result[i] = 0;
  for (let i = 0; i < bytes.length; i++) {
    result[zeros + i] = bytes[bytes.length - 1 - i];
  }

  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(result);
  if (decoded === trimmed || !isMostlyPrintableUtf8(decoded)) return null;
  return decoded;
}

function tryUrlDecode(input: string): string | null {
  if (!/%[0-9a-fA-F]{2}/.test(input)) return null;
  try {
    const decoded = decodeURIComponent(input.replace(/\+/g, '%20'));
    return decoded !== input && isMostlyPrintableUtf8(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function isJwtToken(input: string): boolean {
  const trimmed = input.trim().replace(/^Bearer\s+/i, '');
  return /^eyJ[A-Za-z0-9_-]{4,}\.eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*$/.test(trimmed);
}

function tryFormatJson(input: string): string | null {
  const trimmed = input.trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return null;
  try {
    const parsed = JSON.parse(trimmed);
    const formatted = JSON.stringify(parsed, null, 2);
    return formatted;
  } catch {
    return null;
  }
}

export function detectMagicChain(input: string, maxDepth = 5): MagicDetectionResult | null {
  const initial = input.trim();
  if (!initial || initial.length < 4) return null;

  const steps: MagicDetectedStep[] = [];
  let current = input;
  const seen = new Set<string>([current]);

  for (let depth = 0; depth < maxDepth; depth++) {
    const trimmed = current.trim();

    // Terminal structured format: JWT
    if (isJwtToken(trimmed)) {
      steps.push({
        operationId: 'jwt_decode',
        operationName: 'JWT Decode & Inspect',
        args: { section: 'full' },
      });
      return {
        steps,
        previewOutput: '(Decoded JWT Header, Payload & Expiration Report)',
        confidence: 'High',
      };
    }

    // Terminal Unix Epoch check (only at top level if pure 10 or 13 digit number)
    if (depth === 0 && /^(1[4-9]\d{8}|1[4-9]\d{11})$/.test(trimmed)) {
      const ms = trimmed.length === 10 ? Number(trimmed) * 1000 : Number(trimmed);
      steps.push({
        operationId: 'timestamp_convert',
        operationName: 'Unix Timestamp / Epoch Converter',
        args: { mode: 'auto' },
      });
      return {
        steps,
        previewOutput: new Date(ms).toISOString(),
        confidence: 'High',
      };
    }

    // 1. URL Decode
    const urlDecoded = tryUrlDecode(current);
    if (urlDecoded && !seen.has(urlDecoded)) {
      seen.add(urlDecoded);
      current = urlDecoded;
      steps.push({
        operationId: 'url_decode',
        operationName: 'URL Decode',
        args: { plusAsSpace: true },
      });
      continue;
    }

    // 2. Binary
    const binDecoded = tryFromBinary(current);
    if (binDecoded && !seen.has(binDecoded)) {
      seen.add(binDecoded);
      current = binDecoded;
      steps.push({
        operationId: 'from_binary',
        operationName: 'From Binary',
        args: {},
      });
      continue;
    }

    // 3. Hex
    const hexDecoded = tryFromHex(current);
    if (hexDecoded && !seen.has(hexDecoded)) {
      seen.add(hexDecoded);
      current = hexDecoded;
      steps.push({
        operationId: 'from_hex',
        operationName: 'From Hex',
        args: {},
      });
      continue;
    }

    // 4. Base64
    const b64Decoded = tryFromBase64(current);
    if (b64Decoded && !seen.has(b64Decoded)) {
      seen.add(b64Decoded);
      current = b64Decoded;
      steps.push({
        operationId: 'from_base64',
        operationName: 'From Base64',
        args: {},
      });
      continue;
    }

    // 5. Base32
    const b32Decoded = tryFromBase32(current);
    if (b32Decoded && !seen.has(b32Decoded)) {
      seen.add(b32Decoded);
      current = b32Decoded;
      steps.push({
        operationId: 'from_base32',
        operationName: 'From Base32',
        args: {},
      });
      continue;
    }

    // 6. Base58
    const b58Decoded = tryFromBase58(current);
    if (b58Decoded && !seen.has(b58Decoded)) {
      seen.add(b58Decoded);
      current = b58Decoded;
      steps.push({
        operationId: 'from_base58',
        operationName: 'From Base58',
        args: {},
      });
      continue;
    }

    // 6. Terminal JSON polish if we already decoded at least 1 layer
    if (steps.length > 0) {
      const jsonFormatted = tryFormatJson(current);
      if (jsonFormatted) {
        current = jsonFormatted;
        steps.push({
          operationId: 'json_format',
          operationName: 'JSON Beautify / Minify',
          args: { mode: '2', sortKeys: false },
        });
      }
    }

    break;
  }

  if (steps.length === 0) return null;

  return {
    steps,
    previewOutput: current.slice(0, 160),
    confidence: steps.length >= 2 ? 'High' : 'Medium',
  };
}
