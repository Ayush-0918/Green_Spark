"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-paper min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full border border-ink bg-mint p-8 text-center space-y-4">
        <div className="font-mono text-xs uppercase tracking-widest text-forest">
          APPLICATION ERROR
        </div>
        <h1 className="font-serif text-3xl text-forest">
          Something went wrong
        </h1>
        <p className="text-sm text-charcoal">
          {error.message || "An unexpected error occurred."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="border border-ink bg-lime px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
