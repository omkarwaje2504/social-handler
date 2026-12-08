"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// Thin bar at the top of the window from the moment an in-app link is clicked until the new page
// arrives. Gives feedback immediately, even before the loading skeleton shows.
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  // The page the click left from; the bar runs until the address changes (including redirects).
  const here = `${pathname}?${search}`;
  const [from, setFrom] = useState<string | null>(null);
  const [seen, setSeen] = useState(here);
  if (seen !== here) { setSeen(here); setFrom(null); } // page changed: done (React's "adjust state on change" pattern)
  const busy = from === here;

  useEffect(() => {
    // No defaultPrevented check: next/link cancels the browser navigation itself and routes in-app.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setFrom(`${location.pathname}?${new URLSearchParams(location.search)}`);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Safety net: never leave the bar running if a navigation is cancelled.
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setFrom(null), 15000);
    return () => clearTimeout(t);
  }, [busy]);

  return <div className={`nav-progress${busy ? " on" : ""}`} aria-hidden="true" />;
}
