import React from "react";
import { Form, Button } from "react-bootstrap";
import { BaseColor } from "../../style/style.js";

interface AboutModalAboutSectionProps {
  isEditing: boolean;
  aboutMeText: string;
  onAboutMeTextChange: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
  user: any;
}

export function AboutModalAboutSection({
  isEditing,
  aboutMeText,
  onAboutMeTextChange,
  onSave,
  onCancel,
  user,
}: AboutModalAboutSectionProps) {
  return (
    <div style={{ padding: "0 20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "15px",
        }}
      >
        <h5 style={{ color: BaseColor, margin: 0 }}>About Me</h5>
      </div>

      {isEditing ? (
        <div>
          <Form.Control
            as="textarea"
            rows={4}
            value={aboutMeText}
            onChange={(e) => onAboutMeTextChange(e.target.value)}
            placeholder="Tell us about yourself..."
            style={{
              fontSize: "16px",
              lineHeight: "1.6",
              padding: "15px",
              borderRadius: "8px",
            }}
          />
          <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
            <Button variant="primary" onClick={onSave}>
              Save
            </Button>
            <Button variant="outline-secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p
          style={{
            fontSize: "16px",
            lineHeight: "1.6",
            color: "#333",
            backgroundColor: "#f8f9fa",
            padding: "15px",
            borderRadius: "8px",
          }}
        >
          {user?.aboutMe || "This user hasn't written an about me yet."}
        </p>
      )}
    </div>
  );
}
