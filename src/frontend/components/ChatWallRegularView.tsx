import React from "react";
import { ChatInputForm } from "../UI/ChatInputForm.jsx";
import { ProfileBanner } from "../UI/ProfileBanner/ProfileBanner.jsx";
import { SubjectBanner } from "../UI/SubjectBanner.jsx";
import { ChatWallContent } from "../UI/ChatWallContent.jsx";

interface ChatWallRegularViewProps {
  isLoading: boolean;
  focusedPostId: string | null;
  focusedPost: any;
  displayPosts: any[];
  sortedPosts: any[];
  context: string;
  onReply: (postId: string) => void;
  onUserClick: ((user: any) => void) | null;
  scrollDirection: string;
  message: string;
  setMessage: (message: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
  showInputForm: boolean;
  profileUser: any;
  currentUser: any;
  focusedSubject: any;
  onShowSubjectModal: () => void;
  contentRef: React.RefObject<HTMLDivElement>;
}

export function ChatWallRegularView({
  isLoading,
  focusedPostId,
  focusedPost,
  displayPosts,
  sortedPosts,
  context,
  onReply,
  onUserClick,
  scrollDirection,
  message,
  setMessage,
  handleSubmit,
  showInputForm,
  profileUser,
  currentUser,
  focusedSubject,
  onShowSubjectModal,
  contentRef,
}: ChatWallRegularViewProps) {
  return (
    <>
      {/* Content area that scrolls */}
      <div 
        ref={contentRef}
        style={{ 
          flex: 1, 
          minHeight: 0, 
          overflow: "auto",
        }}
      >
        <ChatWallContent
          isLoading={isLoading}
          focusedPostId={focusedPostId}
          focusedPost={focusedPost}
          displayPosts={displayPosts}
          sortedPosts={sortedPosts}
          context={context}
          onReply={onReply}
          onUserClick={onUserClick}
          scrollDirection={scrollDirection}
        />
      </div>

      {/* Fixed footer section */}
      <div style={{ flexShrink: 0 }}>
        {/* Banners at the bottom */}
        {context === "profile" && !focusedPostId && (
          <div>
            <ProfileBanner user={profileUser} />
          </div>
        )}
        
        {context === "subject" && !focusedPostId && (
          <div>
            <SubjectBanner 
              subject={focusedSubject} 
              onShowSubjectModal={onShowSubjectModal}
            />
          </div>
        )}
        
        {/* Input form at the bottom for contexts that need it */}
        {showInputForm &&
          (context !== "profile" ||
            (profileUser &&
              currentUser &&
              profileUser.uid === currentUser.uid)) && (
            <div
              style={{
                backgroundColor: "white",
                borderTop: "1px solid #ddd",
                boxSizing: "border-box",
              }}
            >
              <ChatInputForm
                message={message}
                setMessage={setMessage}
                handleSubmit={handleSubmit}
                position="bottom"
                replyingTo={focusedPostId}
              />
            </div>
          )}
      </div>
    </>
  );
}
