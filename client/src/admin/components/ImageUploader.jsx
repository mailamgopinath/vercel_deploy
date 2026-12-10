// Choose, preview, remove and replace pictures.
//   existing = addresses already saved      files = new files chosen now
import React, { useEffect, useId, useState } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

function fileProblem(file) {
  if (!TYPES.includes(file.type) || !/\.(jpe?g|png|webp)$/i.test(file.name)) return `${file.name}: only JPG, PNG and WebP are allowed.`;
  if (file.size > MAX_SIZE) return `${file.name}: pictures must be 5 MB or smaller.`;
  return null;
}

export default function ImageUploader({ label, existing = [], onExistingChange, files, onFilesChange, max = 5, error }) {
  const id = useId();
  const [problem, setProblem] = useState("");
  const [dragging, setDragging] = useState(false);
  const [previews, setPreviews] = useState([]);

  // Temporary addresses so new files can be previewed.
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const single = max === 1;
  const count = existing.length + files.length;
  const full = !single && count >= max;

  function add(list) {
    const chosen = [...list];
    const good = chosen.filter((file) => !fileProblem(file));
    const messages = chosen.map(fileProblem).filter(Boolean);

    if (single) {
      if (good.length) onFilesChange([good[0]]);
    } else {
      const room = Math.max(0, max - count);
      if (good.length > room) messages.push(`You can add ${max} pictures at most.`);
      onFilesChange([...files, ...good.slice(0, room)]);
    }
    setProblem(messages.join(" "));
  }

  function replace(index, isNew, file) {
    const message = fileProblem(file);
    setProblem(message || "");
    if (message) return;
    if (isNew) {
      onFilesChange(files.map((f, i) => (i === index ? file : f)));
    } else if (single) {
      onFilesChange([file]);
    } else {
      onExistingChange(existing.filter((_, i) => i !== index));
      onFilesChange([...files, file]);
    }
  }

  function remove(index, isNew) {
    setProblem("");
    if (isNew) onFilesChange(files.filter((_, i) => i !== index));
    else onExistingChange(existing.filter((_, i) => i !== index));
  }

  function tile(src, index, isNew) {
    const canRemove = isNew || Boolean(onExistingChange);
    return (
      <figure key={src} className="adm-thumb">
        <img src={src} alt={`Picture ${index + 1}`} />
        <figcaption>
          <label title="Replace picture">
            <RefreshCw size={14} aria-hidden="true" />
            <span className="adm-sr">Replace picture</span>
            <input
              type="file"
              className="adm-sr"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => { if (e.target.files[0]) replace(index, isNew, e.target.files[0]); e.target.value = ""; }}
            />
          </label>
          {canRemove && (
            <button type="button" title="Remove picture" aria-label="Remove picture" onClick={() => remove(index, isNew)}>
              <Trash2 size={14} />
            </button>
          )}
        </figcaption>
      </figure>
    );
  }

  const message = problem || error;
  // In single mode a new file takes the place of the saved one.
  const showExisting = !single || files.length === 0;

  return (
    <div className={`adm-field ${message ? "invalid" : ""}`}>
      <span className="adm-label">{label}</span>

      {count > 0 && (
        <div className="adm-thumbs">
          {showExisting && existing.map((src, i) => tile(src, i, false))}
          {previews.map((src, i) => tile(src, i, true))}
        </div>
      )}

      {!full && (
        <label
          htmlFor={id}
          className={`adm-dropzone ${dragging ? "dragging" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
        >
          <ImagePlus size={22} aria-hidden="true" />
          <strong>{single && count ? "Choose a different picture" : "Click to upload or drag and drop"}</strong>
          <span>JPG, PNG or WebP, up to 5 MB{single ? "" : ` each (${max} pictures at most)`}</span>
          <input
            id={id}
            type="file"
            className="adm-sr"
            accept=".jpg,.jpeg,.png,.webp"
            multiple={!single}
            onChange={(e) => { add(e.target.files); e.target.value = ""; }}
          />
        </label>
      )}
      {message && <p className="adm-field-error" role="alert">{message}</p>}
    </div>
  );
}
