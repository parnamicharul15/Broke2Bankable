/**
 * Zero-dependency pure TypeScript QR Code SVG Generator (ISO/IEC 18004 Byte Mode, V1–V4, EC Level L).
 * Produces real, smartphone-scannable SVG path matrices for Campus Beta Posters.
 */

// GF(256) log/antilog tables with primitive polynomial 0x11d
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
let x = 1;
for (let i = 0; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// Single-block EC Level L specs for Versions 1 to 4
const VERSION_SPECS = [
  { version: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] as number[] },
  { version: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
];

function encodeByteMode(text: string): { codewords: Uint8Array; spec: (typeof VERSION_SPECS)[number] } {
  const rawBytes = new TextEncoder().encode(text);
  const spec =
    VERSION_SPECS.find((s) => rawBytes.length + 2 <= s.dataBytes) ||
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const payload = rawBytes.slice(0, spec.dataBytes - 2);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);

  const maxBits = spec.dataBytes * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    bytes.push(v);
  }
  const pads = [0xec, 0x11];
  let pi = 0;
  while (bytes.length < spec.dataBytes) {
    bytes.push(pads[pi % 2]);
    pi++;
  }

  const data = new Uint8Array(bytes);
  const ec = rsEncode(data, spec.ecBytes);
  const codewords = new Uint8Array(data.length + ec.length);
  codewords.set(data);
  codewords.set(ec, data.length);
  return { codewords, spec };
}

export function buildQrMatrix(text: string): boolean[][] {
  const { codewords, spec } = encodeByteMode(text);
  const n = spec.size;
  const grid: Array<Array<boolean | null>> = Array.from({ length: n }, () =>
    Array(n).fill(null)
  );
  const reserved: boolean[][] = Array.from({ length: n }, () =>
    Array(n).fill(false)
  );

  const setModule = (r: number, c: number, val: boolean, lock = true) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val;
    if (lock) reserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = inBox && (r === 0 || r === 6 || c === 0 || c === 6);
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, onBorder || inCenter, true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment pattern for V2–V4
  if (spec.align.length >= 2) {
    const center = spec.align[1];
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dark =
          Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setModule(center + r, center + c, dark, true);
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0, true);
    setModule(i, 6, i % 2 === 0, true);
  }

  // Dark module
  setModule(n - 8, 8, true, true);

  // Reserve format info strips
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Data bits placement (zig-zag upward/downward)
  const bitStream: number[] = [];
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i--) bitStream.push((byte >> i) & 1);
  }

  let bitIdx = 0;
  let up = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (!reserved[r][c]) {
          const rawBit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          // Apply mask pattern 0: (r + c) % 2 === 0
          const masked = ((r + c) % 2 === 0 ? rawBit ^ 1 : rawBit) === 1;
          grid[r][c] = masked;
        }
      }
    }
    up = !up;
  }

  // Format information for EC Level L (01) + Mask 0 (000) -> precomputed BCH 0x77c4
  const formatBits = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = ((formatBits >> i) & 1) === 1;
    // Vertical around top-left
    if (i < 6) grid[i][8] = bit;
    else if (i < 8) grid[i + 1][8] = bit;
    else grid[n - 15 + i][8] = bit;
    // Horizontal around top-left
    if (i < 8) grid[8][n - 1 - i] = bit;
    else if (i < 9) grid[8][15 - i] = bit;
    else grid[8][14 - i] = bit;
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}

export function qrToSvgPath(text: string): { path: string; size: number } {
  const matrix = buildQrMatrix(text);
  const n = matrix.length;
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        d += `M${c},${r}h1v1h-1z`;
      }
    }
  }
  return { path: d, size: n };
}
