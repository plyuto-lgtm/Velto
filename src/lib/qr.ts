import QRCode from "qrcode";

/** Server-only: returns an SVG string for the given text. */
export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", errorCorrectionLevel: "M", margin: 0 });
}
