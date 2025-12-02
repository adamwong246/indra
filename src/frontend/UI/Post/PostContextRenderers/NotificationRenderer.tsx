import React from "react";
import { PostAvatar } from "../PostAvatar";

interface NotificationRendererProps {
  post: any;
  onUserClick: () => void;
}

export function NotificationRenderer({ post, onUserClick }: NotificationRendererProps) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      <PostAvatar
        context="notifications"
        onClick={onUserClick}
        content={post.user.charAt(0)}
        cursorType={onUserClick && post.uid ? "pointer" : "default"}
      />
      <div style={{ flex: 1 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <strong
            style={{
              fontSize: "14px",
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
        <div
          style={{
            fontSize: "14px",
            color: "#495057",
            lineHeight: "1.4",
            marginTop: "4px",
          }}
        >
          {post.content}
        </div>
      </div>
    </div>
  );
}
