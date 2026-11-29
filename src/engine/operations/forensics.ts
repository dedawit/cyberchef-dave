import { OperationDefinition } from '../../types/engine';

export interface MagicSignature {
  name: string;
  extension: string;
  mime: string;
  category: 'Executable' | 'Archive' | 'Image' | 'Document' | 'Media' | 'Database & Network' | 'Crypto & Keys';
  offset: number;
  bytes: Array<number | null>; // null = wildcard byte
  description: string;
}

export const MAGIC_SIGNATURES: MagicSignature[] = [
  // Executables & Bytecode
  {
    name: 'ELF Executable / Shared Object (Linux/Unix)',
    extension: 'elf / so / bin',
    mime: 'application/x-executable',
    category: 'Executable',
    offset: 0,
    bytes: [0x7f, 0x45, 0x4c, 0x46],
    description: 'Executable and Linkable Format (ELF) binary.',
  },
  {
    name: 'Windows PE / DOS MZ Executable (EXE / DLL / SYS)',
    extension: 'exe / dll / sys',
    mime: 'application/vnd.microsoft.portable-executable',
    category: 'Executable',
    offset: 0,
    bytes: [0x4d, 0x5a],
    description: 'MS-DOS / Windows Portable Executable header ("MZ").',
  },
  {
    name: 'Mach-O 64-bit Binary (macOS / iOS Little-Endian)',
    extension: 'macho / dylib',
    mime: 'application/x-mach-binary',
    category: 'Executable',
    offset: 0,
    bytes: [0xcf, 0xfa, 0xed, 0xfe],
    description: '64-bit Mach-O binary image (x86_64 / ARM64).',
  },
  {
    name: 'Mach-O 32-bit Binary (macOS / iOS Little-Endian)',
    extension: 'macho',
    mime: 'application/x-mach-binary',
    category: 'Executable',
    offset: 0,
    bytes: [0xce, 0xfa, 0xed, 0xfe],
    description: '32-bit Mach-O binary image.',
  },
  {
    name: 'Mach-O Universal Fat Binary / Java Class Bytecode',
    extension: 'class / macho',
    mime: 'application/java-vm',
    category: 'Executable',
    offset: 0,
    bytes: [0xca, 0xfe, 0xba, 0xbe],
    description: 'CAFEBABE header used by compiled Java .class files and macOS Universal binaries.',
  },
  {
    name: 'WebAssembly (WASM) Binary Module',
    extension: 'wasm',
    mime: 'application/wasm',
    category: 'Executable',
    offset: 0,
    bytes: [0x00, 0x61, 0x73, 0x6d],
    description: 'WebAssembly binary module (\\0asm).',
  },
  {
    name: 'Android Dalvik Executable (DEX)',
    extension: 'dex',
    mime: 'application/vnd.android.dex',
    category: 'Executable',
    offset: 0,
    bytes: [0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0x00],
    description: 'Android Dalvik VM bytecode (dex\\n035\\0).',
  },
  {
    name: 'Shebang Script (#!)',
    extension: 'sh / py / pl',
    mime: 'text/x-shellscript',
    category: 'Executable',
    offset: 0,
    bytes: [0x23, 0x21],
    description: 'Unix interpreter script header (#!).',
  },

  // Archives & Compression
  {
    name: 'ZIP Archive (or JAR / APK / DOCX / XLSX / PPTX)',
    extension: 'zip / jar / apk / docx',
    mime: 'application/zip',
    category: 'Archive',
    offset: 0,
    bytes: [0x50, 0x4b, 0x03, 0x04],
    description: 'PKZIP archive header (also used by Java JAR, Android APK, and Office OpenXML).',
  },
  {
    name: 'Gzip Compressed Archive',
    extension: 'gz / tgz',
    mime: 'application/gzip',
    category: 'Archive',
    offset: 0,
    bytes: [0x1f, 0x8b, 0x08],
    description: 'Gzip compressed stream (DEFLATE).',
  },
  {
    name: '7-Zip Archive',
    extension: '7z',
    mime: 'application/x-7z-compressed',
    category: 'Archive',
    offset: 0,
    bytes: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c],
    description: '7-Zip compressed archive container.',
  },
  {
    name: 'RAR Archive (v5.0+)',
    extension: 'rar',
    mime: 'application/vnd.rar',
    category: 'Archive',
    offset: 0,
    bytes: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00],
    description: 'WinRAR v5.0+ compressed archive.',
  },
  {
    name: 'RAR Archive (v1.5 - v4.x)',
    extension: 'rar',
    mime: 'application/vnd.rar',
    category: 'Archive',
    offset: 0,
    bytes: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00],
    description: 'Legacy RAR compressed archive.',
  },
  {
    name: 'Bzip2 Compressed Archive',
    extension: 'bz2',
    mime: 'application/x-bzip2',
    category: 'Archive',
    offset: 0,
    bytes: [0x42, 0x5a, 0x68],
    description: 'Bzip2 compressed data ("BZh").',
  },
  {
    name: 'XZ Compressed Archive (LZMA2)',
    extension: 'xz',
    mime: 'application/x-xz',
    category: 'Archive',
    offset: 0,
    bytes: [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00],
    description: 'XZ compressed stream using LZMA2.',
  },
  {
    name: 'Zstandard (Zstd) Compressed Frame',
    extension: 'zst',
    mime: 'application/zstd',
    category: 'Archive',
    offset: 0,
    bytes: [0x28, 0xb5, 0x2f, 0xfd],
    description: 'Facebook Zstandard compressed stream.',
  },
  {
    name: 'POSIX TAR Archive (ustar)',
    extension: 'tar',
    mime: 'application/x-tar',
    category: 'Archive',
    offset: 257,
    bytes: [0x75, 0x73, 0x74, 0x61, 0x72],
    description: 'POSIX tape archive ("ustar" magic at offset 257).',
  },

  // Images
  {
    name: 'PNG Image',
    extension: 'png',
    mime: 'image/png',
    category: 'Image',
    offset: 0,
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    description: 'Portable Network Graphics image.',
  },
  {
    name: 'JPEG Image (JFIF / Exif)',
    extension: 'jpg / jpeg',
    mime: 'image/jpeg',
    category: 'Image',
    offset: 0,
    bytes: [0xff, 0xd8, 0xff],
    description: 'JPEG image stream.',
  },
  {
    name: 'GIF Image (GIF89a / GIF87a)',
    extension: 'gif',
    mime: 'image/gif',
    category: 'Image',
    offset: 0,
    bytes: [0x47, 0x49, 0x46, 0x38],
    description: 'Graphics Interchange Format image.',
  },
  {
    name: 'WebP Image Container',
    extension: 'webp',
    mime: 'image/webp',
    category: 'Image',
    offset: 0,
    bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50],
    description: 'RIFF WebP image container.',
  },
  {
    name: 'Windows Bitmap (BMP)',
    extension: 'bmp',
    mime: 'image/bmp',
    category: 'Image',
    offset: 0,
    bytes: [0x42, 0x4d],
    description: 'Windows Bitmap image ("BM").',
  },
  {
    name: 'Windows Icon (ICO)',
    extension: 'ico',
    mime: 'image/x-icon',
    category: 'Image',
    offset: 0,
    bytes: [0x00, 0x00, 0x01, 0x00],
    description: 'Windows Icon resource format.',
  },
  {
    name: 'TIFF Image (Little-Endian)',
    extension: 'tif / tiff',
    mime: 'image/tiff',
    category: 'Image',
    offset: 0,
    bytes: [0x49, 0x49, 0x2a, 0x00],
    description: 'Tagged Image File Format (Intel byte order).',
  },
  {
    name: 'TIFF Image (Big-Endian)',
    extension: 'tif / tiff',
    mime: 'image/tiff',
    category: 'Image',
    offset: 0,
    bytes: [0x4d, 0x4d, 0x00, 0x2a],
    description: 'Tagged Image File Format (Motorola byte order).',
  },

  // Documents
  {
    name: 'PDF Document',
    extension: 'pdf',
    mime: 'application/pdf',
    category: 'Document',
    offset: 0,
    bytes: [0x25, 0x50, 0x44, 0x46, 0x2d],
    description: 'Adobe Portable Document Format ("%PDF-").',
  },
  {
    name: 'Microsoft Compound File Binary (OLE2 / Legacy DOC, XLS, PPT, MSI)',
    extension: 'doc / xls / ppt / msi',
    mime: 'application/x-ole-storage',
    category: 'Document',
    offset: 0,
    bytes: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
    description: 'OLE2 Compound Document (legacy Office & Windows Installer MSI).',
  },
  {
    name: 'Rich Text Format (RTF)',
    extension: 'rtf',
    mime: 'application/rtf',
    category: 'Document',
    offset: 0,
    bytes: [0x7b, 0x5c, 0x72, 0x74, 0x66, 0x31],
    description: 'Rich Text Format document ("{\\rtf1").',
  },

  // Database & Network Forensics
  {
    name: 'SQLite 3 Database',
    extension: 'sqlite / db',
    mime: 'application/vnd.sqlite3',
    category: 'Database & Network',
    offset: 0,
    bytes: [
      0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33,
      0x00,
    ],
    description: 'SQLite 3 database file ("SQLite format 3\\0").',
  },
  {
    name: 'PCAP Network Packet Capture (Little-Endian)',
    extension: 'pcap',
    mime: 'application/vnd.tcpdump.pcap',
    category: 'Database & Network',
    offset: 0,
    bytes: [0xd4, 0xc3, 0xb2, 0xa1],
    description: 'Libpcap / Wireshark packet capture (microsecond resolution).',
  },
  {
    name: 'PCAP Network Packet Capture (Big-Endian)',
    extension: 'pcap',
    mime: 'application/vnd.tcpdump.pcap',
    category: 'Database & Network',
    offset: 0,
    bytes: [0xa1, 0xb2, 0xc3, 0xd4],
    description: 'Libpcap / Wireshark packet capture (Big-Endian).',
  },
  {
    name: 'PCAPNG Next-Generation Packet Capture',
    extension: 'pcapng',
    mime: 'application/x-pcapng',
    category: 'Database & Network',
    offset: 0,
    bytes: [0x0a, 0x0d, 0x0d, 0x0a],
    description: 'PCAPNG Section Header Block.',
  },
  {
    name: 'Windows Registry Hive (REGF)',
    extension: 'dat / hive',
    mime: 'application/octet-stream',
    category: 'Database & Network',
    offset: 0,
    bytes: [0x72, 0x65, 0x67, 0x66],
    description: 'Windows NT Registry Hive file ("regf").',
  },
  {
    name: 'Windows Event Log (EVTX)',
    extension: 'evtx',
    mime: 'application/x-ms-evtx',
    category: 'Database & Network',
    offset: 0,
    bytes: [0x45, 0x6c, 0x66, 0x46, 0x69, 0x6c, 0x65, 0x00],
    description: 'Windows XML Event Log ("ElfFile\\0").',
  },

  // Crypto & Keys
  {
    name: 'PEM Encoded Certificate / Key Block (-----BEGIN)',
    extension: 'pem / crt / key',
    mime: 'application/x-pem-file',
    category: 'Crypto & Keys',
    offset: 0,
    bytes: [0x2d, 0x2d, 0x2d, 0x2d, 0x2d, 0x42, 0x45, 0x47, 0x49, 0x4e, 0x20],
    description: 'Privacy-Enhanced Mail (PEM) cryptographic block ("-----BEGIN ").',
  },
  {
    name: 'OpenSSH Private Key',
    extension: 'key',
    mime: 'application/x-ssh-key',
    category: 'Crypto & Keys',
    offset: 0,
    bytes: [
      0x6f, 0x70, 0x65, 0x6e, 0x73, 0x73, 0x68, 0x2d, 0x6b, 0x65, 0x79, 0x2d, 0x76, 0x31, 0x00,
    ],
    description: 'Binary OpenSSH private key v1 header.',
  },
  {
    name: 'Java KeyStore (JKS)',
    extension: 'jks / keystore',
    mime: 'application/x-java-keystore',
    category: 'Crypto & Keys',
    offset: 0,
    bytes: [0xfe, 0xed, 0xfe, 0xed],
    description: 'Java KeyStore cryptographic container (FEEDFEED).',
  },

  // Media
  {
    name: 'MP3 Audio (ID3v2 Tag)',
    extension: 'mp3',
    mime: 'audio/mpeg',
    category: 'Media',
    offset: 0,
    bytes: [0x49, 0x44, 0x33],
    description: 'MP3 audio file with ID3v2 metadata header ("ID3").',
  },
  {
    name: 'FLAC Lossless Audio',
    extension: 'flac',
    mime: 'audio/flac',
    category: 'Media',
    offset: 0,
    bytes: [0x66, 0x4c, 0x61, 0x43],
    description: 'Free Lossless Audio Codec ("fLaC").',
  },
  {
    name: 'Ogg Multimedia Container',
    extension: 'ogg / ogv',
    mime: 'application/ogg',
    category: 'Media',
    offset: 0,
    bytes: [0x4f, 0x67, 0x67, 0x53],
    description: 'Ogg Vorbis / Opus / Theora container ("OggS").',
  },
  {
    name: 'WAV Audio Container',
    extension: 'wav',
    mime: 'audio/wav',
    category: 'Media',
    offset: 0,
    bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x41, 0x56, 0x45],
    description: 'RIFF WAVE audio container.',
  },
  {
    name: 'Matroska / WebM Video (EBML)',
    extension: 'mkv / webm',
    mime: 'video/x-matroska',
    category: 'Media',
    offset: 0,
    bytes: [0x1a, 0x45, 0xdf, 0xa3],
    description: 'EBML header for Matroska (.mkv) and WebM video.',
  },
  {
    name: 'MP4 / QuickTime ISO Base Media (ftyp)',
    extension: 'mp4 / mov / m4a',
    mime: 'video/mp4',
    category: 'Media',
    offset: 4,
    bytes: [0x66, 0x74, 0x79, 0x70],
    description: 'ISO Base Media File Format ("ftyp" atom at offset 4).',
  },
];

export function inputToBytes(input: string, inputFormat = 'auto'): Uint8Array {
  const trimmed = input.trim();
  if (!trimmed) return new Uint8Array(0);

  if (inputFormat === 'hex') {
    const clean = trimmed.replace(/0x/gi, '').replace(/\\x/gi, '').replace(/[^0-9a-fA-F]/g, '');
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  if (inputFormat === 'base64') {
    let clean = trimmed.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4 !== 0) clean += '=';
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  if (inputFormat === 'auto') {
    // Check if input looks like clean hex string (at least 8 hex nibbles)
    const strippedHex = trimmed.replace(/0x/gi, '').replace(/\\x/gi, '').replace(/[\s:,-]/g, '');
    if (
      strippedHex.length >= 8 &&
      strippedHex.length % 2 === 0 &&
      /^[0-9a-fA-F]+$/.test(strippedHex)
    ) {
      const out = new Uint8Array(strippedHex.length / 2);
      for (let i = 0; i < out.length; i++) {
        out[i] = parseInt(strippedHex.slice(i * 2, i * 2 + 2), 16);
      }
      return out;
    }
  }

  return new TextEncoder().encode(input);
}

export function matchAtOffset(
  bytes: Uint8Array,
  sig: MagicSignature,
  baseOffset = 0
): boolean {
  const start = baseOffset + sig.offset;
  if (start + sig.bytes.length > bytes.length) return false;
  for (let i = 0; i < sig.bytes.length; i++) {
    const expected = sig.bytes[i];
    if (expected !== null && bytes[start + i] !== expected) {
      return false;
    }
  }
  return true;
}

export function computeShannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const freq = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) {
    freq[bytes[i]]++;
  }
  let entropy = 0;
  const len = bytes.length;
  for (let i = 0; i < 256; i++) {
    if (freq[i] > 0) {
      const p = freq[i] / len;
      entropy -= p * Math.log2(p);
    }
  }
  return Number(entropy.toFixed(4));
}

export function classifyEntropy(entropy: number): {
  level: string;
  assessment: string;
} {
  if (entropy === 0) {
    return { level: 'Empty / Constant', assessment: 'No byte variance detected.' };
  }
  if (entropy < 3.5) {
    return {
      level: 'Low Entropy (Repetitive / Sparse Data)',
      assessment: 'Likely repetitive text, padded binary structures, or simple encoding.',
    };
  }
  if (entropy < 5.3) {
    return {
      level: 'Moderate Entropy (Standard Plaintext / Source Code)',
      assessment: 'Typical of natural language text, JSON, XML, HTML, or Base64/Hex encoded text.',
    };
  }
  if (entropy < 6.8) {
    return {
      level: 'Elevated Entropy (Compiled Native Code / Structured Binary)',
      assessment: 'Typical of compiled machine code (.text sections), ELF/PE binaries, or mixed media.',
    };
  }
  if (entropy < 7.5) {
    return {
      level: 'High Entropy (Compressed / Packed Payload)',
      assessment: 'Strong indicator of compressed archives, UPX-packed binaries, or media streams.',
    };
  }
  return {
    level: 'Maximum Entropy (Encrypted / Compressed / CSPRNG)',
    assessment: 'Near-uniform byte distribution (7.5 - 8.0 bits/byte): encrypted ciphertext, compressed data, or random keys.',
  };
}

export const forensicsOperations: OperationDefinition[] = [
  {
    id: 'detect_file_type',
    name: 'Detect File Type (Magic Bytes & Carve)',
    category: 'Forensics & File Analysis',
    description:
      'Identifies 40+ file formats via magic header signatures and optionally scans the entire buffer for embedded/appended files (binwalk style).',
    badge: 'Client',
    args: [
      {
        name: 'inputFormat',
        label: 'Input Encoding',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Auto-Detect (Hex or Raw UTF-8)', value: 'auto' },
          { label: 'Hexadecimal Bytes', value: 'hex' },
          { label: 'Base64 Payload', value: 'base64' },
          { label: 'Raw Text / Bytes', value: 'raw' },
        ],
      },
      {
        name: 'deepScan',
        label: 'Deep Scan for Embedded Signatures (Carving)',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    execute: (input, args) => {
      const bytes = inputToBytes(input, String(args.inputFormat || 'auto'));
      if (bytes.length === 0) return 'No input bytes to analyze.';

      const headerMatches = MAGIC_SIGNATURES.filter((sig) => matchAtOffset(bytes, sig, 0));

      const embeddedFindings: Array<{
        offsetHex: string;
        offsetDec: number;
        signature: string;
        extension: string;
        category: string;
      }> = [];

      if (args.deepScan) {
        const maxScan = Math.min(bytes.length, 262144); // scan up to 256KB interactively
        for (let offset = 1; offset < maxScan; offset++) {
          for (const sig of MAGIC_SIGNATURES) {
            if (sig.bytes.length >= 4 && matchAtOffset(bytes, sig, offset)) {
              embeddedFindings.push({
                offsetHex: `0x${offset.toString(16).padStart(8, '0')}`,
                offsetDec: offset,
                signature: sig.name,
                extension: sig.extension,
                category: sig.category,
              });
            }
          }
        }
      }

      const first16Hex = Array.from(bytes.subarray(0, 16))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ');
      const first16Ascii = Array.from(bytes.subarray(0, 16))
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join('');

      return JSON.stringify(
        {
          totalBytes: bytes.length,
          headerPreview: {
            hex: first16Hex,
            ascii: first16Ascii,
          },
          primaryFormatMatches:
            headerMatches.length > 0
              ? headerMatches.map((m) => ({
                  format: m.name,
                  extension: m.extension,
                  mimeType: m.mime,
                  category: m.category,
                  description: m.description,
                }))
              : 'No known magic byte header at offset 0x00000000 (Likely plain text or raw data)',
          embeddedSignaturesFound: embeddedFindings.length,
          embeddedArtifacts: embeddedFindings.slice(0, 50),
        },
        null,
        2
      );
    },
  },
  {
    id: 'shannon_entropy',
    name: 'Shannon Entropy & Randomness Analyzer',
    category: 'Forensics & File Analysis',
    description:
      'Computes overall Shannon Entropy (0.000 - 8.000 bits/byte) and block-by-block entropy to detect encrypted, packed, or compressed regions.',
    badge: 'Client',
    args: [
      {
        name: 'inputFormat',
        label: 'Input Encoding',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Auto-Detect (Hex or Raw UTF-8)', value: 'auto' },
          { label: 'Hexadecimal Bytes', value: 'hex' },
          { label: 'Base64 Payload', value: 'base64' },
          { label: 'Raw Text / Bytes', value: 'raw' },
        ],
      },
      {
        name: 'blockSize',
        label: 'Sliding Window Block Size (Bytes)',
        type: 'select',
        defaultValue: '256',
        options: [
          { label: '64 Bytes', value: '64' },
          { label: '256 Bytes', value: '256' },
          { label: '1024 Bytes (1 KB)', value: '1024' },
        ],
      },
    ],
    execute: (input, args) => {
      const bytes = inputToBytes(input, String(args.inputFormat || 'auto'));
      if (bytes.length === 0) return 'No input bytes to analyze.';

      const overallEntropy = computeShannonEntropy(bytes);
      const classification = classifyEntropy(overallEntropy);
      const uniqueBytes = new Set(bytes).size;

      const blockSize = Number(args.blockSize) || 256;
      const blocks: Array<{ offsetHex: string; length: number; entropy: number; bar: string }> = [];
      for (let offset = 0; offset < bytes.length && blocks.length < 32; offset += blockSize) {
        const chunk = bytes.subarray(offset, offset + blockSize);
        const e = computeShannonEntropy(chunk);
        const filled = Math.round((e / 8) * 16);
        blocks.push({
          offsetHex: `0x${offset.toString(16).padStart(6, '0')}`,
          length: chunk.length,
          entropy: e,
          bar: `${'█'.repeat(filled)}${'░'.repeat(16 - filled)}`,
        });
      }

      return JSON.stringify(
        {
          totalBytes: bytes.length,
          uniqueByteValues: `${uniqueBytes} / 256`,
          shannonEntropyBitsPerByte: overallEntropy,
          maxPossibleEntropy: 8.0,
          classification: classification.level,
          forensicAssessment: classification.assessment,
          blockEntropyProfile: blocks,
        },
        null,
        2
      );
    },
  },
  {
    id: 'extract_strings',
    name: 'Extract Strings (ASCII & UTF-16LE)',
    category: 'Forensics & File Analysis',
    description:
      'Extracts human-readable ASCII and UTF-16LE wide strings from binary or hex data with byte offsets and IOC filtering.',
    badge: 'Client',
    args: [
      {
        name: 'minLength',
        label: 'Minimum String Length',
        type: 'number',
        defaultValue: 4,
      },
      {
        name: 'inputFormat',
        label: 'Input Encoding',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Auto-Detect (Hex or Raw)', value: 'auto' },
          { label: 'Hexadecimal Bytes', value: 'hex' },
          { label: 'Base64 Payload', value: 'base64' },
          { label: 'Raw Text / Bytes', value: 'raw' },
        ],
      },
      {
        name: 'showOffsets',
        label: 'Include Hex Byte Offset (0x000010a0)',
        type: 'boolean',
        defaultValue: true,
      },
      {
        name: 'filterType',
        label: 'IOC / Pattern Filter',
        type: 'select',
        defaultValue: 'all',
        options: [
          { label: 'All Printable Strings', value: 'all' },
          { label: 'URLs & Domains Only', value: 'urls' },
          { label: 'IPv4 Addresses Only', value: 'ipv4' },
          { label: 'File & Registry Paths Only', value: 'paths' },
        ],
      },
    ],
    execute: (input, args) => {
      const bytes = inputToBytes(input, String(args.inputFormat || 'auto'));
      const minLen = Math.max(2, Number(args.minLength) || 4);
      const results: Array<{ offset: number; encoding: 'ASCII' | 'UTF-16LE'; text: string }> = [];

      // 1. Extract ASCII printable strings (0x20 - 0x7E)
      let current = '';
      let startOffset = 0;
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        if (b >= 0x20 && b <= 0x7e) {
          if (current.length === 0) startOffset = i;
          current += String.fromCharCode(b);
        } else {
          if (current.length >= minLen) {
            results.push({ offset: startOffset, encoding: 'ASCII', text: current });
          }
          current = '';
        }
      }
      if (current.length >= minLen) {
        results.push({ offset: startOffset, encoding: 'ASCII', text: current });
      }

      // 2. Extract UTF-16LE strings (printable byte followed by 0x00)
      let wideCurrent = '';
      let wideStart = 0;
      for (let i = 0; i + 1 < bytes.length; i += 2) {
        const b0 = bytes[i];
        const b1 = bytes[i + 1];
        if (b0 >= 0x20 && b0 <= 0x7e && b1 === 0x00) {
          if (wideCurrent.length === 0) wideStart = i;
          wideCurrent += String.fromCharCode(b0);
        } else {
          if (wideCurrent.length >= minLen) {
            results.push({ offset: wideStart, encoding: 'UTF-16LE', text: wideCurrent });
          }
          wideCurrent = '';
        }
      }
      if (wideCurrent.length >= minLen) {
        results.push({ offset: wideStart, encoding: 'UTF-16LE', text: wideCurrent });
      }

      const filtered = results.filter((item) => {
        if (args.filterType === 'urls') {
          return /https?:\/\/|[a-zA-Z0-9-]+\.(com|net|org|io|gov|edu|ru|cn|xyz|sh)\b/i.test(
            item.text
          );
        }
        if (args.filterType === 'ipv4') {
          return /\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(item.text);
        }
        if (args.filterType === 'paths') {
          return /[a-zA-Z]:\\|\/(?:usr|bin|etc|var|tmp|home|proc|opt|dev)\//i.test(item.text);
        }
        return true;
      });

      if (filtered.length === 0) {
        return `(No matching strings of length >= ${minLen} found)`;
      }

      return filtered
        .map((r) =>
          args.showOffsets
            ? `0x${r.offset.toString(16).padStart(8, '0')} [${r.encoding}]  ${r.text}`
            : r.text
        )
        .join('\n');
    },
  },
  {
    id: 'byte_frequency_xor',
    name: 'Byte Distribution & Single-Byte XOR Brute-Forcer',
    category: 'Forensics & File Analysis',
    description:
      'Analyzes byte class ratios (nulls, ASCII, control, high-bit) and brute-forces all 255 single-byte XOR keys ranked by English plaintext likelihood.',
    badge: 'Client',
    args: [
      {
        name: 'inputFormat',
        label: 'Input Encoding',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Auto-Detect (Hex or Raw)', value: 'auto' },
          { label: 'Hexadecimal Bytes', value: 'hex' },
          { label: 'Base64 Payload', value: 'base64' },
          { label: 'Raw Text / Bytes', value: 'raw' },
        ],
      },
      {
        name: 'topCandidates',
        label: 'Top XOR Key Candidates to Show',
        type: 'number',
        defaultValue: 5,
      },
    ],
    execute: (input, args) => {
      const bytes = inputToBytes(input, String(args.inputFormat || 'auto'));
      if (bytes.length === 0) return 'No input bytes to analyze.';

      let nullBytes = 0;
      let printableAscii = 0;
      let controlBytes = 0;
      let highBytes = 0;
      const counts = new Uint32Array(256);

      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        counts[b]++;
        if (b === 0x00) nullBytes++;
        else if ((b >= 0x20 && b <= 0x7e) || b === 0x09 || b === 0x0a || b === 0x0d)
          printableAscii++;
        else if (b < 0x20 || b === 0x7f) controlBytes++;
        else highBytes++;
      }

      const topFrequentBytes = Array.from(counts)
        .map((count, byteVal) => ({ byteVal, count }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
        .map((x) => ({
          hex: `0x${x.byteVal.toString(16).padStart(2, '0')}`,
          ascii:
            x.byteVal >= 32 && x.byteVal <= 126 ? String.fromCharCode(x.byteVal) : '(non-print)',
          count: x.count,
          percentage: `${((x.count / bytes.length) * 100).toFixed(1)}%`,
        }));

      // Single-byte XOR brute force scoring
      const sampleLen = Math.min(bytes.length, 512);
      const candidates: Array<{
        keyHex: string;
        keyDec: number;
        score: number;
        preview: string;
      }> = [];

      const commonChars = ' etaoinshrdlucmfwypvbgkjqxzETAOINSHRDLUCMFWYPVBGKJQXZ0123456789.,:-_/';
      for (let key = 1; key < 256; key++) {
        let score = 0;
        let preview = '';
        for (let i = 0; i < sampleLen; i++) {
          const decoded = bytes[i] ^ key;
          const ch = String.fromCharCode(decoded);
          if (commonChars.includes(ch)) score += 3;
          else if (decoded >= 0x20 && decoded <= 0x7e) score += 1;
          else if (decoded === 0x0a || decoded === 0x0d || decoded === 0x09) score += 1;
          else score -= 4;
          if (i < 80) {
            preview += decoded >= 0x20 && decoded <= 0x7e ? ch : '.';
          }
        }
        candidates.push({
          keyHex: `0x${key.toString(16).padStart(2, '0')}`,
          keyDec: key,
          score,
          preview,
        });
      }

      candidates.sort((a, b) => b.score - a.score);
      const limit = Math.min(Math.max(Number(args.topCandidates) || 5, 1), 20);

      return JSON.stringify(
        {
          totalBytes: bytes.length,
          byteClassDistribution: {
            printableAscii: `${printableAscii} (${((printableAscii / bytes.length) * 100).toFixed(1)}%)`,
            nullBytes: `${nullBytes} (${((nullBytes / bytes.length) * 100).toFixed(1)}%)`,
            controlBytes: `${controlBytes} (${((controlBytes / bytes.length) * 100).toFixed(1)}%)`,
            highBitBytes: `${highBytes} (${((highBytes / bytes.length) * 100).toFixed(1)}%)`,
          },
          mostFrequentBytes: topFrequentBytes,
          singleByteXorTopCandidates: candidates.slice(0, limit),
        },
        null,
        2
      );
    },
  },
];
