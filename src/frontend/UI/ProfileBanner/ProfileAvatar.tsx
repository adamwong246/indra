import React from "react";

interface ProfileAvatarProps {
  initials: string;
  onClick: () => void;
}

export function ProfileAvatar({ initials, onClick }: ProfileAvatarProps) {
  return (
    <div
      style={{
        width: "100px",
        height: "100px",
        borderRadius: "50%",
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "36px",
        fontWeight: "bold",
        border: "4px solid rgba(255, 255, 255, 0.3)",
        cursor: "pointer",
      }}
      onClick={onClick}
    >
      {initials}
    </div>
  );
}
