import { Link } from "react-router-dom";

const DEFAULT_LOGO = "/brand/logo-crest.png";

function markSrc(logoUrl?: string | null) {
  const trimmed = logoUrl?.trim() ?? "";
  if (!trimmed || /logo\.(jpe?g|png|svg)(?:[?#]|$)/i.test(trimmed)) return DEFAULT_LOGO;
  return trimmed;
}

export function Logo({
  logoUrl,
  compact = false,
  slim = false,
  center = false,
}: {
  logoUrl?: string | null;
  compact?: boolean;
  slim?: boolean;
  center?: boolean;
}) {
  const src = markSrc(logoUrl);
  if (center) {
    return (
      <Link to="/" className="chanel-logo">
        <img src={src} alt="" className="brand-mark" />
        {!compact && <span className="brand-name brand-wordmark">Mïelle L’amour</span>}
      </Link>
    );
  }
  return (
    <Link
      to="/"
      className={`flex items-center no-underline text-ink ${slim ? "gap-2.5" : "gap-3"}`}
    >
      <img
        src={src}
        alt=""
        className={
          slim
            ? "brand-mark h-14 w-14 rounded-full object-cover"
            : "brand-mark h-16 w-16 rounded-full object-cover"
        }
      />
      {!compact && (
        <span className="leading-none">
          <span className={`brand-wordmark block whitespace-nowrap tracking-wide ${slim ? "text-[1.35rem]" : "text-xl"}`}>
            Mïelle L’amour
          </span>
          {!slim && (
            <span className="brand-kicker">Nail · Beauty · Spa</span>
          )}
        </span>
      )}
    </Link>
  );
}
