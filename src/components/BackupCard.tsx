import { useRef, useState } from "react";
import * as store from "../data/store";
import { isNativeApp } from "../lib/edition";
import { plural } from "../lib/format";
import { clearSharedFiles, shareFromPhone } from "../lib/nativeFiles";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

const LAST_BACKUP_KEY = "bsm-last-backup";

function lastBackup() {
  try { return Number(localStorage.getItem(LAST_BACKUP_KEY)) || undefined; } catch { return undefined; }
}

/**
 * The Play Store app keeps boats only on the phone, so uninstalling the app (or a lost phone)
 * would lose them. A backup is one file with every boat, photo and document, to keep somewhere
 * else (Google Drive, email, a computer) and restore on this or a new phone.
 */
export function BackupCard({ hasBoats, onRestored }: { hasBoats: boolean; onRestored: () => void }) {
  const [open, setOpen] = useState(false);
  const saved = lastBackup();
  return (
    <>
      <button className="card crew-link offline-link" onClick={() => setOpen(true)}>
        <span className={`thumb deck-thumb${saved ? " saved" : ""}`}><Icon name="download" size={20} /></span>
        <span className="card-text">
          <h3>Backup</h3>
          <p>{saved ? `Last backup ${new Date(saved).toLocaleDateString()}` : hasBoats ? "Not backed up yet" : "Restore boats from a backup file"}</p>
        </span>
        <Icon name="chevron-right" size={18} color="var(--muted)" />
      </button>
      {open && <BackupSheet hasBoats={hasBoats} onRestored={onRestored} onClose={() => setOpen(false)} />}
    </>
  );
}

function BackupSheet({ hasBoats, onRestored, onClose }: { hasBoats: boolean; onRestored: () => void; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "saving" | "restoring">("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save() {
    setBusy("saving"); setError(""); setMessage("");
    try {
      await clearSharedFiles();
      const { zip, summary } = await store.makeBackup();
      const name = `Boat Storage backup ${new Date().toISOString().slice(0, 10)}.zip`;
      if (isNativeApp) await shareFromPhone(name, zip, "Save your boat backup");
      else {
        const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
      try { localStorage.setItem(LAST_BACKUP_KEY, String(Date.now())); } catch { /* storage blocked */ }
      const files = summary.files === 1 ? "1 photo or document" : `${summary.files} photos and documents`;
      setMessage(`Backup made: ${plural(summary.boats, "boat")} and ${files}.`);
    } catch (err) {
      // Closing the share sheet without choosing anything isn't a failure.
      if (!/cancel/i.test(String(err))) setError("Couldn't make the backup. Please try again.");
    }
    setBusy("");
  }

  async function restore(file: File | undefined) {
    if (!file) return;
    setBusy("restoring"); setError(""); setMessage("");
    try {
      const { boats } = await store.restoreBackup(file, "local");
      setMessage(`Restored ${plural(boats, "boat")}.`);
      onRestored();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't restore that backup.");
    }
    setBusy("");
  }

  return (
    <Sheet title="Backup" onClose={onClose}>
      <div className="form">
        <p>
          Your boats are kept only on this phone. If the app is uninstalled or the phone is lost, they're gone,
          so save a backup now and then and keep it somewhere else: Google Drive, email it to yourself, or a computer.
        </p>
        {hasBoats && (
          <button className="btn primary block" disabled={!!busy} onClick={save}>
            <Icon name="share" size={17} /> {busy === "saving" ? "Making backup…" : "Save a backup"}
          </button>
        )}
        <button className="btn block" disabled={!!busy} onClick={() => fileRef.current?.click()}>
          <Icon name="download" size={17} /> {busy === "restoring" ? "Restoring…" : "Restore from a backup"}
        </button>
        <small className="field-hint">
          Restoring adds the boats in the backup to this phone. A boat that's already here is replaced by the copy in the backup.
        </small>
        <input ref={fileRef} type="file" accept=".zip,application/zip" hidden
          onChange={e => { restore(e.target.files?.[0]); e.target.value = ""; }} />
        {message && <p className="hint"><Icon name="check" size={14} /> {message}</p>}
        {error && <p className="error">{error}</p>}
      </div>
    </Sheet>
  );
}
