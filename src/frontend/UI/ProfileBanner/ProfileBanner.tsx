import React, { useContext, useEffect, useState } from "react";
import { BackendContext } from "../../Backend.js";
import { User } from "../../data/store.js";
import { UserMetricsModal } from "../UserMetrics/UserMetricsModal.jsx";
import { AboutModal } from "../AboutModal/AboutModal.jsx";
import { RelationshipModal } from "../AboutModal/RelationshipModal.jsx";
import { ProfileAvatar } from "./ProfileAvatar.jsx";
import { ProfileButtons } from "./ProfileButtons.jsx";
import { ProfileInfo } from "./ProfileInfo.jsx";
import { RelationshipSummary } from "./RelationshipSummary.jsx";
import { useProfileData } from "./useProfileData.js";

export function ProfileBanner({ user }: { user: User }) {
  const backend = useContext(BackendContext);
  const [showMetricsModal, setShowMetricsModal] = useState(false);
  const [showRelationshipModal, setShowRelationshipModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const { currentUser, relationship, setRelationship } = useProfileData(
    backend,
    user
  );

  const displayName = user?.name || "John Doe";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const handleVerifyClick = () => {
    setShowMetricsModal(true);
  };

  const handleRelationshipClick = () => {
    setShowRelationshipModal(true);
  };

  const handleAboutClick = () => {
    setShowAboutModal(true);
  };

  const isViewingOtherUser =
    currentUser && user && currentUser.uid !== user.uid;

  return (
    <>
      <div
        style={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          borderRadius: "12px",
          padding: "30px",
          marginBottom: "20px",
          color: "white",
          display: "flex",
          alignItems: "center",
          gap: "20px",
          position: "relative",
        }}
      >
        <ProfileAvatar initials={initials} onClick={handleAboutClick} />

        <ProfileInfo
          displayName={displayName}
          user={user}
          onClick={handleAboutClick}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            alignItems: "flex-end",
          }}
        >
          {isViewingOtherUser && (
            <RelationshipSummary
              relationship={relationship}
              onRelationshipClick={handleRelationshipClick}
            />
          )}

          <ProfileButtons
            isViewingOtherUser={isViewingOtherUser}
            onAboutClick={handleAboutClick}
            onVerifyClick={handleVerifyClick}
            onRelationshipClick={handleRelationshipClick}
          />
        </div>
      </div>

      {/* User Metrics Modal */}
      <UserMetricsModal
        show={showMetricsModal}
        onHide={() => setShowMetricsModal(false)}
        targetUser={user}
        currentUser={currentUser}
      />

      {/* Relationship Modal */}
      <RelationshipModal
        show={showRelationshipModal}
        onHide={() => setShowRelationshipModal(false)}
        targetUser={user}
        currentUser={currentUser}
      />

      {/* About Modal */}
      <AboutModal
        show={showAboutModal}
        onHide={() => setShowAboutModal(false)}
        user={user}
      />
    </>
  );
}
