// Helper functions for AboutModal component

// Initialize gender metrics from user data
export function initializeGenderMetrics(user: any) {
  return {
    genderIdentityMan: user?.genderIdentityMan || 50,
    genderIdentityWoman: user?.genderIdentityWoman || 50,
    anatomicalSexMale: user?.anatomicalSexMale || 50,
    anatomicalSexFemale: user?.anatomicalSexFemale || 50,
    sexuallyAttractedToMen: user?.sexuallyAttractedToMen || 50,
    sexuallyAttractedToWomen: user?.sexuallyAttractedToWomen || 50,
    romanticallyAttractedToMen: user?.romanticallyAttractedToMen || 50,
    romanticallyAttractedToWomen: user?.romanticallyAttractedToWomen || 50,
  };
}

// Convert loveHateItems to include subject objects
export async function enrichLoveHateItems(
  loveHateItems: any[],
  backend: any
): Promise<any[]> {
  if (!loveHateItems || loveHateItems.length === 0) {
    return [];
  }
  
  const itemsWithSubjects = await Promise.all(
    loveHateItems.map(async (item) => {
      if (item.subjectId) {
        try {
          const subject = await backend.getSubject(item.subjectId);
          return { ...item, subject };
        } catch (error) {
          console.error("Error fetching subject:", error);
          return item;
        }
      }
      return item;
    })
  );
  return itemsWithSubjects;
}

// Prepare loveHateItems for saving (convert to subject IDs)
export function prepareLoveHateItemsForSave(loveHateItems: any[]): any[] {
  return loveHateItems.map((item) => ({
    subjectId: item.subject ? item.subject.id : item.subjectId,
    isLove: item.isLove,
  }));
}

// Reset form state to user data
export function resetFormState(
  user: any,
  setAboutMeText: (text: string) => void,
  setUsername: (username: string) => void,
  setGenderMetrics: (metrics: any) => void,
  setSexAssignedAtBirth: (value: string) => void,
  setBirthdate: (value: string) => void,
  setUserType: (value: string) => void
) {
  setAboutMeText(user?.aboutMe || "");
  setUsername(user?.username || "");
  setGenderMetrics(initializeGenderMetrics(user));
  setSexAssignedAtBirth(user?.sexAssignedAtBirth || "");
  setBirthdate(user?.birthdate || "");
  setUserType(user?.userType || "");
}
