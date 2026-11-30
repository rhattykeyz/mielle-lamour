import { NavLink } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";
import { realValue, visibleCopy, waLink } from "@/lib/format";
import type { PublicSettings } from "@/types";

const SOCIALS = [
  { platform: "instagram", label: "Instagram" },
  { platform: "tiktok", label: "TikTok" },
  { platform: "facebook", label: "Facebook" },
  { platform: "snapchat", label: "Snapchat" },
] as const;

type SocialPlatform = (typeof SOCIALS)[number]["platform"];
type ContactPlatform = "email" | "phone" | "whatsapp" | "clock";
type DayHours = { label: string; open: boolean; start: string; end: string };

const DAY_ORDER = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function isAdminPlaceholder(value: string, pattern: RegExp) {
  return !value || pattern.test(value.trim());
}

function hoursSummary(days: DayHours[]) {
  const ordered = days
    .filter((day) => day?.label)
    .sort((a, b) => {
      const ai = DAY_ORDER.indexOf(a.label.toLowerCase());
      const bi = DAY_ORDER.indexOf(b.label.toLowerCase());
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
    });
  if (!ordered.length) return "";

  const groups: { start: string; end: string; text: string }[] = [];
  for (const day of ordered) {
    const text = day.open && day.start && day.end ? `${day.start}–${day.end}` : "Closed";
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.end = day.label;
    else groups.push({ start: day.label, end: day.label, text });
  }

  return groups
    .map((group) => {
      const label =
        group.start === group.end ? group.start.slice(0, 3) : `${group.start.slice(0, 3)}–${group.end.slice(0, 3)}`;
      return `${label} ${group.text}`;
    })
    .join(" · ");
}

function socialUrl(platform: SocialPlatform, value: string) {
  const clean = value.replace(/^@/, "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  const urls: Record<SocialPlatform, string> = {
    instagram: `https://www.instagram.com/${clean}`,
    tiktok: `https://www.tiktok.com/@${clean}`,
    facebook: `https://www.facebook.com/${clean}`,
    snapchat: `https://www.snapchat.com/add/${clean}`,
  };
  return urls[platform];
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  if (platform === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="18" cy="6.5" r="1" className="footer-social-icon-dot" />
      </svg>
    );
  }
  if (platform === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M19.6 8.2a7.1 7.1 0 0 1-4.3-1.5v8.1a5.8 5.8 0 1 1-5-5.7v3.2a2.7 2.7 0 1 0 1.9 2.6V2.8h3.1c.3 2.2 1.9 3.8 4.3 4.1v1.3Z" />
      </svg>
    );
  }
  if (platform === "facebook") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9c-.5-.1-1.6-.2-2.8-.2-2.7 0-4.5 1.6-4.5 4.6V10H7v3h2.7v8h3.8Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3.1c-2.3 0-3.6 1.7-3.6 4.2 0 .4.1 1.3.2 1.9-1 .6-1.8.8-2.3.9-.5.1-.7.4-.7.7s.2.6.7.7c.8.2 1.3.4 1.3.8 0 .3-.6 2.4-2.8 3.5-.3.1-.4.4-.3.6.2.5 1.4.7 2 .8.2 0 .3.1.4.4.2.7.6.8 1.2.7.4-.1.9-.2 1.6 0 .8.2 1.3 1 2.1 1s1.3-.8 2.1-1c.7-.2 1.2-.1 1.6 0 .6.1 1-.1 1.2-.7.1-.3.2-.4.4-.4.6-.1 1.8-.3 2-.8.1-.2 0-.5-.3-.6-2.2-1.1-2.8-3.2-2.8-3.5 0-.4.5-.6 1.3-.8.5-.1.7-.4.7-.7s-.2-.6-.7-.7c-.5-.1-1.3-.3-2.3-.9.1-.6.2-1.5.2-1.9 0-2.5-1.3-4.2-3.6-4.2Z" />
    </svg>
  );
}

function ContactIcon({ platform }: { platform: ContactPlatform }) {
  if (platform === "clock") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3.2 2" />
      </svg>
    );
  }
  if (platform === "email") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
        <path d="m4.5 7 7.5 6 7.5-6" />
      </svg>
    );
  }
  if (platform === "phone") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <path d="M7.1 3.8h2.5l1.2 4.1-1.9 1.7a15.4 15.4 0 0 0 5.5 5.5l1.7-1.9 4.1 1.2v2.5a2 2 0 0 1-2.2 2A15.9 15.9 0 0 1 5.1 6a2 2 0 0 1 2-2.2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M20 11.6a8 8 0 0 1-11.8 7l-4.2 1.1 1.1-4.1A8 8 0 1 1 20 11.6Z" />
      <path d="M9 8.4c.2-.4.4-.4.7-.4h.5c.2 0 .3.1.4.4l.7 1.7c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .6.5.8 1.3 1.5 2.1 1.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5-.1.8-.4 1.5-1 1.9-.6.4-1.3.5-2.1.2-1.8-.6-3.4-1.8-4.6-3.4-1-1.4-1.3-2.8-.7-3.8.2-.3.5-.6.8-.7Z" />
    </svg>
  );
}

export function Footer({ settings }: { settings?: PublicSettings }) {
  const configuredAddress = realValue(settings?.address);
  const address = isAdminPlaceholder(configuredAddress, /^add your (?:salon )?address\b/i) ? "" : configuredAddress;
  const configuredHours = realValue(settings?.opening_hours_note);
  const hoursNote = isAdminPlaceholder(configuredHours, /^add your opening hours\b/i)
    ? ""
    : visibleCopy(configuredHours);
  const hoursLine = hoursNote || hoursSummary(Object.values(settings?.opening_hours ?? {}));
  const phone = realValue(settings?.phone);
  const phoneHref = phone.replace(/[^\d+]/g, "");
  const configuredEmail = realValue(settings?.email);
  const email = /add your email/i.test(configuredEmail)
    ? "info@miellelamour.com"
    : configuredEmail || "info@miellelamour.com";
  const whatsapp = realValue(settings?.whatsapp) || realValue(settings?.phone);
  const handles: Record<SocialPlatform, string> = {
    instagram: realValue(settings?.instagram),
    tiktok: realValue(settings?.tiktok),
    facebook: realValue(settings?.facebook),
    snapchat: realValue(settings?.snapchat),
  };
  const mapUrl = realValue(settings?.map_embed_url);
  const directions = mapUrl
    ? mapUrl.replace("output=embed", "output=classic")
    : `https://maps.google.com/?q=${encodeURIComponent(address || "Mïelle L’amour Accra Ghana")}`;
  const activeSocials = SOCIALS.map(({ platform, label }) => ({
    platform,
    label,
    href: socialUrl(platform, handles[platform]),
  })).filter((social) => social.href);
  const hourItems = hoursLine ? hoursLine.split(" · ").filter(Boolean) : [];

  return (
    <footer className="site-footer">
      <div className="site-footer-inner mx-auto max-w-6xl px-4">
        <div className="site-footer-grid">
          <section className="footer-brand" aria-label="Mïelle L’amour salon">
            <Logo logoUrl={settings?.logo_url} slim />
            <p className="footer-kicker">Nail · Beauty · Spa</p>
            <p className="footer-brand-copy">
              Beautiful nails, beauty and spa in Accra. Payment is made in person at the salon.
            </p>
            <div className="footer-social-links" role="group" aria-label="Social media links">
              {activeSocials.map(({ platform, label, href }) => (
                <a
                  key={platform}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-link"
                  aria-label={`Mïelle L’amour on ${label}`}
                >
                  <SocialIcon platform={platform} />
                </a>
              ))}
              <a
                href={whatsapp ? waLink(whatsapp) : "/contact"}
                target={whatsapp ? "_blank" : undefined}
                rel={whatsapp ? "noreferrer" : undefined}
                className="footer-social-link footer-social-whatsapp"
                aria-label="WhatsApp Mïelle L’amour"
              >
                <ContactIcon platform="whatsapp" />
              </a>
            </div>
          </section>

          <nav className="footer-explore" aria-label="Footer">
            <h2 className="footer-kicker">Explore</h2>
            <ul className="footer-nav">
              <li><NavLink to="/services" className="footer-link">Services</NavLink></li>
              <li><NavLink to="/gallery" className="footer-link">Gallery</NavLink></li>
              <li><NavLink to="/about" className="footer-link">About</NavLink></li>
              <li><NavLink to="/luxury" className="footer-link">Luxury</NavLink></li>
              <li><NavLink to="/events" className="footer-link">Events</NavLink></li>
              <li><NavLink to="/discounts" className="footer-link">Discounts</NavLink></li>
              <li><NavLink to="/contact" className="footer-link">Contact</NavLink></li>
              <li><NavLink to="/book" className="footer-link">Book an appointment</NavLink></li>
            </ul>
          </nav>

          <section className="footer-visit" aria-labelledby="footer-visit-heading">
            <h2 id="footer-visit-heading" className="footer-kicker">Visit</h2>
            <ul className="footer-hours">
              {address ? <li>{address}</li> : null}
              {hourItems.map((item) => <li key={item}>{item}</li>)}
              <li>
                <a href={`mailto:${email}`} className="footer-email">
                  {email.includes("@") ? (
                    <>
                      <span className="footer-email-part">{email.slice(0, email.indexOf("@") + 1)}</span>
                      <span className="footer-email-part">{email.slice(email.indexOf("@") + 1)}</span>
                    </>
                  ) : (
                    email
                  )}
                </a>
              </li>
              {phone ? (
                <li><a href={`tel:${phoneHref}`} className="footer-email">{phone}</a></li>
              ) : null}
            </ul>
            <div className="footer-visit-actions">
              <a
                href={whatsapp ? waLink(whatsapp) : "/contact"}
                target={whatsapp ? "_blank" : undefined}
                rel={whatsapp ? "noreferrer" : undefined}
                className="footer-whatsapp"
              >
                WhatsApp
              </a>
              <a href={directions} target="_blank" rel="noreferrer" className="footer-directions">
                Directions
              </a>
            </div>
          </section>
        </div>

        <div className="footer-bottom">
          <span className="footer-copyright">© {new Date().getFullYear()} Mïelle L’amour. Accra.</span>
          <nav className="footer-legal-links" aria-label="Legal">
            <NavLink to="/privacy" className={({ isActive }) => (isActive ? "footer-legal is-active" : "footer-legal")}>
              Privacy notice
            </NavLink>
            <NavLink to="/cancellation" className={({ isActive }) => (isActive ? "footer-legal is-active" : "footer-legal")}>
              Cancellation policy
            </NavLink>
            <NavLink to="/admin" className="footer-staff">Staff</NavLink>
          </nav>
        </div>
      </div>
    </footer>
  );
}
