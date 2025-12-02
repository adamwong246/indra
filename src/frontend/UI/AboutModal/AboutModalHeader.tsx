import React from "react";
import { Modal, Button } from "react-bootstrap";
import { BaseColor } from "../../style/style.js";

interface AboutModalHeaderProps {
  user: any;
  isOwnProfile: boolean;
  isEditing: boolean;
  onEditClick: () => void;
  onHide: () => void;
}

export function AboutModalHeader({
  user,
  isOwnProfile,
  isEditing,
  onEditClick,
  onHide,
}: AboutModalHeaderProps) {
  return (
    <Modal.Header closeButton>
      <Modal.Title>About {user?.name}</Modal.Title>
      {isOwnProfile && !isEditing && (
        <Button
          variant="outline-primary"
          size="sm"
          onClick={onEditClick}
          style={{ marginLeft: "10px" }}
        >
          Edit
        </Button>
      )}
    </Modal.Header>
  );
}
