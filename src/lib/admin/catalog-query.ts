import "server-only";
import { serverClient } from "@/lib/supabase/server";

/** Choices for the admin forms. Read as the signed-in admin; Row Level Security decides what they may see. */
export async function programFormChoices() {
  const supabase = await serverClient();
  const [cats, certs] = await Promise.all([
    supabase.from("program_categories").select("id, name").order("position").order("name"),
    supabase.from("certifications").select("id, slug, name, certification_providers(name)").order("name"),
  ]);
  return {
    categories: (cats.data ?? []) as { id: string; name: string }[],
    certifications: ((certs.data ?? []) as unknown as { id: string; slug: string; name: string; certification_providers: { name: string } | null }[])
      .map((c) => ({ id: c.id, slug: c.slug, name: c.name, provider: c.certification_providers?.name ?? "" })),
  };
}

export async function certificationFormChoices() {
  const supabase = await serverClient();
  const [cats, provs] = await Promise.all([
    supabase.from("program_categories").select("id, name").order("position").order("name"),
    supabase.from("certification_providers").select("id, name").order("position").order("name"),
  ]);
  return { categories: (cats.data ?? []) as { id: string; name: string }[], providers: (provs.data ?? []) as { id: string; name: string }[] };
}

/** Programs and batches to link a mentor, story or project to. Read as the signed-in admin. */
export async function linkChoices(withBatches = false) {
  const supabase = await serverClient();
  const [programs, batches] = await Promise.all([
    supabase.from("programs").select("id, title").order("title"),
    withBatches ? supabase.from("batches").select("id, code, program_id, programs(title)").order("code") : Promise.resolve({ data: [] }),
  ]);
  return {
    programs: (programs.data ?? []) as { id: string; title: string }[],
    batches: ((batches.data ?? []) as unknown as { id: string; code: string; program_id: string; programs: { title: string } | null }[])
      .map((b) => ({ id: b.id, label: `${b.programs?.title ?? "Program"}: ${b.code || "batch"}` })),
  };
}
