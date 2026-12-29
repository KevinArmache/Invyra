/** @type {import('next').NextConfig} */
const nextConfig = {
  // `typescript.ignoreBuildErrors` a été retiré : la validation passe
  // désormais, et le garder n'aurait fait que masquer les régressions à venir.

  images: {
    // Optimiseur d'images de Next désactivé. À réactiver si le projet se met
    // à servir des images distantes en volume.
    unoptimized: true,
  },

  // Chrome sans interface des invitations en PDF (lib/pdf/browser.js) :
  // chargés tels quels depuis node_modules, sans passer par le bundler, qui
  // ne sait pas embarquer le binaire de Chromium.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  // Le binaire compressé de Chromium est lu par un chemin calculé à
  // l'exécution : le traçage des fichiers ne le voit pas sans cette liste.
  // Les clés sont des motifs (picomatch) : `*` plutôt que `[token]`, qui
  // serait lu comme une classe de caractères.
  outputFileTracingIncludes: {
    "/invite/*/pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/dashboard/events/*/invitation/pdf": [
      "./node_modules/@sparticuz/chromium/bin/**",
    ],
    // Invitations papier (lib/print/render.js) : bon à tirer et fichiers
    // de l'imprimeur.
    "/stationery/*/proof": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/dashboard/templates/*/print": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/dashboard/events/*/stationery": ["./node_modules/@sparticuz/chromium/bin/**"],
  },

  // Scènes 3D des invitations immersives (design/immersive). L'invitation
  // vit dans une iframe isolée, d'origine nulle : sans cet en-tête, elle ne
  // pourrait charger ni le code ni les modèles. Chaque version a son dossier
  // (v1, v2…) et ne change plus une fois publiée, d'où le cache d'un an.
  async headers() {
    return [
      {
        source: "/immersive/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Cache-Control",
            value:
              process.env.NODE_ENV === "production"
                ? "public, max-age=31536000, immutable"
                : "no-store",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
