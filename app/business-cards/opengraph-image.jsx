import { ImageResponse } from "next/og";

import { BRAND_HEX } from "@/lib/email/layout";
import { SITE_URL } from "@/lib/site";

/**
 * Image d'aperçu des liens vers les cartes de visite (/business-cards et
 * les pages modèle sans photo) : deux cartes posées l'une sur l'autre, aux
 * couleurs d'Invyra. Générée une fois, au build.
 */
export const alt = "Cartes de visite Invyra, à personnaliser en ligne";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = BRAND_HEX;

/** Une carte de visite au format 85 × 55, vue de face. */
function Card({ style, children }) {
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        width: 425,
        height: 275,
        borderRadius: 6,
        boxShadow: "0 40px 70px rgba(0, 0, 0, 0.55)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export default async function OpengraphImage() {
  const host = new URL(SITE_URL).host;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          backgroundColor: C.page,
          backgroundImage:
            "radial-gradient(ellipse at 72% 45%, rgba(226, 185, 99, 0.18), rgba(9, 8, 6, 0) 60%)",
        }}
      >
        {/* Texte, à gauche. */}
        <div
          style={{
            position: "absolute",
            left: 80,
            top: 0,
            bottom: 0,
            width: 520,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ fontSize: 22, letterSpacing: 8, textTransform: "uppercase", color: C.gold }}>
            Invyra
          </div>
          <div style={{ marginTop: 28, fontSize: 74, lineHeight: 1.05, color: C.ivory }}>
            Cartes de visite
          </div>
          <div style={{ marginTop: 26, width: 96, height: 2, backgroundColor: C.goldDeep }} />
          <div style={{ marginTop: 26, fontSize: 30, lineHeight: 1.35, color: C.soft }}>
            {"Choisissez un modèle, personnalisez-le en ligne, nous l’imprimons."}
          </div>
          <div style={{ marginTop: 40, fontSize: 20, letterSpacing: 5, textTransform: "uppercase", color: C.muted }}>
            {host}
          </div>
        </div>

        {/* Carte ivoire, derrière. */}
        <Card
          style={{
            left: 690,
            top: 120,
            backgroundColor: "#f6f1e7",
            transform: "rotate(9deg)",
            flexDirection: "column",
            justifyContent: "flex-end",
            padding: "0 34px 34px",
          }}
        >
          <div style={{ fontSize: 30, color: "#1b1714" }}>Sophie Mbala</div>
          <div style={{ marginTop: 6, fontSize: 15, letterSpacing: 3, textTransform: "uppercase", color: "#8a6a35" }}>
            Directrice générale
          </div>
          <div style={{ marginTop: 18, width: 60, height: 2, backgroundColor: "#c4852f" }} />
          <div style={{ marginTop: 16, fontSize: 15, color: "#4a443e" }}>+243 81 234 5678</div>
        </Card>

        {/* Carte noire et or, devant. */}
        <Card
          style={{
            left: 610,
            top: 250,
            backgroundColor: "#0d0b09",
            border: `2px solid ${C.goldDeep}`,
            transform: "rotate(-6deg)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 120,
              height: 120,
              borderRadius: 60,
              border: `2px solid ${C.gold}`,
              fontSize: 48,
              letterSpacing: 4,
              color: C.goldBright,
            }}
          >
            SM
          </div>
        </Card>
      </div>
    ),
    size,
  );
}
