import React from "react";
import { PostReplyButton } from "./PostReplyButton";
import { NotificationRenderer } from "./PostContextRenderers/NotificationRenderer";
import { FriendsRenderer } from "./PostContextRenderers/FriendsRenderer";
import { ProfileRenderer } from "./PostContextRenderers/ProfileRenderer";
import { SearchRenderer } from "./PostContextRenderers/SearchRenderer";
import { RecommendationsRenderer } from "./PostContextRenderers/RecommendationsRenderer";
import { DefaultRenderer } from "./PostContextRenderers/DefaultRenderer";

interface PostContentRendererProps {
  post: any;
  context: string;
  onReply: () => void;
  onUserClick: () => void;
  onSubjectClick: () => void;
  renderRelationshipActions: () => React.ReactNode;
  showReplyButton: boolean;
}

export function PostContentRenderer({
  post,
  context,
  onReply,
  onUserClick,
  onSubjectClick,
  renderRelationshipActions,
  showReplyButton,
}: PostContentRendererProps) {
  const renderContent = () => {
    switch (context) {
      case "notifications":
        return <NotificationRenderer post={post} onUserClick={onUserClick} />;
      case "friends":
        return <FriendsRenderer post={post} onUserClick={onUserClick} />;
      case "profile":
        return (
          <ProfileRenderer
            post={post}
            onUserClick={onUserClick}
            renderRelationshipActions={renderRelationshipActions}
          />
        );
      case "search":
        return (
          <SearchRenderer
            post={post}
            onUserClick={onUserClick}
            onSubjectClick={onSubjectClick}
            onReply={onReply}
          />
        );
      case "recommendations":
        return (
          <RecommendationsRenderer
            post={post}
            onUserClick={onUserClick}
            onReply={onReply}
          />
        );
      default:
        return (
          <DefaultRenderer
            post={post}
            onUserClick={onUserClick}
            renderRelationshipActions={renderRelationshipActions}
          />
        );
    }
  };

  return (
    <>
      {showReplyButton && <PostReplyButton onClick={onReply} />}
      {renderContent()}
    </>
  );
}
