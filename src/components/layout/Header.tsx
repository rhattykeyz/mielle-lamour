import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";
import { realValue, waLink } from "@/lib/format";
import type { PublicSettings } from "@/types";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/luxury", label: "Luxury" },
  { to: "/events", label: "Events" },
  { to: "/discounts", label: "Discounts" },
  { to: "/contact", label: "Contact" },
];

function linkClass(isActive: boolean) {
  return isActive ? "nav-link is-active" : "nav-link";
}

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function savedThemeChoice(): "dark" | "light" | null {
  try {
    const value = window.localStorage.getItem("mielle-theme-choice");
    return value === "dark" || value === "light" ? value : null;
  } catch (error) {
    console.warn("Unable to read the saved color theme.", error);
    return null;
  }
}

function DesktopLinks({
  links,
  label,
  className,
}: {
  links: readonly { to: string; label: string }[];
  label: string;
  className: string;
}) {
  const location = useLocation();
  const linksRef = useRef<HTMLDivElement>(null);
  const [hoverEl, setHoverEl] = useState<HTMLAnchorElement | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0, on: false });

  const syncIndicator = useCallback(() => {
    const root = linksRef.current;
    if (!root) return;
    const hovered = hoverEl && root.contains(hoverEl) ? hoverEl : null;
    const active = root.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    const target = hovered ?? active;
    if (!target) {
      setIndicator((current) => (current.on ? { x: 0, w: 0, on: false } : current));
      return;
    }
    const next = { x: target.offsetLeft, w: target.offsetWidth, on: true };
    setIndicator((current) =>
      current.x === next.x && current.w === next.w && current.on ? current : next
    );
  }, [hoverEl]);

  useLayoutEffect(() => {
    syncIndicator();
  }, [syncIndicator, location.pathname]);

  useEffect(() => {
    const root = linksRef.current;
    if (!root) return;
    const observer = new ResizeObserver(() => syncIndicator());
    observer.observe(root);
    document.fonts?.ready.then(() => syncIndicator()).catch(() => undefined);
    return () => observer.disconnect();
  }, [syncIndicator]);

  return (
    <nav className={className} aria-label={label}>
      <div
        ref={linksRef}
        className="nav-links relative flex items-center"
        onMouseLeave={() => setHoverEl(null)}
      >
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) => linkClass(isActive)}
            onMouseEnter={(event) => setHoverEl(event.currentTarget)}
          >
            <span>{link.label}</span>
          </NavLink>
        ))}
        <span
          className="nav-indicator"
          style={{
            width: indicator.w,
            transform: `translate3d(${indicator.x}px, 0, 0)`,
            opacity: indicator.on ? 1 : 0,
          }}
          aria-hidden="true"
        />
      </div>
    </nav>
  );
}

export function Header({ settings }: { settings?: PublicSettings }) {
  const [open, setOpen] = useState(false);
  const [themeChoice, setThemeChoice] = useState<"dark" | "light" | null>(savedThemeChoice);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const darkMode = themeChoice ? themeChoice === "dark" : systemDark;
  const location = useLocation();
  const mobileRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
  }, [darkMode]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useLayoutEffect(() => {
    const nav = mobileRef.current;
    if (!nav) return;
    if (open) nav.removeAttribute("inert");
    else nav.setAttribute("inert", "");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const chooseTheme = () => {
    const next = darkMode ? "light" : "dark";
    setThemeChoice(next);
    try {
      window.localStorage.setItem("mielle-theme-choice", next);
    } catch (error) {
      console.warn("Unable to save the selected color theme.", error);
    }
  };

  return (
    <header className={`site-header${isScrolled ? " is-scrolled" : ""}`}>
      <div className="chanel-bar">
        <Logo logoUrl={settings?.logo_url} center />
        <DesktopLinks links={navLinks} label="Primary" className="header-nav" />
        <div className="header-end">
          <NavLink to="/book" className="btn-gold nav-book header-book">
            <span>Book Now</span>
          </NavLink>
          <button
            type="button"
            className="theme-toggle"
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={darkMode}
            onClick={chooseTheme}
          >
            {darkMode ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />
              </svg>
            )}
          </button>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle chanel-menu header-menu-only"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <div className={`site-menu-panel header-menu-only${open ? " is-open" : ""}`}>
        <div className="site-menu-clip">
          <nav
            ref={mobileRef}
            id="mobile-nav"
            className="site-menu"
            aria-label="Mobile"
            aria-hidden={open ? undefined : true}
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) => linkClass(isActive)}
              >
                <span>{link.label}</span>
              </NavLink>
            ))}
            <NavLink
              to="/book"
              onClick={() => setOpen(false)}
              className="btn-gold nav-book"
            >
              <span>Book Now</span>
            </NavLink>
            {realValue(settings?.whatsapp) ? (
              <a href={waLink(realValue(settings?.whatsapp))} className="nav-link">
                WhatsApp
              </a>
            ) : null}
          </nav>
        </div>
      </div>
    </header>
  );
}
