import React from "react";
import { BaseColor } from "../../style/style.js";

interface AboutModalProfileInfoProps {
  // We can add props here if needed in the future
}

export function AboutModalProfileInfo({}: AboutModalProfileInfoProps) {
  return (
    <div style={{ marginTop: "30px" }}>
      <h5 style={{ color: BaseColor, marginBottom: "15px" }}>
        Profile Information
      </h5>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "15px",
          fontSize: "14px",
        }}
      >
        <div>
          <strong>Member since:</strong> January 2024
        </div>
        <div>
          <strong>Last active:</strong> Today
        </div>
        <div>
          <strong>Posts:</strong> 42
        </div>
        <div>
          <strong>Followers:</strong> 128
        </div>
      </div>
    </div>
  );
}
