"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-ink border-y border-ink">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        const buttonId = `faq-button-${item.id}`;

        return (
          <div key={item.id} className="bg-paper">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 py-5 px-2 text-left transition-colors hover:bg-mint/70"
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-mono text-xs text-forest">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-serif text-lg sm:text-xl text-ink">
                    {item.question}
                  </span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-ink transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-2 pb-6 pl-10 text-sm sm:text-base text-charcoal leading-relaxed max-w-[65ch]"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
