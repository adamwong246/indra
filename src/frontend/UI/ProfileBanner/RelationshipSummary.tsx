import React from "react";
import { getRelationshipSummary } from "./helpers.js";

interface RelationshipSummaryProps {
  relationship: string;
  onRelationshipClick: () => void;
}

export function RelationshipSummary({ relationship, onRelationshipClick }: RelationshipSummaryProps) {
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
      <div
        style={{
          padding: "8px 16px",
          color: "white",
          fontSize: "14px",
          textAlign: "center",
        }}
      >
        Status: <strong>{getRelationshipSummary(relationship)}</strong>
      </div>
      <button
        onClick={onRelationshipClick}
        style={buttonStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        Manage Relationship
      </button>
    </>
  );
}
