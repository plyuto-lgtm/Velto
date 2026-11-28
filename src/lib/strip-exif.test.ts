import { describe, expect, it } from "vitest";

import { sniffImage, stripMetadata } from "./strip-exif";

const seg = (marker: number, payload: number[]) => [
  0xff,
  marker,
  (payload.length + 2) >> 8,
  (payload.length + 2) & 0xff,
  ...payload,
];
const GPS = [...Buffer.from("Exif\0\0GPS-LISBOA")];

function jpeg(): Uint8Array {
  return Uint8Array.from([
    0xff,
    0xd8,
    ...seg(0xe0, [...Buffer.from("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, GPS),
    ...seg(0xfe, [...Buffer.from("comment")]),
    ...seg(0xdb, [0, 1, 2, 3]),
    0xff,
    0xda,
    0x00,
    0x02,
    0x11,
    0x22,
    0xff,
    0xd9,
  ]);
}

function pngChunk(type: string, data: number[]) {
  const len = data.length;
  return [len >>> 24, (len >> 16) & 255, (len >> 8) & 255, len & 255, ...Buffer.from(type), ...data, 0, 0, 0, 0];
}
function png(): Uint8Array {
  return Uint8Array.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...pngChunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    ...pngChunk("tEXt", [...Buffer.from("GPS\0LISBOA")]),
    ...pngChunk("IDAT", [1, 2, 3]),
    ...pngChunk("IEND", []),
  ]);
}

const text = (b: Uint8Array) => Buffer.from(b).toString("latin1");

describe("stripMetadata", () => {
  it("removes EXIF and comments from JPEG, keeps image data", () => {
    const { mime, bytes } = stripMetadata(jpeg());
    expect(mime).toBe("image/jpeg");
    expect(text(bytes)).not.toContain("GPS");
    expect(text(bytes)).not.toContain("comment");
    expect(text(bytes)).toContain("JFIF");
    expect(Array.from(bytes.slice(-4))).toEqual([0x11, 0x22, 0xff, 0xd9]);
  });
  it("removes text chunks from PNG", () => {
    const { bytes } = stripMetadata(png());
    expect(text(bytes)).not.toContain("LISBOA");
    expect(text(bytes)).toContain("IDAT");
  });
  it("rejects other formats", () => {
    expect(sniffImage(Uint8Array.from([0x47, 0x49, 0x46]))).toBeNull();
    expect(() => stripMetadata(Uint8Array.from([1, 2, 3, 4]))).toThrow("unsupported_image");
  });
});
