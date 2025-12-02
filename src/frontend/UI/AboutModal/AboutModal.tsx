import React, { useContext, useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { BackendContext } from "../../Backend.js";
import { 
  initializeGenderMetrics, 
  enrichLoveHateItems, 
  prepareLoveHateItemsForSave,
  resetFormState 
} from "./AboutModalHelpers.js";
import { AboutModalAboutSection } from "./AboutModalAboutSection.jsx";
import { AboutModalAvatar } from "./AboutModalAvatar.jsx";
import { AboutModalGenderInfo } from "./AboutModalGenderInfo.jsx";
import { AboutModalHeader } from "./AboutModalHeader.jsx";
import { AboutModalLoveHate } from "./AboutModalLoveHate.jsx";
import { AboutModalPersonalInfo } from "./AboutModalPersonalInfo.jsx";
import { AboutModalProfileInfo } from "./AboutModalProfileInfo.jsx";
import { User } from "../../data/store.js";

export function AboutModal({
  show,
  onHide,
  user,
}: {
    show: boolean | undefined;
    user: User;
}) {
  const backend = useContext(BackendContext);
  const [isEditing, setIsEditing] = useState(false);
  const [aboutMeText, setAboutMeText] = useState("");
  const [username, setUsername] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [genderMetrics, setGenderMetrics] = useState({
    genderIdentityMan: 50,
    genderIdentityWoman: 50,
    anatomicalSexMale: 50,
    anatomicalSexFemale: 50,
    sexuallyAttractedToMen: 50,
    sexuallyAttractedToWomen: 50,
    romanticallyAttractedToMen: 50,
    romanticallyAttractedToWomen: 50,
  });
  const [sexAssignedAtBirth, setSexAssignedAtBirth] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [userType, setUserType] = useState("");
  const [loveHateItems, setLoveHateItems] = useState([]);
  const [newItemText, setNewItemText] = useState("");
  const [newItemIsLove, setNewItemIsLove] = useState(true);
  const [subjects, setSubjects] = useState([]);
  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);

  // Check if this is the current user's profile
  useEffect(() => {
    const fetchCurrentUserAndSubjects = async () => {
      try {
        const userData = await backend.getCurrentUser();
        setCurrentUser(userData);
        // Fetch all subjects
        const allSubjects = await backend.getSubjects();
        setSubjects(allSubjects);

        // If this is the current user's profile, initialize the about me text and gender metrics
        if (user && user.uid === userData.uid) {
          setAboutMeText(user.aboutMe || "");
          setUsername(user.username || "");
          setGenderMetrics(initializeGenderMetrics(user));
          setSexAssignedAtBirth(user.sexAssignedAtBirth || "");
          setBirthdate(user.birthdate || "");
          setUserType(user.userType || "");
          // Convert loveHateItems to use subject objects
          const itemsWithSubjects = await enrichLoveHateItems(user.loveHateItems || [], backend);
          setLoveHateItems(itemsWithSubjects);
        }
      } catch (error) {
        console.error("Error fetching current user or subjects:", error);
      }
    };

    if (show) {
      fetchCurrentUserAndSubjects();
    }
  }, [show, user, backend]);

  const isOwnProfile = user && currentUser && user.uid === currentUser.uid;

  const handleSave = async () => {
    if (isOwnProfile) {
      try {
        const loveHateItemsToSave = prepareLoveHateItemsForSave(loveHateItems);

        await backend.updateUser(user.uid, {
          aboutMe: aboutMeText,
          username: username.trim(),
          ...genderMetrics,
          sexAssignedAtBirth: sexAssignedAtBirth,
          birthdate: birthdate,
          userType: userType,
          loveHateItems: loveHateItemsToSave,
        });
        // Update the local user object to reflect the change
        Object.assign(user, {
          aboutMe: aboutMeText,
          username: username.trim(),
          ...genderMetrics,
          sexAssignedAtBirth: sexAssignedAtBirth,
          birthdate: birthdate,
          userType: userType,
          loveHateItems: loveHateItemsToSave,
        });
        setIsEditing(false);
      } catch (error) {
        console.error("Error updating about me:", error);
      }
    }
  };

  const handleCancel = async () => {
    resetFormState(
      user,
      setAboutMeText,
      setUsername,
      setGenderMetrics,
      setSexAssignedAtBirth,
      setBirthdate,
      setUserType
    );

    // Convert loveHateItems to use subject objects
    if (user?.loveHateItems) {
      const itemsWithSubjects = await enrichLoveHateItems(user.loveHateItems, backend);
      setLoveHateItems(itemsWithSubjects);
    } else {
      setLoveHateItems([]);
    }
    setIsEditing(false);
  };

  const handleGenderMetricChange = (
    metricMan,
    metricWoman,
    manKey,
    womanKey
  ) => {
    setGenderMetrics((prev) => ({
      ...prev,
      [manKey]: metricMan,
      [womanKey]: metricWoman,
    }));
  };

  // Handle subject search
  const handleSubjectSearch = (query) => {
    if (query.trim() === "") {
      setFilteredSubjects([]);
      setShowSubjectDropdown(false);
      return;
    }
    const filtered = subjects.filter((subject) =>
      subject.name.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredSubjects(filtered);
    setShowSubjectDropdown(true);
  };

  // Add a subject to love/hate list
  const handleAddSubject = (subject) => {
    const newItem = {
      subject: subject,
      subjectId: subject.id,
      isLove: newItemIsLove,
    };
    setLoveHateItems([...loveHateItems, newItem]);
    setNewItemText("");
    setShowSubjectDropdown(false);
  };

  // Create a new subject and add it
  const handleCreateNewSubject = async () => {
    if (newItemText.trim()) {
      try {
        const newSubject = await backend.addSubject(newItemText);
        const newItem = {
          subject: newSubject,
          subjectId: newSubject.id,
          isLove: newItemIsLove,
        };
        setLoveHateItems([...loveHateItems, newItem]);
        setNewItemText("");
        setShowSubjectDropdown(false);
        // Refresh subjects list
        const allSubjects = await backend.getSubjects();
        setSubjects(allSubjects);
      } catch (error) {
        console.error("Error creating new subject:", error);
      }
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <AboutModalHeader
        user={user}
        isOwnProfile={isOwnProfile}
        isEditing={isEditing}
        onEditClick={() => setIsEditing(true)}
        onHide={onHide}
      />
      <Modal.Body>
        <AboutModalAvatar user={user} />

        <AboutModalAboutSection
          isEditing={isEditing}
          aboutMeText={aboutMeText}
          onAboutMeTextChange={setAboutMeText}
          onSave={handleSave}
          onCancel={handleCancel}
          user={user}
        />

        <AboutModalPersonalInfo
          isEditing={isEditing}
          username={username}
          onUsernameChange={setUsername}
          userType={userType}
          onUserTypeChange={setUserType}
          birthdate={birthdate}
          onBirthdateChange={setBirthdate}
          user={user}
        />

        <AboutModalGenderInfo
          isEditing={isEditing}
          sexAssignedAtBirth={sexAssignedAtBirth}
          onSexAssignedAtBirthChange={setSexAssignedAtBirth}
          genderMetrics={genderMetrics}
          onGenderMetricChange={handleGenderMetricChange}
          user={user}
        />

        <AboutModalLoveHate
          isEditing={isEditing}
          loveHateItems={loveHateItems}
          newItemText={newItemText}
          newItemIsLove={newItemIsLove}
          filteredSubjects={filteredSubjects}
          showSubjectDropdown={showSubjectDropdown}
          onNewItemTextChange={setNewItemText}
          onNewItemIsLoveChange={setNewItemIsLove}
          onSubjectSearch={handleSubjectSearch}
          onAddSubject={handleAddSubject}
          onCreateNewSubject={handleCreateNewSubject}
          onRemoveLoveHateItem={(index) => {
            const newItems = [...loveHateItems];
            newItems.splice(index, 1);
            setLoveHateItems(newItems);
          }}
        />

        <AboutModalProfileInfo />
      </Modal.Body>
    </Modal>
  );
}
