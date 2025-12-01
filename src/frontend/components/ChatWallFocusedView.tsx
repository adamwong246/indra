import React from "react";
import { ChatInputForm } from "../UI/ChatInputForm.jsx";
import { FocusedPostBanner } from "../UI/FocusedPostBanner.jsx";
import { ChatWallContent } from "../UI/ChatWallContent.jsx";

interface ChatWallFocusedViewProps {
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
  onBack: () => void;
  onShowLikabilityModal: () => void;
  contentRef: React.RefObject<HTMLDivElement>;
}

export function ChatWallFocusedView({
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
  onBack,
  onShowLikabilityModal,
  contentRef,
}: ChatWallFocusedViewProps) {
  return (
    <>
      {/* Scrollable content area for replies */}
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
      
      {/* Reply input form */}
      {showInputForm && (
        <div style={{ flexShrink: 0 }}>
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
        </div>
      )}
      
      {/* Focused post at the very bottom */}
      <div style={{ flexShrink: 0 }}>
        <FocusedPostBanner
          focusedPost={focusedPost}
          onBack={onBack}
          onShowLikabilityModal={onShowLikabilityModal}
        />
      </div>
    </>
  );
}
