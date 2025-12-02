const relationships = [
  // Add some initial relationships for testing
  { fromUid: "0", toUid: "1", type: "follow" },
  { fromUid: "1", toUid: "0", type: "follow" }, // Alice and current user are friends
  { fromUid: "0", toUid: "2", type: "follow" }, // Current user follows Bob
  { fromUid: "3", toUid: "0", type: "follow" }, // Carol follows current user
  { fromUid: "0", toUid: "4", type: "block" }, // Current user blocks David
  { fromUid: "5", toUid: "0", type: "block" }, // Eva blocks current user
  // Add more relationships to create a rich social graph
  { fromUid: "0", toUid: "6", type: "follow" },
  { fromUid: "7", toUid: "0", type: "follow" },
  { fromUid: "0", toUid: "8", type: "follow" },
  { fromUid: "9", toUid: "0", type: "follow" },
  { fromUid: "10", toUid: "0", type: "follow" },
  { fromUid: "0", toUid: "11", type: "follow" },
  { fromUid: "12", toUid: "0", type: "follow" },
  { fromUid: "0", toUid: "13", type: "follow" },
  { fromUid: "14", toUid: "0", type: "follow" },
  // Add relationships between other users
  { fromUid: "1", toUid: "2", type: "follow" },
  { fromUid: "2", toUid: "1", type: "follow" },
  { fromUid: "1", toUid: "3", type: "follow" },
  { fromUid: "3", toUid: "1", type: "follow" },
  { fromUid: "4", toUid: "5", type: "follow" },
  { fromUid: "6", toUid: "7", type: "follow" },
  { fromUid: "7", toUid: "6", type: "follow" },
  { fromUid: "8", toUid: "9", type: "follow" },
  { fromUid: "9", toUid: "8", type: "follow" },
  { fromUid: "10", toUid: "11", type: "follow" },
  { fromUid: "11", toUid: "10", type: "follow" },
  { fromUid: "12", toUid: "13", type: "follow" },
  { fromUid: "13", toUid: "12", type: "follow" },
  { fromUid: "14", toUid: "15", type: "follow" },
  { fromUid: "15", toUid: "14", type: "follow" },
];

export default relationships;
