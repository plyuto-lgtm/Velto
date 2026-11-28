// Removes metadata (EXIF, GPS, XMP, comments) from uploaded photos (CLAUDE.md rule 3).
// JPEG: drops APP1..APP15 and COM segments, keeps APP0 (JFIF) and image data.
// PNG: drops tEXt, zTXt, iTXt, eXIf and tIME chunks.
// Other formats are rejected by the caller.

export type ImageMime = "image/jpeg" | "image/png";

export function sniffImage(bytes: Uint8Array): ImageMime | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((b, i) => bytes[i] === b)) return "image/png";
  return null;
}

function stripJpeg(src: Uint8Array): Uint8Array {
  const out: number[] = [0xff, 0xd8];
  let i = 2;
  while (i + 4 <= src.length) {
    if (src[i] !== 0xff) throw new Error("invalid_image");
    const marker = src[i + 1]!;
    // Start of scan: the rest is entropy-coded image data, copy as is.
    if (marker === 0xda) {
      for (let j = i; j < src.length; j++) out.push(src[j]!);
      return Uint8Array.from(out);
    }
    const len = (src[i + 2]! << 8) | src[i + 3]!;
    if (len < 2 || i + 2 + len > src.length) throw new Error("invalid_image");
    const isAppN = marker >= 0xe1 && marker <= 0xef;
    const isComment = marker === 0xfe;
    if (!isAppN && !isComment) for (let j = i; j < i + 2 + len; j++) out.push(src[j]!);
    i += 2 + len;
  }
  throw new Error("invalid_image");
}

const DROP_PNG = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);

function stripPng(src: Uint8Array): Uint8Array {
  const chunks: Uint8Array[] = [src.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= src.length) {
    const len = ((src[i]! << 24) | (src[i + 1]! << 16) | (src[i + 2]! << 8) | src[i + 3]!) >>> 0;
    const type = String.fromCharCode(src[i + 4]!, src[i + 5]!, src[i + 6]!, src[i + 7]!);
    const end = i + 12 + len;
    if (end > src.length) throw new Error("invalid_image");
    if (!DROP_PNG.has(type)) chunks.push(src.subarray(i, end));
    i = end;
    if (type === "IEND") break;
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

export function stripMetadata(bytes: Uint8Array): { mime: ImageMime; bytes: Uint8Array } {
  const mime = sniffImage(bytes);
  if (mime === "image/jpeg") return { mime, bytes: stripJpeg(bytes) };
  if (mime === "image/png") return { mime, bytes: stripPng(bytes) };
  throw new Error("unsupported_image");
}
