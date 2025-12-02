import React from "react";
import { PostAvatar } from "../PostAvatar";

interface ProfileRendererProps {
  post: any;
  onUserClick: () => void;
  renderRelationshipActions: () => React.ReactNode;
}

export function ProfileRenderer({ post, onUserClick, renderRelationshipActions }: ProfileRendererProps) {
  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: "5px",
        }}
      >
        <PostAvatar
          context="profile"
          onClick={onUserClick}
          content={post.user.charAt(0)}
          cursorType={onUserClick && post.uid ? "pointer" : "default"}
        />
        <div>
          <strong
            style={{
              cursor: onUserClick && post.uid ? "pointer" : "default",
              textDecoration: onUserClick && post.uid ? "underline" : "none",
            }}
            onClick={onUserClick}
          >
            {post.user}
          </strong>
          <div style={{ fontSize: "12px", color: "#666" }}>
            {post.time}
          </div>
        </div>
      </div>
      <div style={{ marginLeft: "42px" }}>
        {post.content}
        <div style={{ marginTop: "10px" }}>
          {renderRelationshipActions()}
        </div>
      </div>
    </>
  );
}
