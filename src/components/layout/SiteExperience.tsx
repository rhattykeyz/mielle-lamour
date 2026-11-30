import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Blossom } from "@/components/brand/Floral";

const revealSelector = "main section:not(.home-hero), main article, main figure, main h1, main h2, main h3, main img";
const magneticSelector = ".btn-gold, .btn-ghost, .events-cta, .svc-book";
const tiltSelector = ".events-photo, .svc-card, .gal-tile, .card";

function resetMotion(element: HTMLElement | null, className: string, properties: string[]) {
  if (!element) return;
  element.classList.remove(className);
  properties.forEach((property) => element.style.removeProperty(property));
}

export function SiteExperience() {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [sections, setSections] = useState<Array<{ id: string; label: string }>>([]);
  const [activeSection, setActiveSection] = useState("");
  const cursorRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setReady(true);
      return;
    }

    const startedAt = performance.now();
    let readyTimer = 0;
    const finish = () => {
      if (readyTimer) return;
      const delay = Math.max(0, 320 - (performance.now() - startedAt));
      readyTimer = window.setTimeout(() => setReady(true), delay);
    };
    const fallbackTimer = window.setTimeout(finish, 2600);

    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });

    return () => {
      window.clearTimeout(readyTimer);
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("load", finish);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const maxScroll = root.scrollHeight - window.innerHeight;
      const next = maxScroll > 0 ? Math.round((window.scrollY / maxScroll) * 100) : 0;
      const topVisible = window.scrollY > 560;
      setProgress((current) => (current === next ? current : next));
      setShowTop((current) => (current === topVisible ? current : topVisible));

      const image = document.querySelector<HTMLElement>(".events-photo img");
      if (image) {
        const bounds = image.getBoundingClientRect();
        const offset = (bounds.top + bounds.height / 2 - window.innerHeight / 2) * -0.025;
        image.style.setProperty("--parallax-y", `${Math.max(-10, Math.min(10, offset))}px`);
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector<HTMLElement>("#main");
    if (!root || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
    );

    const observeIn = (scope: ParentNode) => {
      if (scope instanceof Element && scope.matches(revealSelector)) observeElement(scope);
      scope.querySelectorAll(revealSelector).forEach(observeElement);
    };
    const observeElement = (element: Element) => {
      if (element.closest(".reveal")) return;
      if (!element.classList.contains("site-scroll-reveal")) {
        const siblings = Array.from(element.parentElement?.children ?? [])
          .filter((child) => child.matches(revealSelector) && !child.closest(".reveal"));
        const index = Math.max(0, siblings.indexOf(element));
        element.classList.add("site-scroll-reveal");
        (element as HTMLElement).style.setProperty("--site-reveal-delay", `${Math.min(index, 4) * 100}ms`);
      }
      observer.observe(element);
    };

    observeIn(root);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) observeIn(node);
        });
      });
    });
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("#main");
    if (!root) return;
    let observer: IntersectionObserver | null = null;
    let frame = 0;

    const updateSections = () => {
      frame = 0;
      observer?.disconnect();
      const nodes = Array.from(root.querySelectorAll<HTMLElement>("section"));
      const next = nodes.map((section, index) => {
        if (!section.id) section.id = `page-section-${index + 1}`;
        const heading = section.querySelector<HTMLElement>("h1, h2, h3");
        const label = heading?.getAttribute("aria-label") || heading?.textContent?.trim();
        return { id: section.id, label: label || `Section ${index + 1}` };
      });
      setSections(next);
      if (typeof IntersectionObserver === "undefined") return;
      observer = new IntersectionObserver(
        (entries) => {
          const current = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (current) {
            setActiveSection((current.target as HTMLElement).id);
          }
        },
        { rootMargin: "-34% 0px -46% 0px", threshold: [0, 0.2, 0.5, 0.8] },
      );
      nodes.forEach((section) => observer?.observe(section));
    };

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateSections);
    };
    updateSections();
    const mutations = new MutationObserver(scheduleUpdate);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutations.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduceMotion.matches) return;

    const cursor = cursorRef.current;
    const rippleLayer = rippleRef.current;
    if (!cursor || !rippleLayer) return;

    let pointerFrame = 0;
    let latestPointer: PointerEvent | null = null;
    let activeMagnet: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;
    const rippleTimers = new Set<number>();

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      latestPointer = event;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(updatePointer);
    };

    const updatePointer = () => {
      pointerFrame = 0;
      if (!latestPointer) return;
      const event = latestPointer;
      cursor.classList.add("is-visible");
      cursor.style.transform = `translate3d(${event.clientX - 120}px, ${event.clientY - 120}px, 0)`;

      const target = event.target instanceof Element ? event.target : null;
      const magnet = target?.closest<HTMLElement>(magneticSelector) ?? null;
      if (magnet !== activeMagnet) {
        resetMotion(activeMagnet, "is-magnetic", ["--mag-x", "--mag-y"]);
        activeMagnet = magnet;
      }
      if (magnet && !magnet.matches(":disabled")) {
        const bounds = magnet.getBoundingClientRect();
        const x = Math.max(-6, Math.min(6, (event.clientX - (bounds.left + bounds.width / 2)) * 0.14));
        const y = Math.max(-5, Math.min(5, (event.clientY - (bounds.top + bounds.height / 2)) * 0.14));
        magnet.classList.add("is-magnetic");
        magnet.style.setProperty("--mag-x", `${x}px`);
        magnet.style.setProperty("--mag-y", `${y}px`);
      }

      const tilt = target?.closest<HTMLElement>(tiltSelector) ?? null;
      if (tilt !== activeTilt) {
        resetMotion(activeTilt, "is-tilting", ["--tilt-x", "--tilt-y"]);
        activeTilt = tilt;
      }
      if (tilt) {
        const bounds = tilt.getBoundingClientRect();
        const x = ((event.clientY - bounds.top) / bounds.height - 0.5) * -7;
        const y = ((event.clientX - bounds.left) / bounds.width - 0.5) * 7;
        tilt.classList.add("is-tilting");
        tilt.style.setProperty("--tilt-x", `${x.toFixed(2)}deg`);
        tilt.style.setProperty("--tilt-y", `${y.toFixed(2)}deg`);
      }
    };

    const pointerOut = (event: PointerEvent) => {
      const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (activeMagnet && (!next || !activeMagnet.contains(next))) {
        resetMotion(activeMagnet, "is-magnetic", ["--mag-x", "--mag-y"]);
        activeMagnet = null;
      }
      if (activeTilt && (!next || !activeTilt.contains(next))) {
        resetMotion(activeTilt, "is-tilting", ["--tilt-x", "--tilt-y"]);
        activeTilt = null;
      }
      if (!next) cursor.classList.remove("is-visible");
    };

    const ripple = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      const element = document.createElement("span");
      element.className = "pointer-ripple";
      element.style.left = `${event.clientX}px`;
      element.style.top = `${event.clientY}px`;
      rippleLayer.append(element);
      const timer = window.setTimeout(() => {
        element.remove();
        rippleTimers.delete(timer);
      }, 750);
      rippleTimers.add(timer);
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", pointerOut, { passive: true });
    document.addEventListener("pointerdown", ripple, { passive: true });

    return () => {
      window.cancelAnimationFrame(pointerFrame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", pointerOut);
      document.removeEventListener("pointerdown", ripple);
      rippleTimers.forEach((timer) => window.clearTimeout(timer));
      resetMotion(activeMagnet, "is-magnetic", ["--mag-x", "--mag-y"]);
      resetMotion(activeTilt, "is-tilting", ["--tilt-x", "--tilt-y"]);
    };
  }, []);

  function backToTop() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <>
      <div className={`page-loader${ready ? " is-ready" : ""}`} aria-hidden="true">
        <Blossom className="page-loader-blossom" />
      </div>
      <div
        className="scroll-progress"
        role="progressbar"
        aria-label="Page reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
      {showTop ? (
        <button className="back-to-top" type="button" aria-label="Back to top" onClick={backToTop}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 19V5m-6 6 6-6 6 6" />
          </svg>
        </button>
      ) : null}
      {sections.length > 1 ? (
        <nav className="section-indicator" aria-label="Page sections">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={activeSection === section.id ? "is-active" : ""}
              aria-label={`Jump to ${section.label}`}
              aria-current={activeSection === section.id ? "location" : undefined}
              title={section.label}
            >
              <span aria-hidden="true" />
            </a>
          ))}
        </nav>
      ) : null}
      <div ref={cursorRef} className="cursor-glow" aria-hidden="true" />
      <div ref={rippleRef} className="pointer-ripple-layer" aria-hidden="true" />
    </>
  );
}
