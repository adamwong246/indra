import React, { useState } from "react";
import { Tab } from "react-bootstrap";
import { ChatWallTab } from "../components/MainContent/ChatWallTab";
import { NeighborsTab } from "../components/MainContent/NeighborsTab";
import { SearchTab } from "../components/MainContent/SearchTab";
import { ChatRoom, User } from "../data/store";
import { useDB } from "../contexts/DBContext";
import { Settings } from "./Settings";
import { SubjectsList } from "./SubjectsList";

interface MainContentProps {
  activeTab: string;
  profileUser: User | null;
  focusedSubject: any;
  handleUserClick: (item: any) => void;
  postRefreshKey?: number;
}

export const MainContent: React.FC<MainContentProps> = ({
  activeTab,
  profileUser,
  focusedSubject,
  handleUserClick,
  postRefreshKey = 0,
}) => {
  const { currentUser, chatRooms } = useDB();
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const handleSearch = (results: any[]) => {
    setSearchResults(results);
  };

  const handleSearchItemClick = (result: any) => {
    if (result.type === "user") {
      handleUserClick({
        type: "user",
        uid: result.data.uid,
        name: result.data.name,
      });
    } else if (result.type === "subject") {
      handleUserClick({
        type: "subject",
        uid: result.data.id,
        name: result.data.name,
      });
    } else {
      alert(`Post: ${result.data.text}`);
    }
  };

  return (
    <div style={{ padding: "20px", minHeight: "100%" }}>
      <Tab.Content>
        <Tab.Pane active={activeTab === "about"}>
          {/* <LandingPage /> */}
          landing page was here
        </Tab.Pane>

        <Tab.Pane active={activeTab === "profile"}>
          <ChatWallTab
            showInputForm={true}
            context="profile"
            profileUser={profileUser || currentUser}
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "subject"}>
          <ChatWallTab
            showInputForm={true}
            context="subject"
            focusedSubject={focusedSubject}
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="subject"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "feed"}>
          <ChatWallTab
            showInputForm={true}
            context="feed"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="feed"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "recommendations"}>
          <ChatWallTab
            showInputForm={false}
            context="recommendations"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="recommendations"
          />
        </Tab.Pane>

        {chatRooms.map((room: ChatRoom) => (
          <Tab.Pane key={room.id} active={activeTab === room.id}>
            <ChatWallTab
              showInputForm={true}
              context="chat"
              room={room.id}
              onUserClick={handleUserClick}
              postRefreshKey={postRefreshKey}
            />
          </Tab.Pane>
        ))}

        <Tab.Pane active={activeTab === "popular"}>
          <SearchTab
            onSearch={handleSearch}
            searchResults={searchResults}
            onItemClick={handleSearchItemClick}
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "friends"}>
          <ChatWallTab
            showInputForm={false}
            context="friends"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="friends"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "notifications"}>
          <ChatWallTab
            showInputForm={false}
            context="notifications"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="notifications"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "blocked"}>
          <ChatWallTab
            showInputForm={false}
            context="blocked"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="blocked"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "following"}>
          <ChatWallTab
            showInputForm={false}
            context="following"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="following"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "followers"}>
          <ChatWallTab
            showInputForm={false}
            context="followers"
            onUserClick={handleUserClick}
            postRefreshKey={postRefreshKey}
            keySuffix="followers"
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "neighbors"}>
          <NeighborsTab />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "subjects"}>
          <SubjectsList 
            onSubjectClick={(subject) => {
              // Set focusedSubject and switch to subject tab
              // We need to update the parent component to handle this
              // Since MainContent doesn't control activeTab directly, we need to pass this up
              // For now, we'll use handleUserClick which is passed from parent
              handleUserClick({
                type: "subject",
                uid: subject.id,
                name: subject.name,
              });
            }}
          />
        </Tab.Pane>

        <Tab.Pane active={activeTab === "settings"}>
          <Settings />
        </Tab.Pane>
      </Tab.Content>
    </div>
  );
};
