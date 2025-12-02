import React from "react";
import { BaseColor } from "../../style/style.js";

interface PostAvatarProps {
  context: string;
  onClick: () => void;
  content: string;
  cursorType?: "pointer" | "default";
}

export function PostAvatar({ context, onClick, content, cursorType = "default" }: PostAvatarProps) {
  const getAvatarStyle = (context: string) => {
    const baseStyle = {
      borderRadius: "50%",
      backgroundColor: BaseColor,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "white",
      fontWeight: "bold",
      flexShrink: 0,
      cursor: cursorType,
    };

    switch (context) {
      case "notifications":
        return {
          ...baseStyle,
          width: "32px",
          height: "32px",
          marginRight: "12px",
          fontSize: "14px",
        };
      case "friends":
        return {
          ...baseStyle,
          width: "48px",
          height: "48px",
          marginRight: "15px",
          fontSize: "18px",
        };
      case "profile":
      case "search":
      case "recommendations":
        return {
          ...baseStyle,
          width: "32px",
          height: "32px",
          marginRight: "10px",
          fontSize: "14px",
        };
      default:
        return baseStyle;
    }
  };

  const style = getAvatarStyle(context);
  
  return (
    <div style={style} onClick={onClick}>
      {content}
    </div>
  );
}
