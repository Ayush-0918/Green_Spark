"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, ExternalLink, X } from "lucide-react";

const emptySubscribe = () => () => {};

function detectInAppBrowser(): string | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent || "";
  if (/WhatsApp/i.test(ua)) return "WhatsApp";
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
  if (/Telegram/i.test(ua)) return "Telegram";
  return null;
}

/**
 * Gentle, dismissible banner for in-app browsers (WhatsApp/Instagram/Facebook/Telegram)
 * where file pickers can sometimes misbehave, offering one-tap link copy.
 */
export function InAppBrowserBanner() {
  const appName = useSyncExternalStore(
    emptySubscribe,
    detectInAppBrowser,
    () => null
  );
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!appName || dismissed) return null;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in some WebViews
    }
  }

  return (
    <div
      role="region"
      aria-label="In-app browser notice"
      className="border-b border-ink bg-lime/80 px-4 py-3 text-ink"
    >
      <div className="mx-auto max-w-4xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
          <ExternalLink className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            You opened this link inside <strong>{appName}</strong>. For smooth
            photo &amp; document uploads, open this page in{" "}
            <strong>Chrome or Safari</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyUrl}
            className="inline-flex min-h-[44px] items-center gap-1.5 border border-ink bg-paper px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss browser notice"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-ink bg-paper text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
