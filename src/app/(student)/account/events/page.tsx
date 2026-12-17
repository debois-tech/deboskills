import type { Metadata } from "next";
import { getTickets } from "@/components/student/data";
import { Block, Empty, Tickets, Title } from "@/components/student/parts";

export const metadata: Metadata = { title: "My events" };

export default async function MyEventsPage() {
  const tickets = (await getTickets()).filter((t) => !t.cancelled);
  const upcoming = tickets.filter((t) => t.upcoming), past = tickets.filter((t) => !t.upcoming).reverse();
  return (
    <>
      <Title lead="Your tickets. Open one for the QR code and, for online events, the join link.">Events</Title>
      <Block title="Upcoming">
        {upcoming.length ? <Tickets items={upcoming} />
          : <Empty as="h3" title="No events booked" body="Save a seat at a webinar or workshop and your ticket appears here." href="/events" action="See events" />}
      </Block>
      <Block title="Past">
        {past.length ? <Tickets items={past} /> : <p className="text-sm text-muted">Events you have been to will be listed here.</p>}
      </Block>
    </>
  );
}
