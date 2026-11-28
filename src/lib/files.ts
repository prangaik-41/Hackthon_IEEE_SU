import "server-only";

export const MIME_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/zip": "zip",
};

/** Checks the file's leading "magic bytes" match its declared MIME type. */
export function signatureMatches(mime: string, bytes: Uint8Array): boolean {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (mime) {
    case "application/pdf":
      return starts(0x25, 0x50, 0x44, 0x46); // %PDF
    case "image/png":
      return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/jpeg":
      return starts(0xff, 0xd8, 0xff);
    case "image/webp":
      return starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/zip":
      return starts(0x50, 0x4b, 0x03, 0x04);
    case "application/vnd.ms-powerpoint":
    case "application/msword":
      return starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
    default:
      return false;
  }
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.\- ()]+/g, "_").slice(0, 120) || "file";
}

/** Reads the first bytes of a stored object through a short-lived signed URL. */
export async function readObjectHead(signedUrl: string, length = 16): Promise<Uint8Array | null> {
  try {
    const res = await fetch(signedUrl, { headers: { Range: `bytes=0-${length - 1}` }, cache: "no-store" });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer()).slice(0, length);
  } catch {
    return null;
  }
}
