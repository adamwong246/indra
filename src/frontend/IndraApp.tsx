import React, { useContext, useEffect, useState } from "react";
import { Container, Row } from "react-bootstrap";
import { BackendContext } from "./Backend";
import { CenterColumn } from "./UI/CenterColumn";
import { LeftColumn } from "./UI/LeftColumn";
import { RightColumn } from "./UI/RightColunm";
import { User } from "./data/store";
import "./style/style";

export function IndraApp() {
  const [activeTab, setActiveTab] = useState("profile");
  const [profileUser, setProfileUser] = useState<User | null>(null); // Track which user's profile to show
  const backend = useContext(BackendContext);
  // const { currentUser, chatRooms } = useDB();
  // const scrollTimeoutRef = useRef(null);

  const [focusedSubject, setFocusedSubject] = useState<string | null>(null);

  const handleUserClick = async (item: {
    type: string;
    subject: string;
    uid: string;
  }) => {
    if (item.type === "subject") {
      // If the full subject data is already available, use it
      if (item.subject) {
        setFocusedSubject(item.subject);
        setActiveTab("subject");
      } else {
        try {
          const subject = await backend.getSubject(item.uid);
          setFocusedSubject(subject);
          setActiveTab("subject");
        } catch (error) {
          console.error("Error fetching subject:", error);
          // Fallback to basic data
          const fallbackSubject = { id: item.uid, name: item.name };
          setFocusedSubject(fallbackSubject);
          setActiveTab("subject");
        }
      }
    } else {
      setProfileUser(item);
      setActiveTab("profile");
    }
  };

  const handleMyProfileClick = () => {
    setProfileUser(null); // Reset to show current user's profile
    setActiveTab("profile");
  };

  // Scroll to bottom when activeTab changes
  useEffect(() => {
    const timer = setTimeout(() => {
      const scrollingElement = document.getElementById(
        "scrolling-main-content-container"
      );
      if (scrollingElement) {
        scrollingElement.scrollTop = scrollingElement.scrollHeight;
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [activeTab]);

  return (
    <Container
      fluid
      style={{
        height: "100vh",
        padding: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Row style={{ flex: 1, margin: 0, overflow: "hidden" }}>
        <LeftColumn activeTab={activeTab} setActiveTab={setActiveTab} />

        <CenterColumn
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          handleMyProfileClick={handleMyProfileClick}
          profileUser={profileUser}
          focusedSubject={focusedSubject}
          handleUserClick={handleUserClick}
        />

        <RightColumn activeTab={activeTab} setActiveTab={setActiveTab} />
      </Row>
    </Container>
  );
}
