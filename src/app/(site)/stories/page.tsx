import { ListingPage } from "@/components/ListingPage";
import { StoryCard } from "@/components/PeopleCards";
import { STORIES_PAGE } from "@/content/pages";
import { getPublishedStories } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Student stories", "What students say about learning at DeboSkills: written and video stories, with the program and batch they joined.", "/stories"); }

export default async function StoriesPage() {
  const stories = await getPublishedStories();
  return <ListingPage copy={STORIES_PAGE} heading="Student stories" cards={stories.map((s) => <StoryCard key={s.id} story={s} />)} />;
}
