/**
 * HeroFilm: background video for the Home hero.
 *  - a still poster paints immediately; no clip is requested until the hero is on screen
 *  - only one clip downloads at a time. The next file starts when the visible clip
 *    has finished downloading and is about to end, and only while the hero is on screen
 *  - two stacked <video> layers crossfade between clips (no flash)
 *  - skips clips that fail to load; shows `fallback` if motion is reduced or all clips fail
 *  - pauses when the hero leaves the screen or the browser tab is hidden, and drops any
 *    clip that has not finished downloading so it stops using the connection
 * Clips live in /public/hero/ (manicure.mp4, polish.mp4, care.mp4, finish.mp4).
 * Styling: src/styles/site-redesign.css -> "1. HOME HERO"
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

export const heroFilms = {
  manicure: "/hero/manicure.mp4",
  care: "/hero/care.mp4",
  finish: "/hero/finish.mp4",
  polish: "/hero/polish.mp4",
} as const;

export const homeReel = [
  heroFilms.manicure,
  heroFilms.polish,
  heroFilms.care,
  heroFilms.finish,
];

const FADE_MS = 900;
const PRELOAD_AHEAD_SECONDS = 4;

function fullyBuffered(video: HTMLVideoElement) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return false;
  const ranges = video.buffered;
  if (ranges.length === 0) return false;
  return ranges.end(ranges.length - 1) >= video.duration - 0.35;
}

function ensureSrc(node: HTMLVideoElement, url: string, priority: "high" | "low") {
  node.setAttribute("fetchpriority", priority);
  if (node.getAttribute("src") === url) return;
  node.preload = "auto";
  node.src = url;
}

function clearSrc(node: HTMLVideoElement) {
  if (!node.getAttribute("src")) return;
  node.pause();
  node.preload = "none";
  node.removeAttribute("src");
  node.load();
}

/**
 * A silent film for a hero. Plays the clips in order with a soft crossfade
 * (two stacked videos, so there is no blank flash between clips).
 * The poster shows at once. Clip files wait until the hero is on screen,
 * and the next clip is not requested until the current file has downloaded.
 */
export function HeroFilm({
  sources,
  fallback = null,
  poster,
  className = "",
}: {
  sources: string[];
  fallback?: ReactNode;
  poster?: string;
  className?: string;
}) {
  const n = sources.length;
  const many = n > 1;

  const [reduce, setReduce] = useState(false);
  const [failed, setFailed] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  const [posterReady, setPosterReady] = useState(!poster);
  const [front, setFront] = useState<0 | 1>(0);
  const [slots, setSlots] = useState<[number, number]>([0, many ? 1 : 0]);
  // The hidden layer may fetch the following clip only after the visible one is fully downloaded.
  const [backLive, setBackLive] = useState(false);
  const [framed, setFramed] = useState<[boolean, boolean]>([false, false]);

  const frontRef = useRef<0 | 1>(0);
  const onScreenRef = useRef(false);
  const refs = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const posterRef = useRef<HTMLImageElement | null>(null);
  const errors = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const active = onScreen && tabVisible && posterReady;

  useEffect(() => {
    frontRef.current = front;
  }, [front]);
  useEffect(() => {
    onScreenRef.current = onScreen;
  }, [onScreen]);

  useEffect(() => {
    const el = posterRef.current;
    if (el?.complete && el.naturalWidth > 0) setPosterReady(true);
  }, [poster]);

  // Don't let a slow poster hold the film back forever. It still gets a head start.
  useEffect(() => {
    if (posterReady || !poster) return;
    const id = window.setTimeout(() => setPosterReady(true), 1200);
    return () => window.clearTimeout(id);
  }, [poster, posterReady]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const hero = posterRef.current?.closest(".hero-stage") ?? refs.current[0]?.closest(".hero-stage");
    if (!hero) return;

    const onHide = () => setTabVisible(!document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(hero);
    document.addEventListener("visibilitychange", onHide);
    onHide();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      window.clearTimeout(timer.current);
    };
  }, [reduce, failed]);

  // Drop the queued clip when the hero is not the thing the visitor is looking at.
  useEffect(() => {
    if (!active) setBackLive(false);
  }, [active]);

  // Give the next clip time to buffer before the current one ends.
  useEffect(() => {
    if (!active || reduce || failed || !many) return;
    const video = refs.current[front];
    if (!video) return;
    const check = () => {
      // Ignore a clip we have already moved on from. Its "ended" event would
      // otherwise queue the clip after next while the new one is still starting.
      if (frontRef.current !== front) return;
      const current = refs.current[front];
      if (!current || current.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
      const remaining = current.duration - current.currentTime;
      if (current.ended || remaining <= PRELOAD_AHEAD_SECONDS) setBackLive(true);
    };
    video.addEventListener("progress", check);
    video.addEventListener("loadeddata", check);
    video.addEventListener("canplaythrough", check);
    video.addEventListener("timeupdate", check);
    video.addEventListener("ended", check);
    check();
    return () => {
      video.removeEventListener("progress", check);
      video.removeEventListener("loadeddata", check);
      video.removeEventListener("canplaythrough", check);
      video.removeEventListener("timeupdate", check);
      video.removeEventListener("ended", check);
    };
  }, [active, front, slots, reduce, failed, many]);

  // Assign at most one new download. A clip that is already complete can keep its
  // frame (so the crossfade and a return visit stay instant) without using the network.
  useEffect(() => {
    if (reduce || failed || n === 0) return;
    const frontLayer = front;
    const backLayer = (frontLayer ^ 1) as 0 | 1;
    const frontNode = refs.current[frontLayer];
    const backNode = refs.current[backLayer];

    if (frontNode) {
      const url = sources[slots[frontLayer]];
      if (active) {
        ensureSrc(frontNode, url, "high");
        if (frontNode.paused) frontNode.play().catch(() => {});
      } else {
        frontNode.pause();
        if (!fullyBuffered(frontNode)) dropClip(frontLayer, frontNode);
      }
    }

    if (backNode && many) {
      const url = sources[slots[backLayer]];
      const same = backNode.getAttribute("src") === url;
      if (active && backLive) {
        ensureSrc(backNode, url, "low");
        if (frontLayer !== backLayer) backNode.pause();
      } else if (same && fullyBuffered(backNode)) {
        backNode.pause();
      } else {
        dropClip(backLayer, backNode);
      }
    }
  }, [active, front, slots, backLive, reduce, failed, n, many, sources]);

  function dropClip(layer: 0 | 1, node: HTMLVideoElement) {
    if (!node.getAttribute("src")) return;
    clearSrc(node);
    setFramed((current) => {
      if (!current[layer]) return current;
      const next: [boolean, boolean] = [current[0], current[1]];
      next[layer] = false;
      return next;
    });
  }

  function markFramed(layer: 0 | 1) {
    setFramed((current) => {
      if (current[layer]) return current;
      const next: [boolean, boolean] = [current[0], current[1]];
      next[layer] = true;
      return next;
    });
  }

  function advance() {
    if (!many) return;
    const from = frontRef.current;
    const to = (from ^ 1) as 0 | 1;
    const incoming = refs.current[to];
    if (!incoming || incoming.readyState < 2) {
      setBackLive(true);
      incoming?.addEventListener(
        "canplay",
        () => {
          if (frontRef.current === from) advance();
        },
        { once: true },
      );
      return;
    }
    incoming.currentTime = 0;
    if (onScreenRef.current && !document.hidden) incoming.play().catch(() => {});
    frontRef.current = to;
    setFront(to);
    setBackLive(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      refs.current[from]?.pause();
      setSlots((current) => {
        const next: [number, number] = [current[0], current[1]];
        next[from] = (current[to] + 1) % n;
        return next;
      });
    }, FADE_MS);
  }

  function handleError(layer: 0 | 1) {
    const node = refs.current[layer];
    if (!node?.getAttribute("src")) return;
    errors.current += 1;
    if (errors.current > n * 2) {
      setFailed(true);
      return;
    }
    setSlots((current) => {
      const next: [number, number] = [current[0], current[1]];
      next[layer] = (current[layer] + 1) % n;
      return next;
    });
    if (layer === frontRef.current) setBackLive(false);
  }

  if (reduce || failed || n === 0) {
    return <>{fallback}</>;
  }

  const layers: (0 | 1)[] = many ? [0, 1] : [0];
  const filmClass = `hero-film ${className}`.trim();

  return (
    <>
      {poster ? (
        <img
          ref={posterRef}
          src={poster}
          alt=""
          className={filmClass}
          decoding="async"
          onLoad={() => setPosterReady(true)}
          onError={() => setPosterReady(true)}
        />
      ) : null}
      {layers.map((layer) => (
        <video
          key={layer}
          ref={(el) => {
            refs.current[layer] = el;
          }}
          className={filmClass}
          muted
          playsInline
          loop={!many}
          preload="none"
          aria-hidden
          tabIndex={-1}
          style={{
            opacity: front === layer && framed[layer] ? 1 : 0,
            transition: `opacity ${FADE_MS}ms ease`,
          }}
          onLoadedData={() => markFramed(layer)}
          onEnded={many ? () => {
            if (layer === frontRef.current) advance();
          } : undefined}
          onError={() => handleError(layer)}
        />
      ))}
    </>
  );
}
