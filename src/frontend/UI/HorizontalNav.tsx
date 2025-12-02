import React from "react";
import { BaseColor } from "../style/style";
import { NavButton } from "../components/HorizontalNav/NavButton";
import { createHoverHandlers } from "../components/HorizontalNav/navButtonUtils";

export function HorizontalNav({
  activeTab,
  setActiveTab,
  onMyProfileClick,
}: {
  activeTab: string;
  onMyProfileClick: () => any;
  setActiveTab: (s: string) => any;
}) {
  const handleProfileClick = () => {
    setActiveTab("profile");
    if (onMyProfileClick) {
      onMyProfileClick();
    }
  };

  const profileHoverHandlers = createHoverHandlers(activeTab === "profile");
  const notificationsHoverHandlers = createHoverHandlers(
    activeTab === "notifications"
  );
  const settingsHoverHandlers = createHoverHandlers(activeTab === "settings");

  return (
    <div
      style={{
        backgroundColor: BaseColor,
        padding: "10px 20px",
        borderBottom: "1px solid #611f69",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "15px",
          overflowX: "auto",
        }}
      >
        <NavButton
          label="My Profile"
          icon="👤 "
          isActive={activeTab === "profile"}
          onClick={handleProfileClick}
          onMouseEnter={profileHoverHandlers.onMouseEnter}
          onMouseLeave={profileHoverHandlers.onMouseLeave}
        />
        <NavButton
          label="Notifications"
          icon="🔔 "
          isActive={activeTab === "notifications"}
          onClick={() => setActiveTab("notifications")}
          onMouseEnter={notificationsHoverHandlers.onMouseEnter}
          onMouseLeave={notificationsHoverHandlers.onMouseLeave}
        />
        <NavButton
          label="Settings"
          icon="⚙️ "
          isActive={activeTab === "settings"}
          onClick={() => setActiveTab("settings")}
          onMouseEnter={settingsHoverHandlers.onMouseEnter}
          onMouseLeave={settingsHoverHandlers.onMouseLeave}
        />
      </div>
    </div>
  );
}
