"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { SceneRuntime } from "@/lib/scene/scene-runtime";
import { readHeroProgress, stageFor } from "@/lib/scene/morph-model";

const DESKTOP = "(min-width: 761px) and (hover: hover) and (pointer: fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * Hero story controller. Every visitor with JavaScript gets the stage captions following scroll;
 * only eligible desktop visitors get the lazy WebGL scene (the photo hero stays otherwise).
 */
export function PortfolioScene() {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<SceneRuntime | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const node = host.current;
    const slot = document.querySelector<HTMLElement>("[data-scene-slot]");
    const hero = slot?.closest<HTMLElement>(".cinema-hero");
    if (!node || !slot || !hero) { runtime.current?.attach(null); return; }

    let cancelled = false, frame = 0;
    const desktop = matchMedia(DESKTOP);
    const reduced = matchMedia(REDUCED);
    const sceneOff = new URLSearchParams(location.search).get("scene") === "off";

    const updateStage = () => {
      frame = 0;
      const stage = stageFor(readHeroProgress(hero));
      if (hero.dataset.sceneStage !== stage) hero.dataset.sceneStage = stage;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(updateStage); };
    updateStage();
    addEventListener("scroll", onScroll, { passive: true });

    let observer: IntersectionObserver | undefined;
    const sync = () => {
      observer?.disconnect();
      const eligible = desktop.matches && !reduced.matches && !sceneOff;
      if (!eligible) { runtime.current?.attach(null); hero.dataset.sceneReady = "false"; return; }
      if (runtime.current) { runtime.current.attach(slot); return; }
      // The scene loads only after HTML, layout and the photo hero are already visible.
      observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer?.disconnect();
        void import("@/lib/scene/scene-runtime").then((module) => {
          if (cancelled || !slot.isConnected || !(desktop.matches && !reduced.matches)) return;
          runtime.current ??= module.createScene(node);
          runtime.current.attach(slot);
        }).catch(() => { node.dataset.quality = "STATIC"; });
      });
      observer.observe(slot);
    };
    sync();
    desktop.addEventListener("change", sync);
    reduced.addEventListener("change", sync);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      removeEventListener("scroll", onScroll);
      desktop.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      runtime.current?.attach(null);
    };
  }, [pathname]);

  useEffect(() => () => { runtime.current?.dispose(); runtime.current = null; }, []);
  return <div ref={host} className="scene-runtime" aria-hidden="true" data-quality="STATIC"/>;
}
