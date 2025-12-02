import { useState, useEffect } from "react";

export function useProfileData(backend: any, user: any) {
  const [currentUser, setCurrentUser] = useState(null);
  const [relationship, setRelationship] = useState("none");

  // Fetch current user and relationship
  useEffect(() => {
    const fetchCurrentUserAndRelationship = async () => {
      try {
        const currentUserData = await backend.getCurrentUser();
        setCurrentUser(currentUserData);

        // Fetch relationship if viewing another user's profile
        if (currentUserData && user && currentUserData.uid !== user.uid) {
          const rel = await backend.getRelationship(
            currentUserData.uid,
            user.uid
          );
          setRelationship(rel);
        }
      } catch (error) {
        console.error("Error fetching current user:", error);
      }
    };

    fetchCurrentUserAndRelationship();
  }, [backend, user]);

  // Update relationship when user changes
  useEffect(() => {
    const fetchRelationship = async () => {
      if (currentUser && user && currentUser.uid !== user.uid) {
        try {
          const rel = await backend.getRelationship(currentUser.uid, user.uid);
          setRelationship(rel);
        } catch (error) {
          console.error("Error fetching relationship:", error);
        }
      }
    };

    fetchRelationship();
  }, [currentUser, user, backend]);

  return { currentUser, relationship, setRelationship };
}
