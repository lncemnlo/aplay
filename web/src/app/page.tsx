import { JobBoard } from '@/components/job-board';

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Aplay</h1>
        <p className="text-muted">
          Every job you&apos;re eyeing, and where each application stands.
        </p>
      </header>
      <JobBoard />
    </main>
  );
}
