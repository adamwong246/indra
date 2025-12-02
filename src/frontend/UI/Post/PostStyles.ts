import { BaseColor } from "../../style/style.js";

export function getPostStyle(context: string, post: any) {
  if (context === "notifications") {
    // Different background colors based on notification subtype
    let backgroundColor = "#f8f9fa";
    let borderColor = "#e9ecef";

    if (post.subtype === "like") {
      backgroundColor = "#fff3cd";
      borderColor = "#ffeaa7";
    } else if (post.subtype === "follow") {
      backgroundColor = "#d1ecf1";
      borderColor = "#bee5eb";
    } else if (post.subtype === "comment") {
      backgroundColor = "#d4edda";
      borderColor = "#c3e6cb";
    } else if (post.subtype === "trending") {
      backgroundColor = "#f8d7da";
      borderColor = "#f5c6cb";
    } else if (post.subtype === "mention") {
      backgroundColor = "#e2e3e5";
      borderColor = "#d6d8db";
    } else if (post.subtype === "digest") {
      backgroundColor = "#cce7ff";
      borderColor = "#b3d9ff";
    } else if (post.subtype === "event") {
      backgroundColor = "#fff0f6";
      borderColor = "#ffdeeb";
    } else if (post.subtype === "friend_joined") {
      backgroundColor = "#f0f8ff";
      borderColor = "#e1f5fe";
    }

    return {
      margin: "10px 0",
      padding: "15px",
      borderRadius: "8px",
      backgroundColor: backgroundColor,
      maxWidth: "100%",
      border: `1px solid ${borderColor}`,
    };
  } else if (
    context === "friends" ||
    context === "blocked" ||
    context === "following"
  ) {
    return {
      margin: "10px 0",
      padding: "15px",
      borderRadius: "8px",
      backgroundColor: "#f8f9fa",
      maxWidth: "100%",
      border: "1px solid #e9ecef",
    };
  } else if (context === "profile" || context === "search") {
    return {
      margin: "10px 0",
      padding: "10px",
      borderRadius: "8px",
      backgroundColor: "#f5f5f5",
      maxWidth: "100%",
    };
  } else if (context === "feed") {
    return {
      margin: "10px 0",
      padding: "10px",
      borderRadius: "8px",
      backgroundColor: post.user === "You" ? "#e3f2fd" : "#f5f5f5",
      alignSelf: post.user === "You" ? "flex-end" : "flex-start",
      maxWidth: "70%",
      marginLeft: post.user === "You" ? "auto" : "0",
      marginRight: post.user === "You" ? "0" : "auto",
    };
  } else if (context === "recommendations") {
    return {
      margin: "10px 0",
      padding: "15px",
      borderRadius: "8px",
      backgroundColor: "#f0f8ff",
      maxWidth: "100%",
      border: "1px solid #d1ecf1",
    };
  } else {
    return {
      margin: "10px 0",
      padding: "10px",
      borderRadius: "8px",
      backgroundColor: post.user === "You" ? "#e3f2fd" : "#f5f5f5",
      alignSelf: post.user === "You" ? "flex-end" : "flex-start",
      maxWidth: "70%",
      marginLeft: post.user === "You" ? "auto" : "0",
      marginRight: post.user === "You" ? "0" : "auto",
    };
  }
}

export function getAvatarStyle(context: string, baseColor: string) {
  const baseStyle = {
    borderRadius: "50%",
    backgroundColor: baseColor,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
    fontWeight: "bold",
    flexShrink: 0,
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
}
