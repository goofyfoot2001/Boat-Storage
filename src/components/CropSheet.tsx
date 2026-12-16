import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "./Icon";

/** The kept part of the picture, as fractions of its width and height (0–1). */
interface Box { x0: number; y0: number; x1: number; y1: number }

const WHOLE: Box = { x0: 0, y0: 0, x1: 1, y1: 1 };
/** The smallest the kept part can get, so a slip of the finger can't crop it to nothing. */
const MIN = 0.08;
/** Big pictures are scaled down to this before cropping (the saved picture is at most 2000 px anyway). */
const WORK_SIDE = 2400;

/**
 * Crop (and turn) a deck layout picture right after it's chosen, so the boat fills the picture
 * and pins are easy to place. Opens with the empty margins already trimmed away; drag the
 * corners or the box to adjust.
 */
export function CropSheet({ file, onDone, onCancel }: {
  file: Blob;
  onDone: (cropped: Blob) => void;
  onCancel: () => void;
}) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [preview, setPreview] = useState("");
  const [box, setBox] = useState<Box>(WHOLE);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ handle: Handle; start: Box; px: number; py: number } | null>(null);

  // Load the picture into a canvas (scaled down if huge), then trim its margins.
  useEffect(() => {
    let cancelled = false;
    createImageBitmap(file).then(bitmap => {
      if (cancelled) return bitmap.close();
      const scale = Math.min(1, WORK_SIDE / Math.max(bitmap.width, bitmap.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bitmap.width * scale);
      c.height = Math.round(bitmap.height * scale);
      c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
      bitmap.close();
      show(c);
    }, () => setError("That file couldn't be opened as a picture."));
    return () => { cancelled = true; };
  }, [file]);

  function show(c: HTMLCanvasElement) {
    setCanvas(c);
    setPreview(c.toDataURL("image/jpeg", 0.8));
    setBox(trimMargins(c));
  }

  /** Turn the picture a quarter turn clockwise. */
  function rotate() {
    if (!canvas) return;
    const c = document.createElement("canvas");
    c.width = canvas.height;
    c.height = canvas.width;
    const g = c.getContext("2d")!;
    g.translate(c.width, 0);
    g.rotate(Math.PI / 2);
    g.drawImage(canvas, 0, 0);
    show(c);
  }

  function startDrag(handle: Handle, e: ReactPointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { handle, start: box, px: e.clientX, py: e.clientY };
  }

  function moveDrag(e: ReactPointerEvent) {
    const d = drag.current;
    const frame = frameRef.current?.getBoundingClientRect();
    if (!d || !frame) return;
    const dx = (e.clientX - d.px) / frame.width;
    const dy = (e.clientY - d.py) / frame.height;
    setBox(dragBox(d.start, d.handle, dx, dy));
  }

  async function done() {
    if (!canvas) return;
    setSaving(true);
    const sx = Math.round(box.x0 * canvas.width), sy = Math.round(box.y0 * canvas.height);
    const w = Math.max(1, Math.round((box.x1 - box.x0) * canvas.width));
    const h = Math.max(1, Math.round((box.y1 - box.y0) * canvas.height));
    const scale = Math.min(1, 2000 / Math.max(w, h));
    const out = document.createElement("canvas");
    out.width = Math.round(w * scale);
    out.height = Math.round(h * scale);
    const g = out.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(canvas, sx, sy, w, h, 0, 0, out.width, out.height);
    // PNG keeps line drawings crisp; JPEG is far smaller for photos.
    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    out.toBlob(b => (b ? onDone(b) : (setError("Couldn't crop the picture."), setSaving(false))), type, 0.88);
  }

  const pct = (n: number) => `${n * 100}%`;

  return (
    <div className="cropper" role="dialog" aria-modal="true" aria-label="Crop the layout">
      <div className="cropper-head">
        <button type="button" className="btn small" onClick={onCancel}>Cancel</button>
        <strong>Crop the layout</strong>
        <button type="button" className="btn primary small" disabled={!canvas || saving} onClick={done}>
          {saving ? "Saving…" : "Use"}
        </button>
      </div>

      <p className="cropper-hint">Drag the corners close around the boat. The bigger the boat, the easier it is to place pins.</p>

      <div className="cropper-stage">
        {error ? <p className="error">{error}</p> : preview && (
          <div ref={frameRef} className="cropper-frame"
            onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            <img src={preview} alt="" draggable={false} />
            <div className="crop-box" style={{ left: pct(box.x0), top: pct(box.y0), width: pct(box.x1 - box.x0), height: pct(box.y1 - box.y0) }}
              onPointerDown={e => startDrag("move", e)}>
              {(["nw", "ne", "sw", "se"] as const).map(h => (
                <span key={h} className={`crop-handle ${h}`} onPointerDown={e => startDrag(h, e)} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="cropper-tools">
        <button type="button" className="btn small" disabled={!canvas} onClick={() => canvas && setBox(trimMargins(canvas))}>
          <Icon name="layers" size={15} /> Auto-trim
        </button>
        <button type="button" className="btn small" disabled={!canvas} onClick={rotate}>↻ Rotate</button>
        <button type="button" className="btn small" disabled={!canvas} onClick={() => setBox(WHOLE)}>Whole picture</button>
      </div>
    </div>
  );
}

type Handle = "move" | "nw" | "ne" | "sw" | "se";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The box after dragging a corner (or the whole box) by dx, dy (fractions of the picture). */
function dragBox(b: Box, handle: Handle, dx: number, dy: number): Box {
  if (handle === "move") {
    const mx = clamp(dx, -b.x0, 1 - b.x1), my = clamp(dy, -b.y0, 1 - b.y1);
    return { x0: b.x0 + mx, x1: b.x1 + mx, y0: b.y0 + my, y1: b.y1 + my };
  }
  const n = { ...b };
  if (handle.includes("w")) n.x0 = clamp(b.x0 + dx, 0, b.x1 - MIN);
  if (handle.includes("e")) n.x1 = clamp(b.x1 + dx, b.x0 + MIN, 1);
  if (handle.includes("n")) n.y0 = clamp(b.y0 + dy, 0, b.y1 - MIN);
  if (handle.includes("s")) n.y1 = clamp(b.y1 + dy, b.y0 + MIN, 1);
  return n;
}

/**
 * Where the boat is: the area that differs from the background color (taken from the corners),
 * with a little room around it. The whole picture if nothing stands out.
 */
function trimMargins(source: HTMLCanvasElement): Box {
  const scale = Math.min(1, 400 / Math.max(source.width, source.height));
  const w = Math.max(1, Math.round(source.width * scale)), h = Math.max(1, Math.round(source.height * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(source, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  const at = (x: number, y: number) => (y * w + x) * 4;
  // Background: the middle value of the four corners, channel by channel.
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
  const bg = [0, 1, 2].map(ch => corners.map(i => px[i + ch]).sort((a, b) => a - b)[1]);
  const differs = (i: number) =>
    px[i + 3] > 40 && Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]) > 60;

  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!differs(at(x, y))) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0 || (x1 - x0) < w * MIN || (y1 - y0) < h * MIN) return WHOLE;
  const pad = 0.015;
  return {
    x0: clamp(x0 / w - pad, 0, 1), y0: clamp(y0 / h - pad, 0, 1),
    x1: clamp((x1 + 1) / w + pad, 0, 1), y1: clamp((y1 + 1) / h + pad, 0, 1),
  };
}
