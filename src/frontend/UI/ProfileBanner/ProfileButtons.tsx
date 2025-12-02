import React from "react";

interface ProfileButtonsProps {
  isViewingOtherUser: boolean;
  onAboutClick: () => void;
  onVerifyClick: () => void;
  onRelationshipClick: () => void;
}

export function ProfileButtons({ 
  isViewingOtherUser, 
  onAboutClick, 
  onVerifyClick, 
  onRelationshipClick 
}: ProfileButtonsProps) {
  
  const buttonStyle = {
    padding: "10px 20px",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    border: "1px solid rgba(255, 255, 255, 0.3)" as const,
    borderRadius: "20px",
    cursor: "pointer" as const,
    color: "white",
    fontWeight: "bold" as const,
    fontSize: "14px",
    transition: "background-color 0.2s ease",
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.3)";
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.2)";
  };

  return (
    <>
      {/* About Button - Show for all users including own profile */}
      <button
        onClick={onAboutClick}
        style={buttonStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        View About
      </button>

      {/* Verify Button - Only show if user is not viewing their own profile */}
      {isViewingOtherUser && (
        <button
          onClick={onVerifyClick}
          style={buttonStyle}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          Verify User
        </button>
      )}
    </>
  );
}
