// Handing files to the phone in the Play Store app, where a web page's usual tricks (opening a
// blob link in a new tab, <a download>) don't work. The file is written to the app's cache folder,
// then given to Android: opened in the phone's own viewer, or offered through the share sheet.
import { Directory, Filesystem } from "@capacitor/filesystem";

/** Writes in pieces so a big backup never has to exist as one huge text string. */
const CHUNK = 3 * 1024 * 1024;

function toBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** A safe file name (keeps the real name readable for the app that receives it). */
const cleanName = (name: string) => name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").slice(0, 120) || "file";

/** Save to the app's cache folder; returns the file's address on the phone. */
async function writeCacheFile(name: string, data: Blob | Uint8Array) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());
  const path = `shared/${Date.now()}/${cleanName(name)}`;
  await Filesystem.writeFile({ path, directory: Directory.Cache, data: toBase64(bytes.subarray(0, CHUNK)), recursive: true });
  for (let at = CHUNK; at < bytes.length; at += CHUNK) {
    await Filesystem.appendFile({ path, directory: Directory.Cache, data: toBase64(bytes.subarray(at, at + CHUNK)) });
  }
  return (await Filesystem.getUri({ path, directory: Directory.Cache })).uri;
}

/** Open a document in the phone's own viewer (PDF reader, Word, Sheets…). */
export async function openOnPhone(name: string, blob: Blob, mimeType: string | null) {
  const { FileOpener } = await import("@capawesome-team/capacitor-file-opener");
  const path = await writeCacheFile(name, blob);
  await FileOpener.openFile({ path, mimeType: mimeType || blob.type || undefined });
}

/** Offer a file through the share sheet (save to Drive or Files, email it, …). */
export async function shareFromPhone(name: string, data: Uint8Array, title: string) {
  const { Share } = await import("@capacitor/share");
  const uri = await writeCacheFile(name, data);
  await Share.share({ title, files: [uri], dialogTitle: title });
}

/** Clear out files handed over earlier (they're copies; the originals stay in the app). */
export async function clearSharedFiles() {
  await Filesystem.rmdir({ path: "shared", directory: Directory.Cache, recursive: true }).catch(() => {});
}
