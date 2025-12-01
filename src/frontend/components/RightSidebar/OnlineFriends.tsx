import React from 'react';
import { User, ChatRoom } from '../../data/store';
import { FriendItem } from './FriendItem';

interface OnlineFriendsProps {
    isOpen: boolean;
    onToggle: () => void;
    users: User[];
    chatRooms: ChatRoom[];
    activeTab: string;
    onTabChange: (roomId: string) => void;
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>, roomId: string) => void;
    onMouseLeave: (e: React.MouseEvent<HTMLDivElement>, roomId: string) => void;
    currentUserId?: string;
}

export const OnlineFriends: React.FC<OnlineFriendsProps> = ({
    isOpen,
    onToggle,
    users,
    chatRooms,
    activeTab,
    onTabChange,
    onMouseEnter,
    onMouseLeave,
    currentUserId
}) => {
    const getPrivateChatRoomId = (user: User): string => {
        const privateChatRoom = chatRooms.find(room => 
            room.type === "private-1-1" && 
            room.participants.includes(user.uid)
        );
        return privateChatRoom ? privateChatRoom.id : `private-1-${user.uid}`;
    };

    return (
        <div style={{ marginBottom: '30px' }}>
            <div 
                style={{ 
                    padding: '0 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer'
                }}
                onClick={onToggle}
            >
                <h6 style={{ color: 'rgba(255, 255, 255, 0.7)', marginBottom: '15px' }}>Online Friends</h6>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                    {isOpen ? '▼' : '▶'}
                </span>
            </div>
            {isOpen && users.slice(0, 4).map(user => {
                const roomId = getPrivateChatRoomId(user);
                return (
                    <FriendItem
                        key={user.uid}
                        user={user}
                        isActive={activeTab === roomId}
                        isOnline={true}
                        onClick={() => onTabChange(roomId)}
                        onMouseEnter={(e) => onMouseEnter(e, roomId)}
                        onMouseLeave={(e) => onMouseLeave(e, roomId)}
                    />
                );
            })}
        </div>
    );
};
