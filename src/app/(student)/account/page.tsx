import type { Metadata } from "next";
import { TileGrid } from "@/components/bento/Tiles";
import { getEnrollments, getStudent, getTickets } from "@/components/student/data";
import { Block, Courses, Empty, Tickets, Title } from "@/components/student/parts";
import { getPublishedCertifications, getPublishedEvents, getPublishedPrograms } from "@/lib/data/public";
import { getMe } from "@/lib/student/me";
import { certItem, eventItem, programItem, splitForYou } from "@/lib/student/items";
import { noticeKind } from "@/lib/student/notices";

export const metadata: Metadata = { title: "Home" };

export default async function AccountHome() {
  const user = await getStudent();
  const [{ courses, certs }, tickets, me, programs, events, certifications] = await Promise.all([
    getEnrollments(), getTickets(), getMe(), getPublishedPrograms(), getPublishedEvents(), getPublishedCertifications(),
  ]);
  const going = courses.filter((c) => !c.total || c.done < c.total).slice(0, 3);
  const upcoming = tickets.filter((t) => t.upcoming).slice(0, 3);
  const owned = new Set([...(me.signedIn ? [...me.programIds, ...me.certificationIds, ...Object.keys(me.tickets)] : []), ...certs.map((c) => c.cert?.id)]);
  const open = [
    ...programs.map(programItem),
    ...events.filter((e) => !e.startsAt || noticeKind(e.startsAt, e.endsAt)).map(eventItem),
    ...certifications.map(certItem),
  ].filter((i) => !owned.has(i.id));
  const forYou = splitForYou(open, me.signedIn ? me.interestIds : []).forYou.slice(0, 3);
  const first = user.fullName.trim().split(/\s+/)[0];

  return (
    <>
      <Title>{first ? `Hi ${first}` : "Hi"}</Title>
      <Block title="Continue learning" href={courses.length ? "/account/courses" : undefined} link="All courses">
        {going.length ? <Courses items={going} />
          : courses.length ? <Empty as="h3" title="You have finished every course" body="Nice work. Pick the next one when you are ready." href="/programs" action="Browse programs" />
          : <Empty as="h3" title="No courses yet" body="Programs you enroll in show up here, with your progress." href="/programs" action="Browse programs" />}
      </Block>
      <Block title="Coming up" href={tickets.length ? "/account/events" : undefined} link="All events">
        {upcoming.length ? <Tickets items={upcoming} />
          : <Empty as="h3" title="No events booked" body="When you save a seat at a webinar or workshop, the date and your ticket appear here." href="/events" action="See events" />}
      </Block>
      {forYou.length > 0 && <Block title="Recommended for you"><TileGrid items={forYou} /></Block>}
    </>
  );
}
