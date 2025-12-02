import React from "react";
import { Col } from "react-bootstrap";
import { LeftSidebar } from "./LeftSidebar";
import { BaseColor } from "../style/style";

export const LeftColumn = ({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (x: string) => unknown;
}) => {
  return (
    <Col
      xs={2}
      style={{
        backgroundColor: BaseColor,
        padding: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <LeftSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
    </Col>
  );
};
