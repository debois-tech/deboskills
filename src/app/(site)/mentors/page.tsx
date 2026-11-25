import { ListingPage } from "@/components/ListingPage";
import { MentorCard } from "@/components/PeopleCards";
import { MENTORS_PAGE } from "@/content/pages";
import { getPublishedMentors } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Mentors", "The mentors and instructors behind DeboSkills programs: their expertise, experience and the programs they teach.", "/mentors");

export default async function MentorsPage() {
  const mentors = await getPublishedMentors();
  return <ListingPage copy={MENTORS_PAGE} heading="Mentors" cards={mentors.map((m) => <MentorCard key={m.id} mentor={m} />)} />;
}
