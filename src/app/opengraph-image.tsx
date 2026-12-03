import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import { EVENT_CONFIG } from "@/config/event";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const ctitLogoB64 = fs
    .readFileSync(path.join(process.cwd(), "public/brand/ctit-logo.png"))
    .toString("base64");
  const ct30LogoB64 = fs
    .readFileSync(path.join(process.cwd(), "public/brand/ct-30-years.jpg"))
    .toString("base64");
  const iicLogoB64 = fs
    .readFileSync(path.join(process.cwd(), "public/brand/iic-logo-official.jpg"))
    .toString("base64");
  const campusB64 = fs
    .readFileSync(path.join(process.cwd(), "public/images/ct-campus-aerial.jpg"))
    .toString("base64");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#123D2B",
          color: "#FCFCF5",
          padding: "56px",
          position: "relative",
          border: "8px solid #0A1F15",
        }}
      >
        <img
          src={`data:image/jpeg;base64,${campusB64}`}
          alt=""
          width={1200}
          height={630}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.22,
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              backgroundColor: "#FFFFFF",
              padding: "10px 18px",
              border: "2px solid #0A1F15",
            }}
          >
            <img
              src={`data:image/png;base64,${ctitLogoB64}`}
              alt="CT Institute of Technology, Punjab"
              width={108}
              height={96}
              style={{ objectFit: "contain" }}
            />
            <div
              style={{
                width: "2px",
                height: "72px",
                backgroundColor: "#0A1F15",
                opacity: 0.2,
              }}
            />
            <img
              src={`data:image/jpeg;base64,${ct30LogoB64}`}
              alt="CT Group 30+ Years — Trust That Stands"
              width={192}
              height={96}
              style={{ objectFit: "contain" }}
            />
            <div
              style={{
                width: "2px",
                height: "72px",
                backgroundColor: "#0A1F15",
                opacity: 0.2,
              }}
            />
            <img
              src={`data:image/jpeg;base64,${iicLogoB64}`}
              alt="Institution's Innovation Council"
              width={136}
              height={96}
              style={{ objectFit: "contain" }}
            />
          </div>
          <span
            style={{
              fontSize: "20px",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#C5E86C",
            }}
          >
            {EVENT_CONFIG.dates.eventDateDisplay}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: "22px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#C5E86C",
            }}
          >
            {EVENT_CONFIG.name}
          </div>
          <div
            style={{
              fontSize: "68px",
              lineHeight: 1.05,
              fontWeight: 700,
              color: "#FCFCF5",
            }}
          >
            Small Ideas. Big Impact. Greener Tomorrow.
          </div>
          <div style={{ fontSize: "24px", color: "#DDEBDD" }}>
            {EVENT_CONFIG.organizer.full}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid rgba(252,252,245,0.28)",
            paddingTop: "20px",
            fontSize: "20px",
            position: "relative",
          }}
        >
          <span>{EVENT_CONFIG.participation.format}</span>
          <span
            style={{
              backgroundColor: "#C5E86C",
              color: "#0A1F15",
              padding: "10px 20px",
              border: "2px solid #0A1F15",
              fontWeight: 700,
            }}
          >
            Deadline: {EVENT_CONFIG.dates.deadlineDisplay}
          </span>
        </div>
      </div>
    ),
    size
  );
}
