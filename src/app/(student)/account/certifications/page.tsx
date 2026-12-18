import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cover, chipClass, tileClass } from "@/components/bento/Tiles";
import { getEnrollments, type OwnedCert } from "@/components/student/data";
import { Empty, Title, day, textLink } from "@/components/student/parts";
import { paragraphs } from "@/lib/format";

export const metadata: Metadata = { title: "My certifications" };

function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="border-t border-line">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">{title}</summary>
      <div className="space-y-3 pb-4 text-sm leading-relaxed text-muted">{children}</div>
    </details>
  );
}
const prose = (text: string) => paragraphs(text).map((t, i) => <p key={i} className="whitespace-pre-line">{t}</p>);
const out = (href: string, label: string) => href && <a href={href} target="_blank" rel="noopener noreferrer" className={textLink}>{label}<span className="sr-only"> (opens in a new tab)</span></a>;

function Card({ owned }: { owned: OwnedCert }) {
  const c = owned.cert;
  if (!c) return (
    <li className={`${tileClass} p-5`}>
      <h2 className="text-lg font-bold">A certification you own</h2>
      <p className="mt-1 text-sm text-muted">Added {day(owned.createdAt)}. It is no longer listed, so its details cannot be shown here. Contact us if you need anything from it.</p>
    </li>
  );
  const got = ([[c.prepAvailable, "Preparation"], [c.examGuidance, "Exam guidance"], [c.examFeeIncluded, "Exam fee included"], [c.practiceTests, "Practice tests"]] as const).filter(([on]) => on).map(([, l]) => l);
  const facts = ([["Exam code", c.examCode], ["Duration", c.examDuration], ["Format", c.examFormat], ["Validity", c.validity]] as const).filter(([, v]) => v);
  return (
    <li className={`${tileClass} p-3`}>
      <Cover path={c.bannerPath || c.badgePath} sizes="(min-width:1024px) 480px, 92vw" className="h-28 rounded-[var(--radius)]" />
      <div className="px-2 pb-1 pt-4">
        <h2 className="display text-2xl">{c.name}</h2>
        <p className="mt-1 text-sm text-muted">{c.provider && `${c.provider.name}. `}Yours since {day(owned.createdAt)}.</p>
        {got.length > 0 && <ul aria-label="What you got" className="mt-3 flex flex-wrap gap-1.5">{got.map((g) => <li key={g} className={`${chipClass} !border-brand-text !text-brand-text`}>{g}</li>)}</ul>}
        {facts.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        )}
        <div className="mt-3">
          {c.trainingDetails && <More title="Your preparation">{prose(c.trainingDetails)}</More>}
          {c.studyResources && <More title="Study resources">{prose(c.studyResources)}</More>}
          {c.skills.length > 0 && <More title="Skills covered"><ul className="list-disc space-y-1 pl-5">{c.skills.map((s) => <li key={s}>{s}</li>)}</ul></More>}
          {c.examDomains.length > 0 && <More title="Exam domains"><ul className="list-disc space-y-1 pl-5">{c.examDomains.map((s) => <li key={s}>{s}</li>)}</ul></More>}
        </div>
        {(c.officialUrl || c.docsUrl) && <p className="flex flex-wrap gap-x-5 border-t border-line">{out(c.officialUrl, "Official certification page")}{out(c.docsUrl, "Official documentation")}</p>}
      </div>
    </li>
  );
}

export default async function MyCertificationsPage() {
  const { certs } = await getEnrollments();
  return (
    <>
      <Title lead="Certification preparation you own, with everything that came with it.">Certifications</Title>
      {certs.length
        ? <ul className="grid items-start gap-4 lg:grid-cols-2">{certs.map((c) => <Card key={c.id} owned={c} />)}</ul>
        : <Empty title="No certifications yet" body="When you get a certification, its preparation, study resources and official links appear here." href="/certifications" action="Browse certifications" />}
    </>
  );
}
