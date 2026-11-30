import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import Lenis from "lenis";
import { AnimatedBackground } from "@/components/AnimatedBackground.jsx";
import { Butterflies } from "@/components/brand/Butterflies";
import { SparkleField } from "@/components/brand/Floral";
import { SiteExperience } from "./SiteExperience";
import { usePublicSettings } from "@/hooks/usePublicData";
import { realValue } from "@/lib/format";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { WhatsAppFloat } from "./WhatsAppFloat";
import { PageLoading } from "./PageLoading";

export function PublicLayout() {
  const lenisRef = useRef<Lenis | null>(null);
  const { data: settings } = usePublicSettings();
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  const isServices = pathname.startsWith("/services");
  const bgDesktop = isServices ? "/images/butterflies-desktop.webp" : "/images/petals-desktop.webp";
  const bgMobile = isServices ? "/images/butterflies-mobile.webp" : "/images/petals-mobile.webp";

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, smoothWheel: true, anchors: { offset: 88 } });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    // Client-side menu changes keep the old scroll offset, so a shorter page
    // opens on the footer. Jump instantly: html { scroll-behavior: smooth }
    // turns a reset into a smooth scroll that Chrome finishes at the footer.
    if (navigationType === "POP" || hash) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      return;
    }
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    root.scrollTop = 0;
    document.body.scrollTop = 0;
    root.style.scrollBehavior = previous;
  }, [pathname, hash, navigationType]);

  return (
    <div className="public-site relative min-h-screen">
      <SiteExperience />
      <AnimatedBackground desktopSrc={bgDesktop} mobileSrc={bgMobile} />
      <div className="page-scene" aria-hidden />
      <Butterflies />
      <SparkleField />
      <div className="relative z-10">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 btn-gold">
        Skip to content
      </a>
      <Header settings={settings} />
      <main id="main">
        <div key={pathname} className="page-enter">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <Footer settings={settings} />
      <WhatsAppFloat number={realValue(settings?.whatsapp) || realValue(settings?.phone)} />
      </div>
    </div>
  );
}
