/** Admin screens are interactive and need JS anyway, so a streaming skeleton is fine here (the public site deliberately has none). */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-10 w-64" />
      <div className="skeleton mt-6 h-4 w-full max-w-xl" />
      <div className="skeleton mt-10 h-64 w-full" />
    </div>
  );
}
