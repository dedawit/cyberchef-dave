import { OperationCategory, OperationDefinition, PresetRecipe } from '../types/engine';
import { encodingOperations } from './operations/encoding';
import { cryptoOperations } from './operations/crypto';
import { forensicsOperations } from './operations/forensics';
import { textOperations } from './operations/text';

export const ALL_OPERATIONS: OperationDefinition[] = [
  ...encodingOperations,
  ...cryptoOperations,
  ...forensicsOperations,
  ...textOperations,
];

export const OPERATION_MAP = new Map<string, OperationDefinition>(
  ALL_OPERATIONS.map((op) => [op.id, op])
);

export const CATEGORIES: OperationCategory[] = [
  'Data Encodings',
  'Cryptography & Hashes',
  'Ciphers & Compression',
  'Forensics & File Analysis',
  'Code & Data Formats',
  'Text & Extractors',
];

export const PRESET_RECIPES: PresetRecipe[] = [
  {
    id: 'forensics-polyglot-carve',
    name: 'Forensics: PNG Header + Hidden Embedded ZIP Carve',
    description:
      'Detects a PNG image header at offset 0x00 and carves a hidden PKZIP archive embedded inside the binary stream.',
    sampleInput:
      '89 50 4e 47 0d 0a 1a 0a 00 00 00 0d 49 48 44 52 43 79 62 65 72 43 68 65 66 2d 44 61 76 65 50 4b 03 04 14 00 00 00 08 00 73 65 63 72 65 74 2e 74 78 74',
    steps: [
      {
        operationId: 'detect_file_type',
        args: { inputFormat: 'hex', deepScan: true },
      },
    ],
  },
  {
    id: 'forensics-xor-bruteforce',
    name: 'Forensics: Single-Byte XOR Key Brute-Forcer',
    description:
      'Automatically tests all 255 single-byte XOR keys against an obfuscated hex payload and ranks English plaintext matches.',
    sampleInput:
      '01 3b 20 27 30 01 2a 27 24 6f 06 23 34 27 62 04 2d 30 27 2c 31 2b 21 31',
    steps: [
      {
        operationId: 'byte_frequency_xor',
        args: { inputFormat: 'hex', topCandidates: 5 },
      },
    ],
  },
  {
    id: 'multi-layer-decode',
    name: 'Multi-Layer Payload Unpack (Hex -> Base64 -> JSON)',
    description: 'Demonstrates the Step-by-Step Inspector unpacking a hex-wrapped Base64 JSON payload.',
    sampleInput:
      '65 79 4a 68 5a 32 56 75 64 43 49 36 49 6b 4e 35 59 6d 56 79 51 32 68 6c 5a 69 31 45 59 58 5a 6c 49 6a 77 69 63 33 52 68 64 48 56 7a 49 6a 6f 69 62 32 35 73 61 57 35 6c 49 69 77 69 62 47 56 32 5a 57 77 69 4f 6a 6c 39',
    steps: [
      { operationId: 'from_hex' },
      { operationId: 'from_base64' },
      { operationId: 'json_format', args: { mode: '2', sortKeys: true } },
    ],
  },
  {
    id: 'jwt-audit',
    name: 'JWT Security Token Inspector',
    description: 'Decodes a JSON Web Token and checks issued/expiration claims.',
    sampleInput:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImRhdmUta2V5LTAxIn0.eyJzdWIiOiJ1c2VyXzkwMDEiLCJuYW1lIjoiRGF2ZSBTZWN1cml0eSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTczMjA5OTIwMCwiZXhwIjoxOTg5OTUyMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    steps: [{ operationId: 'jwt_decode', args: { section: 'full' } }],
  },
  {
    id: 'aes-roundtrip',
    name: 'Node.js AES-256-GCM Encrypt -> Decrypt Roundtrip',
    description: 'Encrypts plaintext with authenticated AES-256-GCM on Node.js and immediately verifies decryption.',
    sampleInput: 'Confidential SOC Incident #4821: C2 beacon detected on 10.24.8.19:8443',
    steps: [
      {
        operationId: 'aes_encrypt',
        args: {
          mode: 'aes-256-gcm',
          key: 'incident-response-master-key',
          keyEncoding: 'utf8',
          outputEncoding: 'base64',
        },
      },
      {
        operationId: 'aes_decrypt',
        args: {
          mode: 'aes-256-gcm',
          key: 'incident-response-master-key',
          keyEncoding: 'utf8',
          outputEncoding: 'base64',
        },
      },
    ],
  },
];
