export function MissingConvexUrl() {
  return (
    <main className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-xl font-semibold tracking-tight">Connect a Convex deployment</h1>
      <p className="mt-2 text-fg-2">
        <code className="md">VITE_CONVEX_URL</code> is not set, so the dashboard has no backend to talk to.
      </p>
      <pre className="card mt-4 overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed">
        {`# local development\nnpx convex dev      # writes VITE_CONVEX_URL to .env.local\nnpm run dev\n\n# production (Vercel)\nnpx convex deploy   # prints the .convex.cloud URL\n# then set VITE_CONVEX_URL in the Vercel project and redeploy`}
      </pre>
    </main>
  );
}
