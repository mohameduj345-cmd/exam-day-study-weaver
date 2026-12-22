// The diary is stored encrypted with a key made from the user's code,
// so without the code the saved text cannot be read.

export type Entries = Record<string, string>;

export interface Sealed {
  salt: string;
  iv: string;
  data: string;
}

/** A decoration the user placed on a page; x and y are percentages of the page. */
export interface Sticker {
  id: string;
  emoji: string;
  x: number;
  y: number;
}

/** What the user added to decorate one page. */
export interface PageDecor {
  /** Nature scene at the top of the page; "" for none. */
  scene: string;
  stickers: Sticker[];
}

export type Decor = Record<string, PageDecor>;

export interface OpenDiary {
  key: CryptoKey;
  salt: string;
  entries: Entries;
  decor: Decor;
}

export const MIN_CODE_LENGTH = 4;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

async function deriveKey(code: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(code),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 150_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Starts a diary (or re-locks one with a new code). */
export async function createDiary(
  code: string,
  entries: Entries = {},
  decor: Decor = {},
): Promise<OpenDiary> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  return { key: await deriveKey(code, saltBytes), salt: toBase64(saltBytes), entries, decor };
}

export async function sealDiary(diary: OpenDiary): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    diary.key,
    new TextEncoder().encode(JSON.stringify({ v: 2, entries: diary.entries, decor: diary.decor })),
  );
  return { salt: diary.salt, iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

/** Returns null when the code is wrong. */
export async function openDiary(code: string, sealed: Sealed): Promise<OpenDiary | null> {
  try {
    const key = await deriveKey(code, fromBase64(sealed.salt));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(sealed.iv) },
      key,
      fromBase64(sealed.data),
    );
    const saved = JSON.parse(new TextDecoder().decode(plain)) as
      | Entries
      | { v: 2; entries: Entries; decor?: Decor };
    // Diaries saved before decorations existed hold the entries alone.
    if (typeof saved["v"] === "number" && typeof saved["entries"] === "object") {
      const packed = saved as { entries: Entries; decor?: Decor };
      return { key, salt: sealed.salt, entries: packed.entries, decor: packed.decor ?? {} };
    }
    return { key, salt: sealed.salt, entries: saved as Entries, decor: {} };
  } catch {
    return null;
  }
}
