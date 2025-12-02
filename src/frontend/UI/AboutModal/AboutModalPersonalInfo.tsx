import React from "react";
import { Form } from "react-bootstrap";
import { BaseColor } from "../../style/style.js";

interface AboutModalPersonalInfoProps {
  isEditing: boolean;
  username: string;
  onUsernameChange: (username: string) => void;
  userType: string;
  onUserTypeChange: (userType: string) => void;
  birthdate: string;
  onBirthdateChange: (birthdate: string) => void;
  user: any;
}

export function AboutModalPersonalInfo({
  isEditing,
  username,
  onUsernameChange,
  userType,
  onUserTypeChange,
  birthdate,
  onBirthdateChange,
  user,
}: AboutModalPersonalInfoProps) {
  return (
    <div style={{ marginTop: "30px" }}>
      <h5 style={{ color: BaseColor, marginBottom: "15px" }}>
        Personal Information
      </h5>
      <div
        style={{
          fontSize: "14px",
          backgroundColor: "#f0f8ff",
          padding: "15px",
          borderRadius: "8px",
        }}
      >
        {/* Username Field */}
        <div style={{ marginBottom: "15px" }}>
          <strong>Username:</strong>
          {isEditing ? (
            <Form.Control
              type="text"
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              placeholder="Enter your username"
              style={{ marginTop: "5px", maxWidth: "300px" }}
            />
          ) : (
            ` ${user?.username ? `@${user.username}` : "Not set"}`
          )}
          {isEditing && (
            <Form.Text className="text-muted">
              This is how other users will find and mention you.
            </Form.Text>
          )}
        </div>

        {/* User Type Field */}
        <div style={{ marginBottom: "15px" }}>
          <strong>User Type:</strong>
          {isEditing ? (
            <Form.Select
              value={userType}
              onChange={(e) => onUserTypeChange(e.target.value)}
              style={{ marginTop: "5px", maxWidth: "300px" }}
            >
              <option value="">Select...</option>
              <option value="Human">Human</option>
              <option value="Robot">Robot</option>
              <option value="Organization">Organization</option>
              <option value="Cyborg">Cyborg</option>
              <option value="Something else">Something else</option>
            </Form.Select>
          ) : (
            ` ${user?.userType || "Not specified"}`
          )}
        </div>

        {/* Birthdate Field */}
        <div style={{ marginBottom: "15px" }}>
          <strong>Birthdate:</strong>
          {isEditing ? (
            <Form.Control
              type="date"
              value={birthdate}
              onChange={(e) => onBirthdateChange(e.target.value)}
              style={{ marginTop: "5px", maxWidth: "300px" }}
            />
          ) : (
            ` ${
              user?.birthdate
                ? new Date(user.birthdate).toLocaleDateString()
                : "Not specified"
            }`
          )}
        </div>
      </div>
    </div>
  );
}
