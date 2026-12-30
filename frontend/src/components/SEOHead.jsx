import { useEffect } from "react";

const trimAtWord = (text, maxLen) => {
  if (!text) return "";
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;.\-–—\s]+$/, "")}…`;
};

const formatSeoTitle = (rawTitle) => {
  if (!rawTitle) return "";
  const clean = String(rawTitle).replace(/\s+/g, " ").trim();
  if (clean.length <= 60) return clean;
  const base = clean.replace(/\s*\|\s*WayGass(?:\s+Motor)?$/i, "").trim();
  const suffix = " | WayGass";
  if (base.length + suffix.length <= 60) return `${base}${suffix}`;
  const head = base.split(":")[0].trim();
  if (head.length >= 18 && head.length + suffix.length <= 60) return `${head}${suffix}`;
  return trimAtWord(base, 60 - suffix.length) + suffix;
};

export default function SEOHead({
  title,
  description,
  canonical,
  image = "https://waygass.es/og-cover.png",
  type = "website",
  publishedTime,
  modifiedTime,
  author = "Equipo Editorial de WayGass",
  breadcrumbs = [],
  extraSchemas = []
}) {
  useEffect(() => {
    const seoTitle = formatSeoTitle(title);
    const seoDescription = trimAtWord(description, 156);
    if (seoTitle) document.title = seoTitle;

    const setMeta = (name, content, isProperty = false) => {
      const attr = isProperty ? "property" : "name";
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    if (seoDescription) setMeta("description", seoDescription);

    if (canonical) {
      let canonicalEl = document.querySelector('link[rel="canonical"]');
      if (!canonicalEl) {
        canonicalEl = document.createElement("link");
        canonicalEl.setAttribute("rel", "canonical");
        document.head.appendChild(canonicalEl);
      }
      canonicalEl.setAttribute("href", canonical);
    }

    if (seoTitle) setMeta("og:title", seoTitle, true);
    if (seoDescription) setMeta("og:description", seoDescription, true);
    if (canonical) setMeta("og:url", canonical, true);
    setMeta("og:type", type, true);
    if (image) setMeta("og:image", image, true);

    setMeta("twitter:card", "summary_large_image");
    if (seoTitle) setMeta("twitter:title", seoTitle);
    if (seoDescription) setMeta("twitter:description", seoDescription);
    if (image) setMeta("twitter:image", image);

    const scriptId = "seo-structured-data";
    let scriptEl = document.getElementById(scriptId);
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = scriptId;
      scriptEl.type = "application/ld+json";
      document.head.appendChild(scriptEl);
    }

    const schemas = [];

    if (type === "article") {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: title,
        description: description,
        image: [image],
        datePublished: publishedTime || "2026-09-20T08:00:00+02:00",
        dateModified: modifiedTime || publishedTime || "2026-09-20T08:00:00+02:00",
        author: [{
          "@type": "Organization",
          name: author,
          url: "https://waygass.es"
        }],
        publisher: {
          "@type": "Organization",
          name: "WayGass",
          logo: {
            "@type": "ImageObject",
            url: "https://waygass.es/logo.png"
          }
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonical || window.location.href
        }
      });
    }

    if (breadcrumbs && breadcrumbs.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((crumb, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: crumb.name,
          item: crumb.url
        }))
      });
    }

    if (Array.isArray(extraSchemas) && extraSchemas.length > 0) {
      extraSchemas.forEach(s => {
        if (s) schemas.push(s);
      });
    }

    const homeSchema = document.getElementById("schema-homepage");
    if (homeSchema && schemas.length > 0) {
      homeSchema.remove();
    }

    if (schemas.length > 0) {
      scriptEl.textContent = JSON.stringify(schemas.length === 1 ? schemas[0] : schemas);
    } else if (scriptEl.parentNode) {
      scriptEl.remove();
    }

    window.scrollTo(0, 0);
  }, [title, description, canonical, image, type, publishedTime, modifiedTime, author, breadcrumbs, JSON.stringify(extraSchemas)]);

  return null;
}
