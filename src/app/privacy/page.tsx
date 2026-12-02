import { EVENT_CONFIG } from "@/config/event";

export default function PrivacyPage() {
  return (
    <div className="bg-paper min-h-screen py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="font-mono text-xs uppercase tracking-widest text-forest">
          {EVENT_CONFIG.name} · PRIVACY NOTICE
        </div>
        <h1 className="font-serif text-4xl text-forest">Privacy Policy</h1>
        <div className="space-y-4 text-charcoal leading-relaxed">
          <p>
            {EVENT_CONFIG.organizer.full} collects participant information
            solely to administer, verify, and evaluate submissions for{" "}
            {EVENT_CONFIG.name}.
          </p>
          <p>
            <strong>Private Contact Data:</strong> Email addresses, phone
            numbers, and institutional roll numbers are never published in the
            public showcase or exposed to anonymous visitors.
          </p>
          <p>
            <strong>Public Showcase Consent:</strong> Only submissions that are
            approved by event administrators and explicitly granted{" "}
            <em>Public Showcase Consent</em> by the participant appear in the
            public gallery.
          </p>
          <p>
            <strong>File Storage:</strong> Uploaded prototype images and
            supporting documents are stored in private, access-controlled
            storage and served only via short-lived signed URLs after
            authorization checks.
          </p>
        </div>
      </div>
    </div>
  );
}
