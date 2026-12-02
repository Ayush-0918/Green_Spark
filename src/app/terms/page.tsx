import { EVENT_CONFIG } from "@/config/event";

export default function TermsPage() {
  return (
    <div className="bg-paper min-h-screen py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="font-mono text-xs uppercase tracking-widest text-forest">
          {EVENT_CONFIG.name} · TERMS
        </div>
        <h1 className="font-serif text-4xl text-forest">
          Terms of Participation
        </h1>
        <div className="space-y-4 text-charcoal leading-relaxed">
          <p>
            By submitting an innovation to {EVENT_CONFIG.name}, you affirm that
            the concept, documentation, and prototype visuals are your original
            work and do not violate third-party intellectual property rights.
          </p>
          <p>
            All submissions must be finalized before{" "}
            {EVENT_CONFIG.dates.deadlineDisplay}. Late or incomplete entries
            cannot be accepted by the server.
          </p>
          <p>
            Evaluations are conducted by the appointed judging panel, and
            official results are published only after formal administrative
            confirmation.
          </p>
        </div>
      </div>
    </div>
  );
}
