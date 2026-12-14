import { ImageResponse } from "next/og";

// The card WhatsApp and others show for any Hayyna link (pages add their own title and description).
export const alt = "Hayyna: what's on in your town";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80,
        background: "linear-gradient(135deg, #0b7a75 0%, #0e5f5b 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", gap: 18, marginBottom: 40 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 54, height: 54, borderRadius: 27, background: i === 1 ? "#f5c26b" : "rgba(255,255,255,0.85)" }} />
          ))}
        </div>
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -3 }}>Hayyna</div>
        <div style={{ fontSize: 40, opacity: 0.9, marginTop: 12 }}>What&apos;s on in your town this week</div>
        <div style={{ fontSize: 30, opacity: 0.75, marginTop: 28 }}>Madinat Zayed · Al Dhannah · Al Dhafra</div>
      </div>
    ),
    size,
  );
}
