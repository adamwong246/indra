import React from "react";
import { Col } from "react-bootstrap";
import "../style/index.css";
import { RightSidebar } from "./RightSidebar";

export const RightColumn = ({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (x: string) => unknown;
}) => {
  return (
    <Col
      xs={3}
      style={{ padding: 0, display: "flex", flexDirection: "column" }}
    >
      <RightSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
    </Col>
  );
};
