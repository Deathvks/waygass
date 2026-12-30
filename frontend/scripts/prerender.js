import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PROVINCES_DATA } from "../src/data/provincesData.js";
import { BLOG_POSTS } from "../src/data/blogData.js";
import { FAQ_DATA } from "../src/data/faqData.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, "../dist");
const publicDir = path.resolve(__dirname, "../public");

const templatePath = path.join(distDir, "index.html");
if (!fs.existsSync(templatePath)) {
  console.error("dist/index.html not found. Run vite build first.");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, "utf8");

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

const staticPages = [
  {
    path: "/blog",
    title: "Blog de Ahorro y Combustible | WayGass",
    description: "Guías de conducción eficiente, análisis de gasolineras low-cost y trucos probados para reducir tu gasto anual en combustible en España.",
    canonical: "https://waygass.es/blog",
    image: "https://waygass.es/logo.png",
    type: "website"
  },
  {
    path: "/gasolineras",
    title: "Gasolineras Baratas por Provincia | WayGass",
    description: "Directorio de las 52 provincias de España con los precios más bajos de Gasolina 95, Diésel y GLP actualizados hoy con datos oficiales de MITECO.",
    canonical: "https://waygass.es/gasolineras",
    image: "https://waygass.es/logo.png",
    type: "website",
    isDirectory: true
  },
  {
    path: "/sobre-nosotros",
    title: "Sobre Nosotros y Metodología | WayGass",
    description: "Conoce WayGass: comparador independiente de gasolina y diésel en España con datos oficiales de MITECO actualizados y total transparencia.",
    canonical: "https://waygass.es/sobre-nosotros",
    image: "https://waygass.es/logo.png",
    type: "website",
    isAboutPage: true
  },
  {
    path: "/faq",
    title: "Preguntas Frecuentes (FAQ) | WayGass",
    description: "Respuestas sobre precios de gasolina, diésel, gasolineras low-cost, aditivos y cómo sincronizamos los datos oficiales de MITECO en España.",
    canonical: "https://waygass.es/faq",
    image: "https://waygass.es/logo.png",
    type: "website",
    isAboutPage: true
  },
  {
    path: "/privacidad",
    title: "Política de Privacidad | WayGass",
    description: "Información detallada sobre el tratamiento de datos y privacidad en WayGass.",
    canonical: "https://waygass.es/privacidad",
    type: "website"
  },
  {
    path: "/legal",
    title: "Aviso Legal y Condiciones de Uso | WayGass",
    description: "Términos legales y condiciones de uso del servicio WayGass.",
    canonical: "https://waygass.es/legal",
    type: "website"
  },
  {
    path: "/cookies",
    title: "Política de Cookies y Almacenamiento | WayGass",
    description: "Información sobre las cookies y el almacenamiento local utilizado en WayGass.",
    canonical: "https://waygass.es/cookies",
    type: "website"
  }
];

// Generar las páginas de los artículos del blog (títulos y descripciones ajustados a Google SERP)
const blogPages = BLOG_POSTS.map(post => ({
  path: `/blog/${post.slug}`,
  title: formatSeoTitle(`${post.title} | WayGass`),
  description: trimAtWord(post.excerpt, 156),
  canonical: `https://waygass.es/blog/${post.slug}`,
  image: `https://waygass.es${post.image}`,
  type: "article",
  datePublished: post.dateISO,
  dateModified: post.dateISO,
  isBlogArticle: true,
  post
}));

// Generar las páginas de las 52 provincias para SEO Programático (≤ 60 chars título, ≤ 156 chars descripción)
const provincePages = PROVINCES_DATA.map(prov => ({
  path: `/gasolineras/${prov.slug}`,
  title: prov.name.length > 16
    ? `Gasolineras Baratas en ${prov.name} | WayGass`
    : `Gasolineras Baratas en ${prov.name} Hoy | WayGass`,
  description: trimAtWord(
    `Encuentra las gasolineras más baratas de ${prov.name} hoy. Precios oficiales de MITECO para 95, Diésel y GLP. Ahorra hasta 15€ por depósito.`,
    156
  ),
  canonical: `https://waygass.es/gasolineras/${prov.slug}`,
  image: "https://waygass.es/logo.png",
  type: "website",
  isProvince: true,
  province: prov
}));

const allPages = [...staticPages, ...blogPages, ...provincePages];

allPages.forEach(p => {
  let html = template;

  // Remove homepage schema from subpages
  html = html.replace(/<script id="schema-homepage"[\s\S]*?<\/script>\s*/i, "");

  // Replace Title
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${p.title}</title>`);

  // Replace Description
  html = html.replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${p.description}"`);

  // Canonical
  html = html.replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${p.canonical}"`);

  // OG Title & Desc
  html = html.replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${p.title}"`);
  html = html.replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${p.description}"`);
  html = html.replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${p.canonical}"`);
  html = html.replace(/<meta property="og:type" content="[^"]*"/i, `<meta property="og:type" content="${p.type || "website"}"`);

  if (p.image) {
    html = html.replace(/<meta property="og:image" content="[^"]*"/i, `<meta property="og:image" content="${p.image}"`);
    html = html.replace(/<meta name="twitter:image" content="[^"]*"/i, `<meta name="twitter:image" content="${p.image}"`);
  }

  // Twitter
  html = html.replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${p.title}"`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${p.description}"`);

  const replaceRootContent = (doc, content) =>
    doc.replace(/<div id="root">[\s\S]*?<\/div>\s*(?=<\/body>)/i, `<div id="root">\n      ${content}\n    </div>\n  `);

  // JSON-LD structured data
  if (p.isBlogArticle) {
    const post = p.post;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": post.title,
      "description": post.excerpt,
      "image": [`https://waygass.es${post.image}`],
      "datePublished": post.dateISO,
      "dateModified": post.dateISO,
      "inLanguage": "es-ES",
      "author": [{
        "@type": "Organization",
        "name": "Equipo Editorial de WayGass",
        "url": "https://waygass.es"
      }],
      "publisher": {
        "@type": "Organization",
        "name": "WayGass",
        "logo": {
          "@type": "ImageObject",
          "url": "https://waygass.es/logo.png"
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": p.canonical
      }
    };

    const schemaTag = `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(jsonLd)}</script></head>`;
    html = html.replace("</head>", schemaTag);

    const articleContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>${post.title}</h1>
        <p>${post.excerpt}</p>
        <h2>Puntos clave en 30 segundos</h2>
        <ul>
          ${(post.keyPoints || []).map(k => `<li>${k}</li>`).join("\n          ")}
        </ul>
        ${(post.sections || []).map(s => `<h2>${s.heading}</h2>\n${s.paragraphs.map(pr => `<p>${pr}</p>`).join("\n")}`).join("\n\n        ")}
        <p><a href="/blog">&larr; Volver al blog</a> | <a href="/">Ver precios de gasolineras en el mapa</a></p>
      </main>`;

    html = replaceRootContent(html, articleContent);
  } else if (p.isProvince) {
    const prov = p.province;
    const schemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://waygass.es/" },
          { "@type": "ListItem", "position": 2, "name": "Gasolineras", "item": "https://waygass.es/gasolineras" },
          { "@type": "ListItem", "position": 3, "name": prov.name, "item": p.canonical }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `¿Cuál es la gasolinera más barata hoy en ${prov.name}?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": `WayGass recopila en tiempo real las tarifas de todas las estaciones de servicio de ${prov.name} utilizando los datos oficiales del Ministerio para la Transición Ecológica (MITECO). Consulta nuestro ranking interactivo para ver la estación más barata en este momento.`
            }
          },
          {
            "@type": "Question",
            "name": `¿Cuánto dinero puedo ahorrar al repostar en ${prov.name}?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": `La diferencia de precio entre estaciones tradicionales y redes de bajo coste en ${prov.name} permite un ahorro medio de entre 10€ y 18€ por cada depósito de 50 litros.`
            }
          },
          {
            "@type": "Question",
            "name": `¿A qué hora se actualizan los precios de combustible en ${prov.name}?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": `Los precios se sincronizan continuamente conforme las estaciones de servicio remiten sus modificaciones legales al Ministerio de Industria y Transición Ecológica.`
            }
          }
        ]
      }
    ];

    const schemaTag = `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(schemas)}</script></head>`;
    html = html.replace("</head>", schemaTag);

    const provinceContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>Gasolineras Más Baratas en ${prov.name} Hoy</h1>
        <p>Encuentra las estaciones de servicio con el precio más bajo de Gasolina 95, Diésel A, Gasolina 98 y GLP en toda la provincia de <strong>${prov.name}</strong> (${prov.region}). Precios oficiales del Ministerio para la Transición Ecológica (MITECO) actualizados continuamente.</p>
        
        <p><a href="/?provincia=${prov.id}" style="font-weight: 600; color: #6b62f2;">Abrir mapa interactivo de ${prov.name} en WayGass &rarr;</a></p>

        <h2>Municipios destacados para repostar barato en ${prov.name}</h2>
        <ul>
          ${prov.popularMunicipalities.map(m => `<li>Gasolineras baratas en ${m}</li>`).join("\n          ")}
        </ul>

        <h2>Preguntas Frecuentes sobre el combustible en ${prov.name}</h2>
        <h3>¿Cuál es la gasolinera más económica en ${prov.name}?</h3>
        <p>Los precios oscilan diariamente. Las gasolineras automáticas e independientes suelen ofrecer tarifas entre 10 y 20 céntimos por litro más baratas que las grandes redes tradicionales.</p>

        <h3>¿Cuánto puedo ahorrar por depósito?</h3>
        <p>En un vehículo estándar con depósito de 50 litros, el ahorro puede superar los 15€ por repostaje en la provincia de ${prov.name}.</p>

        <h2>Gasolineras en Provincias Cercanas</h2>
        <ul>
          ${(prov.nearbySlugs || []).map(s => {
            const nearby = PROVINCES_DATA.find(x => x.slug === s);
            return `<li><a href="/gasolineras/${s}">Gasolineras más baratas en ${nearby ? nearby.name : s}</a></li>`;
          }).join("\n          ")}
        </ul>

        <p><a href="/gasolineras">&larr; Volver al directorio de todas las provincias</a></p>
      </main>`;

    html = replaceRootContent(html, provinceContent);
  } else if (p.isDirectory) {
    const dirContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>Directorio de Gasolineras Más Baratas de España por Provincia</h1>
        <p>Selecciona tu provincia para consultar en tiempo real las estaciones de servicio más económicas de Gasolina 95, Diésel y GLP con datos oficiales de MITECO.</p>
        <ul>
          ${PROVINCES_DATA.map(prov => `<li><a href="/gasolineras/${prov.slug}">Gasolineras baratas en ${prov.name} (${prov.capital})</a></li>`).join("\n          ")}
        </ul>
      </main>`;
    html = replaceRootContent(html, dirContent);
  } else if (p.isAboutPage) {
    const jsonLdAbout = {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "name": "Sobre Nosotros y Preguntas Frecuentes | WayGass",
      "description": "Información corporativa, metodología de datos oficiales de MITECO e índice exhaustivo de preguntas frecuentes sobre precios de combustible en España.",
      "url": p.canonical,
      "mainEntity": {
        "@type": "Organization",
        "name": "WayGass",
        "url": "https://waygass.es",
        "logo": "https://waygass.es/logo.png",
        "description": "Plataforma independiente de monitorización y comparación en tiempo real de precios de combustible (gasolina, diésel, GLP) en España con datos oficiales del Gobierno.",
        "foundingDate": "2026",
        "areaServed": {
          "@type": "Country",
          "name": "España"
        },
        "knowsAbout": [
          "Precios de gasolina en España",
          "Precios de diésel hoy",
          "Datos oficiales MITECO",
          "Gasolineras baratas en España",
          "Ahorro de combustible y conducción eficiente",
          "GLP Autogás y combustibles alternativos"
        ]
      }
    };

    const jsonLdFaq = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": FAQ_DATA.map(item => ({
        "@type": "Question",
        "name": item.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.answerText
        }
      }))
    };

    const schemaTag = `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify([jsonLdAbout, jsonLdFaq])}</script></head>`;
    html = html.replace("</head>", schemaTag);

    const aboutContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>Sobre Nosotros y Preguntas Frecuentes (FAQ) | WayGass</h1>
        <p><strong>WayGass</strong> es una plataforma tecnológica e independiente especializada en la monitorización y comparación de precios de carburantes en tiempo real en toda España (Península, Islas Baleares y Canarias).</p>
        
        <h2>Metodología de Datos Oficiales y Marco Legal</h2>
        <p>Todos los precios mostrados en WayGass proceden directamente de la base de datos oficial del <strong>Ministerio para la Transición Ecológica y el Reto Demográfico (MITECO)</strong> del Gobierno de España. De acuerdo con la <strong>Orden ITC/2308/2007</strong>, todas las estaciones de servicio tienen la obligación legal de comunicar telemáticamente sus tarifas en cuanto se produce cualquier modificación.</p>
        <p>WayGass sincroniza estos datos de forma automatizada cada 30 minutos, aplicando filtros de auditoría para descartar valores anómalos o estaciones inactivas.</p>

        <h2>Preguntas Frecuentes sobre Combustibles y Precios (FAQ)</h2>
        ${FAQ_DATA.map((item, idx) => `
        <details open style="margin-bottom: 1.5rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 1rem;">
          <summary style="font-weight: 600; font-size: 1.05rem;">${idx + 1}. [${item.category}] ${item.question}</summary>
          <p style="margin-top: 0.5rem;">${item.answerText}</p>
          ${item.highlight ? `<p style="font-size: 0.9rem; color: #059669; font-weight: 600;">✓ ${item.highlight}</p>` : ''}
        </details>
        `).join("")}

        <p><a href="/">&larr; Volver al mapa de precios de gasolineras</a> | <a href="/gasolineras">Ver gasolineras por provincia</a></p>
      </main>`;

    html = replaceRootContent(html, aboutContent);
  } else if (p.path === '/blog') {
    const blogIndexContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>Blog de Ahorro y Combustible | WayGass</h1>
        <p>Consejos prácticos, guías de conducción eficiente y trucos probados para reducir tu gasto anual en combustible en España.</p>
        <h2>Artículos destacados</h2>
        <ul>
          ${BLOG_POSTS.map(post => `<li><a href="/blog/${post.slug}"><strong>${post.title}</strong></a> - ${post.excerpt}</li>`).join("\n          ")}
        </ul>
        <p><a href="/">&larr; Volver al mapa interactivo de WayGass</a></p>
      </main>`;
    html = replaceRootContent(html, blogIndexContent);
  } else if (p.path === '/privacidad' || p.path === '/legal' || p.path === '/cookies') {
    const legalContent = `<main style="padding: 2rem 1.25rem; max-width: 820px; margin: 0 auto; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
        <h1>${p.title.replace(/\s*\|\s*WayGass$/, '')}</h1>
        <p>${p.description}</p>
        <p><a href="/">&larr; Volver a WayGass</a> | <a href="/legal">Aviso Legal</a> | <a href="/privacidad">Privacidad</a> | <a href="/cookies">Cookies</a></p>
      </main>`;
    html = replaceRootContent(html, legalContent);
  }

  // Target directory
  const relativeDir = p.path.replace(/^\//, "");
  const targetDir = path.join(distDir, relativeDir);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const targetFile = path.join(targetDir, "index.html");
  fs.writeFileSync(targetFile, html, "utf8");
});

console.log(`Pre-rendered ${allPages.length} pages successfully.`);

// GENERACIÓN AUTOMÁTICA DEL SITEMAP.XML COMPLETO
const today = new Date().toISOString().split("T")[0];
let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>https://waygass.es/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://waygass.es/gasolineras</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
`;

PROVINCES_DATA.forEach(prov => {
  sitemapXml += `  <url>
    <loc>https://waygass.es/gasolineras/${prov.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
`;
});

sitemapXml += `  <url>
    <loc>https://waygass.es/blog</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://waygass.es/sobre-nosotros</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://waygass.es/faq</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;

BLOG_POSTS.forEach(post => {
  const rawImg = post.image || '/logo.png';
  const imgUrl = rawImg.startsWith('http') ? rawImg : `https://waygass.es${rawImg}`;
  const safeImgLoc = imgUrl.replace(/&/g, '&amp;');
  const safeTitle = (post.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  sitemapXml += `  <url>
    <loc>https://waygass.es/blog/${post.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>${safeImgLoc}</image:loc>
      <image:title>${safeTitle}</image:title>
    </image:image>
  </url>
`;
});

sitemapXml += `  <url>
    <loc>https://waygass.es/privacidad</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>https://waygass.es/legal</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>https://waygass.es/cookies</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>
`;

fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemapXml, "utf8");
if (fs.existsSync(publicDir)) {
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemapXml, "utf8");
}
console.log("Sitemap.xml updated with all URLs in dist/ and public/.");

// GENERACIÓN AUTOMÁTICA DEL RSS.XML COMPLETO
let rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>WayGass Blog | Consejos de Ahorro y Combustible</title>
    <link>https://waygass.es/blog</link>
    <description>Guías de conducción eficiente, análisis de combustibles y trucos probados para reducir tu consumo en cada repostaje en España.</description>
    <language>es-ES</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://waygass.es/rss.xml" rel="self" type="application/rss+xml"/>
`;

BLOG_POSTS.forEach(post => {
  const pubDate = new Date(post.dateISO || Date.now()).toUTCString();
  const rawImg = post.image || '/logo.png';
  const imgUrl = rawImg.startsWith('http') ? rawImg : `https://waygass.es${rawImg}`;
  const safeImgLoc = imgUrl.replace(/&/g, '&amp;');
  const safeTitle = (post.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeExcerpt = (post.excerpt || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeCat = (post.category || 'Motor').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  rssXml += `    <item>
      <title>${safeTitle}</title>
      <link>https://waygass.es/blog/${post.slug}</link>
      <guid isPermaLink="true">https://waygass.es/blog/${post.slug}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${safeExcerpt}</description>
      <enclosure url="${safeImgLoc}" type="image/jpeg" length="0" />
      <category>${safeCat}</category>
    </item>
`;
});

rssXml += `  </channel>
</rss>
`;

fs.writeFileSync(path.join(distDir, "rss.xml"), rssXml, "utf8");
if (fs.existsSync(publicDir)) {
  fs.writeFileSync(path.join(publicDir, "rss.xml"), rssXml, "utf8");
}
console.log(`RSS.xml updated with ${BLOG_POSTS.length} articles in dist/ and public/.`);
