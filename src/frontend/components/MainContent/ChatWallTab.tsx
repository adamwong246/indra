import React from "react";
import { ChatWall } from "../../UI/ChatWall";

interface ChatWallTabProps {
  showInputForm: boolean;
  context: string;
  room?: string;
  profileUser?: any;
  focusedSubject?: any;
  onUserClick: (item: any) => void;
  postRefreshKey?: number;
  keySuffix?: string;
}

export const ChatWallTab: React.FC<ChatWallTabProps> = ({
  showInputForm,
  context,
  room,
  profileUser,
  focusedSubject,
  onUserClick,
  postRefreshKey = 0,
  keySuffix,
}) => {
  const key = room 
    ? `chat-${room}-${postRefreshKey}`
    : keySuffix 
    ? `${context}-${keySuffix}-${postRefreshKey}`
    : `${context}-${postRefreshKey}`;

  return (
    <ChatWall
      key={key}
      showInputForm={showInputForm}
      context={context}
      scrollDirection="down"
      room={room}
      profileUser={profileUser}
      focusedSubject={focusedSubject}
      onUserClick={onUserClick}
    />
  );
};
