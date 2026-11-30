import { Helmet } from "react-helmet-async";
import { brandName, realValue } from "@/lib/format";

export function Seo({
  title,
  description,
  path = "/",
}: {
  title: string;
  description: string;
  path?: string;
}) {
  const site = (import.meta.env.VITE_SITE_URL || "https://mielle-lamour-accra.netlify.app").replace(/\/$/, "");
  const url = `${site}${path}`;
  const normalizedTitle = brandName(title);
  const full = /Mïelle/i.test(normalizedTitle)
    ? normalizedTitle
    : `${normalizedTitle} | Mïelle L’amour`;
  return (
    <Helmet>
      <title>{full}</title>
      <meta name="description" content={brandName(description)} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={brandName(description)} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Mïelle L’amour" />
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}

export function LocalBusinessJsonLd({
  settings,
}: {
  settings?: {
    address?: string;
    phone?: string;
    email?: string;
  } | null;
}) {
  const site = (import.meta.env.VITE_SITE_URL || "https://mielle-lamour-accra.netlify.app").replace(/\/$/, "");
  const streetAddress = realValue(settings?.address);
  const telephone = realValue(settings?.phone);
  const email = realValue(settings?.email);
  const data = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: "Mïelle L’amour",
    url: site,
    image: `${site}/logo.jpg`,
    ...(streetAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress,
            addressLocality: "Accra",
            addressCountry: "GH",
          },
        }
      : {}),
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    priceRange: "GHS",
  };
  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(data)}</script>
    </Helmet>
  );
}
