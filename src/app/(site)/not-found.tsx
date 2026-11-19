import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="hero bg-forest text-ondark on-dark">
      <div className="container-x flex min-h-[70svh] flex-col items-start justify-center py-20">
        <h1 className="display text-5xl sm:text-7xl">That page is not here.</h1>
        <p className="mt-5 max-w-xl text-lg text-muted">The link may be old, or the program may no longer be published. These pages will get you back on track.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/programs">Browse programs</ButtonLink>
          <ButtonLink href="/" variant="secondary">Back to home</ButtonLink>
        </div>
      </div>
    </div>
  );
}
