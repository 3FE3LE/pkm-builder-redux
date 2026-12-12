import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

let brandSpriteDataUrl: string | null = null;

/** Sprite local incrustado: no depende de que el dominio público esté accesible al generar la imagen. */
function getBrandSprite() {
  if (!brandSpriteDataUrl) {
    const file = readFileSync(path.join(process.cwd(), "public", "brand", "snivy.png"));
    brandSpriteDataUrl = `data:image/png;base64,${file.toString("base64")}`;
  }
  return brandSpriteDataUrl;
}

export const OG_SIZE = { width: 1200, height: 630 };

/** Imagen OG compartida por la home y las landings de cada juego. */
export function renderLandingOg({
  badges,
  titleLines,
  subtitle,
  accent = "rgb(190,255,120)",
}: {
  badges: string[];
  titleLines: string[];
  subtitle: string;
  accent?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background:
            "radial-gradient(circle at top left, rgba(190,255,120,0.22), transparent 28%), radial-gradient(circle at top right, rgba(94,240,203,0.18), transparent 24%), linear-gradient(180deg, rgb(12,30,36) 0%, rgb(7,20,25) 55%, rgb(4,12,15) 100%)",
          color: "rgb(232, 252, 242)",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            padding: "56px 64px",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 780 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, letterSpacing: 3, textTransform: "uppercase" }}>
              {badges.map((badge, index) => (
                <span
                  key={badge}
                  style={{
                    display: "flex",
                    padding: "8px 16px",
                    borderRadius: 999,
                    border: `1px solid ${index === 0 ? accent : "rgba(255,255,255,0.2)"}`,
                    color: index === 0 ? accent : "rgba(232,252,242,0.75)",
                  }}
                >
                  {badge}
                </span>
              ))}
            </div>
            <div
              style={{
                marginTop: 28,
                display: "flex",
                flexDirection: "column",
                fontSize: 70,
                lineHeight: 0.98,
                fontWeight: 800,
                letterSpacing: -3,
              }}
            >
              {titleLines.map((line, index) => (
                <span key={line} style={{ color: index === titleLines.length - 1 ? "rgb(94,240,203)" : undefined }}>
                  {line}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 28, display: "flex", maxWidth: 720, fontSize: 30, lineHeight: 1.35, color: "rgba(232,252,242,0.84)" }}>
              {subtitle}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              width: 300,
              height: 300,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 36,
              background: "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            <img src={getBrandSprite()} alt="Snivy" width={240} height={240} style={{ width: 240, height: 240 }} />
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
