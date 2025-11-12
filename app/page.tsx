export default function Home() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-4xl flex-col items-start justify-center gap-6 px-6 py-16">
      <p className="text-sm uppercase tracking-[0.35em] text-neutral-500">
        Welcome
      </p>
      <h1 className="text-4xl font-semibold text-neutral-50 sm:text-5xl">
        Welcome to Pech
      </h1>
      <p className="max-w-2xl text-lg text-neutral-400">
        Explore a minimal, production-ready Next.js foundation that blends
        Tailwind styling with real-time 3D capabilities powered by React Three
        Fiber. Use the navigation above to jump into the Schikane scene and
        start building.
      </p>
    </section>
  );
}
