const chatRooms = [
  {
    id: "private-1-0",
    name: "Chat with Alice Johnson",
    type: "private-1-1",
    participants: ["0", "1"],
    isPrivate: true,
  },
  {
    id: "private-group-1",
    name: "Team Discussion",
    type: "private-group",
    participants: ["0", "1", "2"],
    isPrivate: true,
  },
  {
    id: "public-group-1",
    name: "General Discussion",
    type: "public-group",
    participants: [],
    isPrivate: false,
  },
  {
    id: "private-1-2",
    name: "Chat with Bob Smith",
    type: "private-1-1",
    participants: ["0", "2"],
    isPrivate: true,
  },
  {
    id: "private-1-3",
    name: "Chat with Carol Davis",
    type: "private-1-1",
    participants: ["0", "3"],
    isPrivate: true,
  },
  {
    id: "public-group-2",
    name: "Tech Enthusiasts",
    type: "public-group",
    participants: [],
    isPrivate: false,
  },
  {
    id: "public-group-3",
    name: "Art & Design",
    type: "public-group",
    participants: [],
    isPrivate: false,
  },
  {
    id: "private-group-2",
    name: "Family Chat",
    type: "private-group",
    participants: ["0", "1", "4", "5"],
    isPrivate: true,
  },
];

export default chatRooms;
