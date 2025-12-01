import React, { useRef, useEffect } from "react";
import { usePosts } from "../usePosts.js";
import { LikabilityModal } from "./LikabilityModal.jsx";
import { SubjectModal } from "./SubjectModal.jsx";
import { sortPosts as sortPostsUtil } from "../utils/sortPosts.js";
import { getEffectiveScrollDirection } from "../utils/scrollDirection.js";
import { useChatWall } from "../hooks/useChatWall.js";
import { ChatWallSearchHeader } from "../components/ChatWallSearchHeader.jsx";
import { ChatWallFocusedView } from "../components/ChatWallFocusedView.jsx";
import { ChatWallRegularView } from "../components/ChatWallRegularView.jsx";

export function ChatWall({
  showInputForm = false,
  context = "profile",
  scrollDirection = "down",
  room = null,
  profileUser = null,
  focusedSubject = null,
  onUserClick = null,
}) {
  // Use posts
  const { posts, addPost, isLoading } = usePosts(context, room, profileUser);

  // Use custom hook for state management
  const {
    message,
    setMessage,
    searchResults,
    focusedPostId,
    focusedPost,
    showLikabilityModal,
    setShowLikabilityModal,
    showSubjectModal,
    setShowSubjectModal,
    userLikabilityScore,
    setUserLikabilityScore,
    averageLikability,
    setAverageLikability,
    currentUser,
    handleReply,
    handleBack,
    handleSearch,
    shouldAutoScrollRef,
  } = useChatWall({
    initialContext: context,
    initialRoom: room,
    initialProfileUser: profileUser,
    initialFocusedSubject: focusedSubject,
    initialShowInputForm: showInputForm,
  });

  const contentRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      addPost(message, focusedPostId);
      setMessage("");
    }
  };

  const displayPosts = searchResults || posts;

  // Determine effective scroll direction
  const effectiveScrollDirection = getEffectiveScrollDirection(
    focusedPostId,
    scrollDirection
  );

  // Sort posts based on effective scroll direction
  const sortedPosts = sortPostsUtil(displayPosts, effectiveScrollDirection);

  // Handle reply with displayPosts
  const handleReplyWithPosts = (postId) => {
    handleReply(postId, displayPosts);
  };

  // Scroll to appropriate position when component first mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      const scrollingElement = document.getElementById(
        "scrolling-main-content-container"
      );
      if (scrollingElement) {
        if (focusedPostId) {
          scrollingElement.scrollTop = 0;
        } else {
          scrollingElement.scrollTop = scrollingElement.scrollHeight;
        }
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedPostId]);

  // Scroll to appropriate position when posts are loaded or updated
  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        const scrollingElement = document.getElementById(
          "scrolling-main-content-container"
        );
        if (scrollingElement && shouldAutoScrollRef.current) {
          if (focusedPostId) {
            scrollingElement.scrollTop = 0;
          } else {
            scrollingElement.scrollTop = scrollingElement.scrollHeight;
          }
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [posts, isLoading, focusedPostId, searchResults]);

  // Track user scrolling to determine if we should auto-scroll
  useEffect(() => {
    const scrollingElement = document.getElementById(
      "scrolling-main-content-container"
    );
    if (!scrollingElement) return;

    const handleScroll = () => {
      const threshold = 100;
      const isNearBottom =
        scrollingElement.scrollHeight -
          scrollingElement.scrollTop -
          scrollingElement.clientHeight <
        threshold;
      shouldAutoScrollRef.current = isNearBottom;
    };

    scrollingElement.addEventListener("scroll", handleScroll);
    return () => scrollingElement.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        position: "relative",
      }}
    >
      <ChatWallSearchHeader context={context} onSearch={handleSearch} />

      {focusedPostId ? (
        <ChatWallFocusedView
          isLoading={isLoading}
          focusedPostId={focusedPostId}
          focusedPost={focusedPost}
          displayPosts={displayPosts}
          sortedPosts={sortedPosts}
          context={context}
          onReply={handleReplyWithPosts}
          onUserClick={onUserClick}
          scrollDirection={effectiveScrollDirection}
          message={message}
          setMessage={setMessage}
          handleSubmit={handleSubmit}
          showInputForm={showInputForm}
          onBack={handleBack}
          onShowLikabilityModal={() => setShowLikabilityModal(true)}
          contentRef={contentRef}
        />
      ) : (
        <ChatWallRegularView
          isLoading={isLoading}
          focusedPostId={focusedPostId}
          focusedPost={focusedPost}
          displayPosts={displayPosts}
          sortedPosts={sortedPosts}
          context={context}
          onReply={handleReplyWithPosts}
          onUserClick={onUserClick}
          scrollDirection={scrollDirection}
          message={message}
          setMessage={setMessage}
          handleSubmit={handleSubmit}
          showInputForm={showInputForm}
          profileUser={profileUser}
          currentUser={currentUser}
          focusedSubject={focusedSubject}
          onShowSubjectModal={() => setShowSubjectModal(true)}
          contentRef={contentRef}
        />
      )}

      <LikabilityModal
        show={showLikabilityModal}
        onHide={() => setShowLikabilityModal(false)}
        postId={focusedPostId}
        userLikabilityScore={userLikabilityScore}
        setUserLikabilityScore={setUserLikabilityScore}
        averageLikability={averageLikability}
        setAverageLikability={setAverageLikability}
      />

      <SubjectModal
        show={showSubjectModal}
        onHide={() => {
          setShowSubjectModal(false);
        }}
        subject={focusedSubject}
        currentUser={currentUser}
      />
    </div>
  );
}
