import { ListingPage } from "@/components/ListingPage";
import { ProjectCard } from "@/components/PeopleCards";
import { PROJECTS_PAGE } from "@/content/pages";
import { getPublishedProjects } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Student projects", "Projects built by DeboSkills students, with the technologies used and links to the code or a live demo.", "/projects");

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();
  return <ListingPage copy={PROJECTS_PAGE} heading="Student projects" cards={projects.map((p) => <ProjectCard key={p.id} project={p} />)} />;
}
