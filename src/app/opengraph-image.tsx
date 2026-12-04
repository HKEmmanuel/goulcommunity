import { ImageResponse } from "next/og";

export const alt = "GOULCOMMUNITY — l'annuaire des universités et la communauté étudiante";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Image de partage (WhatsApp, Facebook, X, LinkedIn).
 *
 * Sans elle, un lien partagé s'affiche comme une ligne de texte grise. Dessinée
 * en code plutôt qu'en fichier binaire : elle reste nette et se met à jour avec
 * la charte.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "70px",
          background: "linear-gradient(135deg, #0b1220 0%, #202A8D 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 999,
              background: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 38,
              fontWeight: 900,
              color: "#202A8D",
            }}
          >
            G
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: -1 }}>
            GOULCOMMUNITY
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 900, lineHeight: 1.1, letterSpacing: -2 }}>
            Trouve ton école.
          </div>
          <div style={{ fontSize: 68, fontWeight: 900, lineHeight: 1.1, color: "#a9b2ee", letterSpacing: -2 }}>
            Choisis ton avenir.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 28, color: "#cbd5e1" }}>
            30 000 universités et grandes écoles · 223 pays
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              background: "#B45F2C",
              padding: "14px 26px",
              borderRadius: 999,
            }}
          >
            goulcommunity
          </div>
        </div>
      </div>
    ),
    size,
  );
}
