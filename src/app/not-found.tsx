import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-paper min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full border border-ink bg-mint p-8 text-center space-y-4">
        <div className="font-mono text-xs uppercase tracking-widest text-forest">
          404 — NOT FOUND
        </div>
        <h1 className="font-serif text-3xl text-forest">
          Page or Innovation Not Found
        </h1>
        <p className="text-sm text-charcoal">
          The requested page does not exist or is not publicly visible.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-block border border-ink bg-lime px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
