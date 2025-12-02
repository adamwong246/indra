import React from "react";

interface PostRelationshipProps {
  currentUser: any;
  post: any;
  context: string;
  relationship: string;
  onRelationshipAction: (action: string) => Promise<void>;
}

export function PostRelationship({
  currentUser,
  post,
  context,
  relationship,
  onRelationshipAction,
}: PostRelationshipProps) {
  // Only show relationship actions for user posts in specific contexts
  if (
    !currentUser ||
    post.uid === currentUser.uid ||
    post.uid === "system" ||
    (context !== "friends" && context !== "blocked" && context !== "following")
  )
    return null;

  switch (relationship) {
    case "none":
      return (
        <div style={{ marginTop: "10px" }}>
          <button
            onClick={() => onRelationshipAction("follow")}
            style={{
              marginRight: "5px",
              fontSize: "12px",
              padding: "5px 10px",
            }}
          >
            Follow
          </button>
          <button
            onClick={() => onRelationshipAction("block")}
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            Block
          </button>
        </div>
      );
    case "following":
      return (
        <div style={{ marginTop: "10px" }}>
          <span
            style={{ fontSize: "12px", color: "#666", marginRight: "10px" }}
          >
            Following
          </span>
          <button
            onClick={() => onRelationshipAction("unfollow")}
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            Unfollow
          </button>
        </div>
      );
    case "followed-by":
      return (
        <div style={{ marginTop: "10px" }}>
          <span
            style={{ fontSize: "12px", color: "#666", marginRight: "10px" }}
          >
            Follows you
          </span>
          <button
            onClick={() => onRelationshipAction("follow")}
            style={{
              marginRight: "5px",
              fontSize: "12px",
              padding: "5px 10px",
            }}
          >
            Follow back
          </button>
          <button
            onClick={() => onRelationshipAction("block")}
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            Block
          </button>
        </div>
      );
    case "friends":
      return (
        <div style={{ marginTop: "10px" }}>
          <span
            style={{ fontSize: "12px", color: "#666", marginRight: "10px" }}
          >
            Friends
          </span>
          <button
            onClick={() => onRelationshipAction("unfollow")}
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            Unfriend
          </button>
        </div>
      );
    case "blocked":
      return (
        <div style={{ marginTop: "10px" }}>
          <span
            style={{ fontSize: "12px", color: "#666", marginRight: "10px" }}
          >
            Blocked
          </span>
          <button
            onClick={() => onRelationshipAction("unblock")}
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            Unblock
          </button>
        </div>
      );
    default:
      return null;
  }
}
