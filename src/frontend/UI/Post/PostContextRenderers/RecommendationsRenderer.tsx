import React from "react";
import { PostAvatar } from "../PostAvatar";
import { BaseColor } from "../../../style/style.js";

interface RecommendationsRendererProps {
  post: any;
  onUserClick: () => void;
  onReply: () => void;
}

export function RecommendationsRenderer({ post, onUserClick, onReply }: RecommendationsRendererProps) {
  const getAvatarContent = () => {
    if (post.type === "user-recommendation") return "👤";
    if (post.type === "room-recommendation") return "💬";
    return "📝";
  };

  const handleJoinChat = () => {
    alert(`Joining ${post.room?.name || "chat room"}`);
  };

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
          context="recommendations"
          onClick={onUserClick}
          content={getAvatarContent()}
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
            {post.user || "System"}
          </strong>
          <div style={{ fontSize: "12px", color: "#666" }}>
            {post.time}
          </div>
        </div>
      </div>
      <div style={{ marginLeft: "42px" }}>
        {post.content}
        <div style={{ marginTop: "10px" }}>
          {post.type === "user-recommendation" && (
            <button
              onClick={() => {}}
              style={{
                marginRight: "5px",
                fontSize: "12px",
                padding: "5px 10px",
                backgroundColor: BaseColor,
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Follow
            </button>
          )}
          {post.type === "room-recommendation" && (
            <button
              onClick={handleJoinChat}
              style={{
                fontSize: "12px",
                padding: "5px 10px",
                backgroundColor: BaseColor,
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Join Chat
            </button>
          )}
          {post.type === "post-recommendation" && (
            <button
              onClick={onReply}
              style={{
                fontSize: "12px",
                padding: "5px 10px",
                backgroundColor: "transparent",
                border: "1px solid #ddd",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Reply
            </button>
          )}
        </div>
      </div>
    </>
  );
}
