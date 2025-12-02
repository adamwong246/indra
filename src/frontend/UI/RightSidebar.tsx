import React, { useState } from "react";
import { useDB } from "../contexts/DBContext";
import { BaseColor } from "../style/style";
import { useFilteredUsers } from "../hooks/useFilteredUsers";
import { useFilteredChatRooms } from "../hooks/useFilteredChatRooms";
import { ActiveChats } from "../components/RightSidebar/ActiveChats";
import { OnlineFriends } from "../components/RightSidebar/OnlineFriends";
import { OfflineFriends } from "../components/RightSidebar/OfflineFriends";

interface RightSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  activeTab,
  setActiveTab,
}) => {
  const [isActiveChatsOpen, setIsActiveChatsOpen] = useState<boolean>(true);
  const [isOnlineFriendsOpen, setIsOnlineFriendsOpen] = useState<boolean>(true);
  const [isOfflineFriendsOpen, setIsOfflineFriendsOpen] =
    useState<boolean>(true);

  const { currentUser, chatRooms, users } = useDB();
  const filteredUsers = useFilteredUsers(users, currentUser);
  const filteredChatRooms = useFilteredChatRooms(
    chatRooms,
    filteredUsers,
    currentUser
  );

  const handleMouseEnter = (
    e: React.MouseEvent<HTMLDivElement>,
    roomId: string
  ) => {
    if (activeTab !== roomId) {
      const target = e.currentTarget;
      target.style.backgroundColor = "#611f69";
      target.style.borderLeftColor = "#ffffff";
    }
  };

  const handleMouseLeave = (
    e: React.MouseEvent<HTMLDivElement>,
    roomId: string
  ) => {
    if (activeTab !== roomId) {
      const target = e.currentTarget;
      target.style.backgroundColor = "transparent";
      target.style.borderLeftColor = "transparent";
    }
  };

  return (
    <div
      style={{
        backgroundColor: BaseColor,
        padding: "20px 0",
        borderLeft: "1px solid #611f69",
        overflowY: "auto",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <ActiveChats
        isOpen={isActiveChatsOpen}
        onToggle={() => setIsActiveChatsOpen(!isActiveChatsOpen)}
        chatRooms={filteredChatRooms}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      />

      <OnlineFriends
        isOpen={isOnlineFriendsOpen}
        onToggle={() => setIsOnlineFriendsOpen(!isOnlineFriendsOpen)}
        users={filteredUsers}
        chatRooms={chatRooms}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        currentUserId={currentUser?.uid}
      />

      <OfflineFriends
        isOpen={isOfflineFriendsOpen}
        onToggle={() => setIsOfflineFriendsOpen(!isOfflineFriendsOpen)}
        users={filteredUsers}
        chatRooms={chatRooms}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        currentUserId={currentUser?.uid}
      />
    </div>
  );
};
