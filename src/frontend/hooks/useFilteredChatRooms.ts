import { ChatRoom, User } from '../data/store';

export const useFilteredChatRooms = (
    chatRooms: ChatRoom[], 
    filteredUsers: User[], 
    currentUser: User | null
) => {
    return chatRooms.filter((room: ChatRoom) => {
        if (room.type === "private-1-1") {
            const otherParticipant = room.participants.find(uid => uid !== (currentUser?.uid || "0"));
            const isBlocked = !filteredUsers.some(user => user.uid === otherParticipant);
            return !isBlocked;
        }
        return true;
    });
};
