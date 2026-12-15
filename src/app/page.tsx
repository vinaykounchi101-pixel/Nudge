import { APP_NAME } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-medium tracking-widest text-neutral-500 uppercase">
        Foundation Ready
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">
        {APP_NAME}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-neutral-600">
        Engineering foundation initialized. Application features will be built
        phase-by-phase per the approved roadmap.
      </p>
    </main>
  );
}
