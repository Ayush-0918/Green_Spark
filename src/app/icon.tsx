import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  const crestPath = path.join(
    process.cwd(),
    "public/brand/ctiemt-crest.png"
  );
  const crestBase64 = fs.readFileSync(crestPath).toString("base64");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFFFF",
          padding: "2px",
        }}
      >
        <img
          src={`data:image/png;base64,${crestBase64}`}
          alt="CT Group Crest"
          width={28}
          height={25}
          style={{ objectFit: "contain" }}
        />
      </div>
    ),
    size
  );
}
