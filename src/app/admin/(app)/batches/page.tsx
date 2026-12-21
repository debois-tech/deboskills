import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { BATCH_LABEL, type BatchStatus } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { setBatchRegistration } from "../catalog-actions";

export const metadata = { title: "Batches" };
type Row = { id: string; code: string; start_date: string | null; status: BatchStatus; registration_open: boolean; is_published: boolean; seats_available: number | null; programs: { title: string } | null };

export default async function BatchesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; program?: string }> }) {
  await requireRole(ACCESS.batches);
  const { saved, error, program = "" } = await searchParams;
  const programId = isUuid(program) ? program : "";
  const supabase = await serverClient();
  let q = supabase.from("batches").select("id, code, start_date, status, registration_open, is_published, seats_available, programs(title)").order("start_date", { ascending: false, nullsFirst: true });
  if (programId) q = q.eq("program_id", programId);
  const [{ data }, programs] = await Promise.all([q, supabase.from("programs").select("id, title").order("title")]);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <AdminTitle title="Batches" lead="Each program can have many batches. Open or close registration here without touching the status."
        actions={<Link href={`/admin/batches/new${programId ? `?program=${programId}` : ""}`} className={adminButton}>New batch</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div><label htmlFor="program" className={adminLabel}>Program</label>
          <select id="program" name="program" defaultValue={programId} className={adminField}><option value="">All programs</option>{(programs.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>

      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">No batches yet.</p> : (
        <TableWrap label="Batches">
          <table className="w-full min-w-[820px] text-[15px]">
            <thead><tr><th className={th}>Batch</th><th className={th}>Program</th><th className={th}>Starts</th><th className={th}>Status</th><th className={th}>Registration</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className={td}><p className="font-semibold">{b.code || "Unnamed batch"}</p>{!b.is_published && <Pill>Hidden</Pill>}</td>
                  <td className={td}>{b.programs?.title ?? <span className="text-muted">Program removed</span>}</td>
                  <td className={td}>{b.start_date ? formatDate(b.start_date) : <span className="text-muted">To be announced</span>}</td>
                  <td className={td}>{BATCH_LABEL[b.status]}{b.seats_available != null && <span className="text-muted">, {b.seats_available} seats</span>}</td>
                  <td className={td}><Pill tone={b.registration_open ? "good" : "plain"}>{b.registration_open ? "Open" : "Closed"}</Pill></td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/batches/${b.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {b.code || "batch"}</span></Link>
                      <form action={setBatchRegistration}>
                        <input type="hidden" name="id" value={b.id} /><input type="hidden" name="open" value={b.registration_open ? "0" : "1"} />
                        <button type="submit" className={adminButtonQuiet}>{b.registration_open ? "Close" : "Open"} registration<span className="sr-only"> for {b.code || "batch"}</span></button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <div className="h-16" />
    </>
  );
}
