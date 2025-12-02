import React from "react";
import { PostAvatar } from "../PostAvatar";

interface FriendsRendererProps {
  post: any;
  onUserClick: () => void;
}

export function FriendsRenderer({ post, onUserClick }: FriendsRendererProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        marginBottom: "10px",
      }}
    >
      <PostAvatar
        context="friends"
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
              fontSize: "16px",
              cursor: onUserClick && post.uid ? "pointer" : "default",
              textDecoration: onUserClick && post.uid ? "underline" : "none",
            }}
            onClick={onUserClick}
          >
            {post.user}
          </strong>
          <div
            style={{
              fontSize: "12px",
              color: post.time === "Online" ? "#28a745" : "#666",
              fontWeight: post.time === "Online" ? "bold" : "normal",
            }}
          >
            {post.time}
          </div>
        </div>
        {post.mutualFriends && (
          <div
            style={{
              fontSize: "14px",
              color: "#6c757d",
              marginBottom: "5px",
            }}
          >
            {post.mutualFriends} mutual friends
          </div>
        )}
        <div
          style={{
            fontSize: "14px",
            color: "#495057",
            lineHeight: "1.4",
          }}
        >
          {post.content}
        </div>
      </div>
    </div>
  );
}
