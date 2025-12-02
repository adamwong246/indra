import React, { useState, useContext, useEffect } from "react";
import { BackendContext } from "../../Backend.js";
import { getPostStyle } from "./PostStyles";
import { PostRelationship } from "./PostRelationship";
import { PostContentRenderer } from "./PostContentRenderer";


export function Post({ post, context, onReply, onUserClick, depth = 0 }) {
  const backend = useContext(BackendContext);
  const [relationship, setRelationship] = useState("none");
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const fetchCurrentUserAndRelationship = async () => {
      try {
        const user = await backend.getCurrentUser();
        setCurrentUser(user);
        // Only fetch relationship if the post has a user uid and it's not the current user
        // Handle recommendation users specially
        let targetUid = post.uid;
        if (post.type === "user-recommendation") {
          targetUid = post.user.uid;
        }

        if (targetUid && targetUid !== user.uid) {
          const rel = await backend.getRelationship(user.uid, targetUid);
          setRelationship(rel);
        }
      } catch (error) {
        console.error("Error fetching relationship:", error);
      }
    };

    fetchCurrentUserAndRelationship();
  }, [backend, post.uid, post.id, post.hasLikability]);

  const handleRelationshipAction = async (action) => {
    try {
      // For recommendation users, use the post's user uid
      const targetUid =
        post.type === "user-recommendation" ? post.user.uid : post.uid;
      await backend.updateRelationship(currentUser.uid, targetUid, action);
      // Refresh relationship status
      const newRel = await backend.getRelationship(currentUser.uid, targetUid);
      setRelationship(newRel);

      // If it's a recommendation and we followed, we might want to remove it from recommendations
      // For now, we'll just update the UI
    } catch (error) {
      console.error("Error updating relationship:", error);
    }
  };

  const renderRelationshipActions = () => {
    return (
      <PostRelationship
        currentUser={currentUser}
        post={post}
        context={context}
        relationship={relationship}
        onRelationshipAction={handleRelationshipAction}
      />
    );
  };

  // Add reply functionality
  const handleReply = () => {
    if (onReply) {
      onReply(post.id);
    }
  };

  // Handle user name click
  const handleUserNameClick = () => {
    if (onUserClick && post.uid) {
      onUserClick({ name: post.user, uid: post.uid });
    }
  };

  // Handle subject click
  const handleSubjectClick = () => {
    console.log("handleSubjectClick called with post:", post);
    if (onUserClick && post.subject) {
      console.log("Calling onUserClick with subject:", post.subject);
      onUserClick({
        name: post.subject.name,
        uid: post.subject.id,
        type: "subject",
        subject: post.subject, // Pass the full subject data
      });
    } else {
      console.log("onUserClick not available or post.subject missing");
    }
  };

  // Handle reply to subject
  const handleReplyToSubject = () => {
    console.log("handleReplyToSubject called with post:", post);
    if (onUserClick && post.subject) {
      console.log("Calling onUserClick with subject:", post.subject);
      onUserClick({
        name: post.subject.name,
        uid: post.subject.id,
        type: "subject",
        subject: post.subject, // Pass the full subject data
      });
    } else {
      console.log("onUserClick not available or post.subject missing");
    }
  };

  const showReplyButton =
    context !== "notifications" &&
    context !== "friends" &&
    context !== "blocked" &&
    context !== "following";

  return (
    <div style={getPostStyle(context, post)}>
      <PostContentRenderer
        post={post}
        context={context}
        onReply={handleReply}
        onUserClick={handleUserNameClick}
        onSubjectClick={handleSubjectClick}
        renderRelationshipActions={renderRelationshipActions}
        showReplyButton={showReplyButton}
      />
    </div>
  );
}
