import React from "react";
import { BaseColor } from "../../style/style.js";

interface AboutModalAvatarProps {
  user: any;
}

export function AboutModalAvatar({ user }: AboutModalAvatarProps) {
  return (
    <div style={{ textAlign: "center", marginBottom: "30px" }}>
      <div
        style={{
          width: "100px",
          height: "100px",
          borderRadius: "50%",
          backgroundColor: BaseColor,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontSize: "36px",
          fontWeight: "bold",
          marginBottom: "20px",
        }}
      >
        {user?.name?.charAt(0) || "U"}
      </div>
      <h4>{user?.name}</h4>
    </div>
  );
}
