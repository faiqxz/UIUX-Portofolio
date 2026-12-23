import { useCallback, useEffect, useState } from "react";
import { PROJECTS } from "./content.ts";

/** The address decides what is open: "#work" opens a panel, "#work/yappy" a project on top of it.
    So every state can be linked to, and the browser's back button closes what was opened last. */

export const PANEL_IDS = ["about", "work", "skills", "experience", "recognition", "contact"] as const;
export type PanelId = (typeof PANEL_IDS)[number];

export interface Route {
  panel: PanelId | null;
  project: string | null;
}

const HOME: Route = { panel: null, project: null };
/** Section links of the previous version of the site. */
const OLD: Record<string, PanelId> = { organizations: "experience", launch: "contact" };

function read(): Route {
  if (typeof window === "undefined") return HOME;
  const [p, slug] = decodeURIComponent(window.location.hash.slice(1)).split("/");
  const panel = PANEL_IDS.find(id => id === p) ?? OLD[p] ?? null;
  const project = panel === "work" && PROJECTS.some(x => x.slug === slug) ? slug : null;
  return panel ? { panel, project } : HOME;
}

const depth = (r: Route) => (r.panel ? 1 : 0) + (r.project ? 1 : 0);
const url = (r: Route) => window.location.pathname + window.location.search + (r.panel ? `#${r.panel}${r.project ? `/${r.project}` : ""}` : "");

export function useRoute() {
  const [route, setRoute] = useState(read);

  useEffect(() => {
    const sync = () => setRoute(read());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const go = useCallback((next: Route) => {
    // going deeper adds a step to the history, moving sideways replaces the current one
    if (depth(next) > depth(read())) window.history.pushState({ opened: true }, "", url(next));
    else window.history.replaceState(window.history.state, "", url(next));
    setRoute(next);
  }, []);

  const open = useCallback((panel: PanelId, project: string | null = null) => go({ panel, project }), [go]);

  const close = useCallback(() => {
    const now = read();
    if (window.history.state?.opened) window.history.back();
    else go(now.project ? { panel: now.panel, project: null } : HOME);
  }, [go]);

  /** Previous / next project. */
  const step = useCallback(
    (by: number) => {
      const i = PROJECTS.findIndex(p => p.slug === read().project);
      if (i >= 0) go({ panel: "work", project: PROJECTS[(i + by + PROJECTS.length) % PROJECTS.length].slug });
    },
    [go]
  );

  return { route, open, close, step };
}
