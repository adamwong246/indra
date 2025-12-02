import React from "react";

interface ProfileInfoProps {
  displayName: string;
  user: any;
  onClick: () => void;
}

export function ProfileInfo({ displayName, user, onClick }: ProfileInfoProps) {
  return (
    <div style={{ flex: 1 }}>
      <h2 style={{ margin: 0, fontWeight: "bold" }}>{displayName}</h2>
      <p
        style={{ margin: "5px 0 0 0", opacity: 0.9, cursor: "pointer" }}
        onClick={onClick}
      >
        {user?.aboutMe ||
          user?.bio ||
          "This user hasn't written an about me yet."}
      </p>
    </div>
  );
}
