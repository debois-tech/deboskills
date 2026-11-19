"use client";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="hero bg-forest text-ondark on-dark">
      <div className="container-x flex min-h-[60svh] flex-col items-start justify-center py-20" role="alert">
        <h1 className="display text-4xl sm:text-6xl">Something went wrong on our side.</h1>
        <p className="mt-5 max-w-xl text-lg text-muted">The page could not load. Try again, and if it keeps happening, contact the team.</p>
        <button type="button" onClick={reset} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-glow px-6 py-3 font-semibold text-forest hover:bg-glow-hi">Try again</button>
      </div>
    </div>
  );
}
