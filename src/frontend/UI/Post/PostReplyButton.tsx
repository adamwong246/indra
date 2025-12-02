import React from "react";

interface PostReplyButtonProps {
  onClick: () => void;
}

export function PostReplyButton({ onClick }: PostReplyButtonProps) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        marginBottom: "5px",
      }}
    >
      <button
        onClick={onClick}
        style={{
          fontSize: "12px",
          padding: "2px 8px",
          backgroundColor: "transparent",
          border: "1px solid #ddd",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        Reply
      </button>
    </div>
  );
}
