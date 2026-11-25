import Image from "next/image";
import { mediaUrl } from "@/lib/admin/media";

type Media = { path: string; alt: string };

/**
 * Choose one image from the media library (radio buttons, so it works without JavaScript). `value` is the path already chosen;
 * it is always listed even when it is older than the newest images the picker loads, so saving never silently clears it.
 */
export function ImagePicker({ name, legend, hint, value, media, error }: { name: string; legend: string; hint?: string; value: string; media: Media[]; error?: string }) {
  const list = value && !media.some((m) => m.path === value) ? [{ path: value, alt: "Current image" }, ...media] : media;
  return (
    <fieldset aria-invalid={error ? true : undefined}>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <label className="flex min-h-11 items-center gap-3 rounded-[var(--radius)] border border-line p-3 font-semibold has-[:checked]:border-2 has-[:checked]:border-brand-text">
          <input type="radio" name={name} value="" defaultChecked={!value} className="size-5 accent-[var(--brand)]" />No image
        </label>
        {list.map((m) => (
          <label key={m.path} className="block rounded-[var(--radius)] border border-line p-3 has-[:checked]:border-2 has-[:checked]:border-brand-text">
            <span className="flex items-center gap-3 font-semibold"><input type="radio" name={name} value={m.path} defaultChecked={value === m.path} className="size-5 shrink-0 accent-[var(--brand)]" /><span className="line-clamp-2 text-sm">{m.alt}</span></span>
            <Image src={mediaUrl(m.path)} alt="" width={240} height={135} className="mt-3 aspect-video w-full rounded-[var(--radius-sm)] object-cover" />
          </label>
        ))}
      </div>
      {error && <p className="mt-2 text-sm font-medium text-error">{error}</p>}
    </fieldset>
  );
}
