import React from "react";
import { PostAvatar } from "../PostAvatar";
import { BaseColor } from "../../../style/style.js";

interface SearchRendererProps {
  post: any;
  onUserClick: () => void;
  onSubjectClick: () => void;
  onReply: () => void;
}

export function SearchRenderer({ post, onUserClick, onSubjectClick, onReply }: SearchRendererProps) {
  const getAvatarContent = () => {
    if (post.type === "search-user") return "👤";
    if (post.type === "search-subject") return "📚";
    return "📝";
  };

  const handleAvatarClick = () => {
    if (post.type === "search-subject") {
      onSubjectClick();
    } else {
      onUserClick();
    }
  };

  const handleNameClick = () => {
    if (post.type === "search-subject") {
      onSubjectClick();
    } else {
      onUserClick();
    }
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
          context="search"
          onClick={handleAvatarClick}
          content={getAvatarContent()}
          cursorType={
            (onUserClick && post.uid) || (onUserClick && post.type === "search-subject")
              ? "pointer"
              : "default"
          }
        />
        <div>
          <strong
            style={{
              cursor:
                (onUserClick && post.uid) || (onUserClick && post.type === "search-subject")
                  ? "pointer"
                  : "default",
              textDecoration:
                (onUserClick && post.uid) || (onUserClick && post.type === "search-subject")
                  ? "underline"
                  : "none",
            }}
            onClick={handleNameClick}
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
          {post.type === "search-user" && (
            <button
              onClick={onUserClick}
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
              View Profile
            </button>
          )}
          {post.type === "search-subject" && (
            <button
              onClick={onSubjectClick}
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
              View Subject
            </button>
          )}
          {post.type === "search-post" && (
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
