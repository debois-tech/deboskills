"use client";
import Image from "next/image";
import { useState } from "react";
import { uploadImage } from "@/app/admin/(app)/media/actions";
import { MAX_MEDIA_BYTES, mediaUrl } from "@/lib/admin/media";

type Media = { path: string; alt: string };

const tile = "flex min-h-11 flex-col gap-3 rounded-[var(--radius)] border border-line p-3 has-[:checked]:border-brand-text has-[:checked]:ring-1 has-[:checked]:ring-brand-text";

/**
 * Choose one image: upload a new one right here, or pick one already in the media library. `value` is the path already chosen;
 * it is always listed even when it is older than the newest images the picker loads, so saving never silently clears it.
 */
export function ImagePicker({ name, legend, hint, value, media, error }: { name: string; legend: string; hint?: string; value: string; media: Media[]; error?: string }) {
  const [picked, setPicked] = useState(value);
  const [added, setAdded] = useState<Media[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const list = [...added, ...media.filter((m) => !added.some((a) => a.path === m.path))];
  if (value && !list.some((m) => m.path === value)) list.unshift({ path: value, alt: "Current image" });

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) return setProblem("That image is over 2 MB. Choose a smaller one.");
    setBusy(true);
    setProblem("");
    const fd = new FormData();
    fd.set("file", file);
    const res = await uploadImage(fd).catch(() => ({ error: "The image could not be uploaded. Check your connection and try again." }));
    setBusy(false);
    if ("error" in res) return setProblem(res.error);
    setAdded((a) => [res, ...a]);
    setPicked(res.path);
  }

  return (
    <fieldset aria-invalid={error ? true : undefined}>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={`grid min-h-28 cursor-pointer place-content-center justify-items-center gap-1 rounded-[var(--radius)] border border-dashed border-line-strong p-4 text-center transition-colors hover:border-brand-text hover:bg-wash has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-text ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 text-brand-text" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          <span className="font-semibold">{busy ? "Uploading…" : "Upload an image"}</span>
          <span className="text-sm text-muted">PNG, JPEG or WebP, up to 2 MB</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => upload(e.currentTarget)} className="sr-only" />
        </label>
        <label className={`${tile} justify-center`}>
          <span className="flex items-center gap-3 font-semibold"><input type="radio" name={name} value="" checked={!picked} onChange={() => setPicked("")} className="size-5 accent-[var(--brand)]" />No image</span>
        </label>
        {list.map((m) => (
          <label key={m.path} className={tile}>
            <Image src={mediaUrl(m.path)} alt="" width={240} height={135} className="aspect-video w-full rounded-[var(--radius-sm)] object-cover" />
            <span className="flex items-center gap-3 font-semibold"><input type="radio" name={name} value={m.path} checked={picked === m.path} onChange={() => setPicked(m.path)} className="size-5 shrink-0 accent-[var(--brand)]" /><span className="line-clamp-2 text-sm">{m.alt}</span></span>
          </label>
        ))}
      </div>
      <p role="alert" className="text-sm font-medium text-error [&:not(:empty)]:mt-2">{problem || error}</p>
    </fieldset>
  );
}
