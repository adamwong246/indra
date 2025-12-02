import React from "react";
import { Col } from "react-bootstrap";
import { User } from "../data/store";
import "../style/index.css";
import { HorizontalNav } from "./HorizontalNav";
import { MainContent } from "./MainContent";

export const CenterColumn = ({
  activeTab,
  focusedSubject,
  handleMyProfileClick,
  handleUserClick,
  profileUser,
  setActiveTab,
}: {
  activeTab: string;
  focusedSubject: string | null;
  handleMyProfileClick: () => unknown;
  handleUserClick: (item: any) => void;
  profileUser: User | null;
  setActiveTab: (s: string) => any;
}) => {
  return (
    <Col
      xs={7}
      style={{
        padding: 0,
        backgroundColor: "white",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <HorizontalNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onMyProfileClick={handleMyProfileClick}
      />
      <div
        id="scrolling-main-content-container"
        style={{ flex: 1, overflow: "auto" }}
      >
        <MainContent
          activeTab={activeTab}
          profileUser={profileUser}
          focusedSubject={focusedSubject}
          handleUserClick={handleUserClick}
          setActiveTab={setActiveTab}
        />
      </div>
    </Col>
  );
};
