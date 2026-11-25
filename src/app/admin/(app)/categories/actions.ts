"use server";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { slugify } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const back: (kind: "saved" | "error", msg?: string) => never = (kind, msg) => goto("/admin/categories", kind, msg);

/** Create (no id) or rename/reorder (with id) a category. The web address (slug) is made from the name on create and never changes after. */
export async function saveCategory(fd: FormData) {
  const admin = await requireRole(ACCESS.categories);
  const id = str(fd, "id", 40), name = str(fd, "name", 80), position = Math.max(0, Math.min(999, Number(str(fd, "position", 4)) || 0));
  if (!name) back("error", "Give the category a name.");
  const supabase = await serverClient();
  if (id) {
    if (!isUuid(id)) back("error", "That category could not be found.");
    const { data, error } = await supabase.from("program_categories").update({ name, position }).eq("id", id).select("id");
    if (error || !data?.length) back("error", "The category could not be saved.");
  } else {
    const slug = slugify(name);
    if (!slug) back("error", "Use letters or numbers in the name.");
    const { error } = await supabase.from("program_categories").insert({ name, slug, position });
    if (error) back("error", error.code === "23505" ? "A category with that name already exists." : "The category could not be saved.");
  }
  await logActivity(admin, id ? "category.update" : "category.create", "category", id, name);
  refreshPublic();
  back("saved");
}

export async function deleteCategory(fd: FormData) {
  const admin = await requireRole(ACCESS.categories);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) back("error", "That category could not be found.");
  const { error } = await (await serverClient()).from("program_categories").delete().eq("id", id);
  if (error) back("error", "The category could not be deleted.");
  await logActivity(admin, "category.delete", "category", id);
  refreshPublic();
  back("saved");
}
