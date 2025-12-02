import React from "react";

interface DefaultRendererProps {
  post: any;
  onUserClick: () => void;
  renderRelationshipActions: () => React.ReactNode;
}

export function DefaultRenderer({ post, onUserClick, renderRelationshipActions }: DefaultRendererProps) {
  return (
    <>
      <div
        style={{
          fontWeight: "bold",
          cursor: onUserClick && post.uid ? "pointer" : "default",
          textDecoration: onUserClick && post.uid ? "underline" : "none",
        }}
        onClick={onUserClick}
      >
        {post.user}
      </div>
      <div>{post.content}</div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "10px",
        }}
      >
        <div style={{ fontSize: "12px", color: "#666" }}>{post.time}</div>
      </div>
      {renderRelationshipActions()}
    </>
  );
}
