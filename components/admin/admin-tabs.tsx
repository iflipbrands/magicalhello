"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const tabs = [
  { id: "orders", label: "Orders" },
  { id: "costs", label: "Costs" },
  { id: "santa", label: "Santa" },
  { id: "setup", label: "Setup" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function AdminTabs({
  orders,
  costs,
  santa,
  setup,
}: {
  orders: ReactNode;
  costs: ReactNode;
  santa: ReactNode;
  setup: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("orders");
  const panels = { orders, costs, santa, setup };

  return (
    <div className="mt-8">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Admin sections">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold",
                selected ? "bg-pine text-cream" : "bg-paper text-ink ring-1 ring-ink/10",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="mt-4" role="tabpanel">
        {panels[tab]}
      </div>
    </div>
  );
}
