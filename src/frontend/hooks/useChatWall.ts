import { useState, useRef, useEffect, useContext } from "react";
import { BackendContext } from "../Backend.js";
import { findPostById } from "../utils/findPost";
import { formatSearchResults } from "../components/SearchResultsHandler";

export function useChatWall({
  initialContext,
  initialRoom,
  initialProfileUser,
  initialFocusedSubject,
  initialShowInputForm,
}) {
  const [message, setMessage] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [focusedPostId, setFocusedPostId] = useState(null);
  const [focusedPost, setFocusedPost] = useState(null);
  const [postHierarchy, setPostHierarchy] = useState([]);
  const [showLikabilityModal, setShowLikabilityModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [userLikabilityScore, setUserLikabilityScore] = useState(null);
  const [averageLikability, setAverageLikability] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  
  const backend = useContext(BackendContext);
  const shouldAutoScrollRef = useRef(true);

  // Handle reply to a post
  const handleReply = (postId, displayPosts) => {
    const post = findPostById(displayPosts, postId);
    if (post) {
      setFocusedPostId(postId);
      setFocusedPost(post);
      const hierarchy = [post];
      setPostHierarchy(hierarchy);
    }
  };

  // Handle going back from focused view
  const handleBack = () => {
    if (postHierarchy.length > 1) {
      const newHierarchy = [...postHierarchy];
      newHierarchy.pop();
      const newFocusedPost = newHierarchy[newHierarchy.length - 1];
      setFocusedPostId(newFocusedPost.id);
      setFocusedPost(newFocusedPost);
      setPostHierarchy(newHierarchy);
    } else {
      setFocusedPostId(null);
      setFocusedPost(null);
      setPostHierarchy([]);
    }
  };

  // Handle search
  const handleSearch = async (queryOrResults) => {
    if (Array.isArray(queryOrResults)) {
      const formattedResults = await formatSearchResults(queryOrResults, backend);
      setSearchResults(formattedResults);
    } else {
      // This would need to be passed from the parent component
      // For now, we'll leave it to be implemented by the parent
      return queryOrResults;
    }
  };

  // Fetch current user
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const user = await backend.getCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error("Error fetching current user:", error);
      }
    };

    fetchCurrentUser();
  }, [backend]);

  return {
    message,
    setMessage,
    searchResults,
    setSearchResults,
    focusedPostId,
    setFocusedPostId,
    focusedPost,
    setFocusedPost,
    postHierarchy,
    setPostHierarchy,
    showLikabilityModal,
    setShowLikabilityModal,
    showSubjectModal,
    setShowSubjectModal,
    userLikabilityScore,
    setUserLikabilityScore,
    averageLikability,
    setAverageLikability,
    currentUser,
    setCurrentUser,
    handleReply,
    handleBack,
    handleSearch,
    shouldAutoScrollRef,
  };
}
