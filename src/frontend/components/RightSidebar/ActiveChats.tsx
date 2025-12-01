import React from 'react';
import { ChatRoom } from '../../data/store';
import { ChatRoomItem } from './ChatRoomItem';

interface ActiveChatsProps {
    isOpen: boolean;
    onToggle: () => void;
    chatRooms: ChatRoom[];
    activeTab: string;
    onTabChange: (roomId: string) => void;
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>, roomId: string) => void;
    onMouseLeave: (e: React.MouseEvent<HTMLDivElement>, roomId: string) => void;
}

export const ActiveChats: React.FC<ActiveChatsProps> = ({
    isOpen,
    onToggle,
    chatRooms,
    activeTab,
    onTabChange,
    onMouseEnter,
    onMouseLeave
}) => {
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
                <h6 style={{ color: 'rgba(255, 255, 255, 0.7)', marginBottom: '15px' }}>Active Chats</h6>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                    {isOpen ? '▼' : '▶'}
                </span>
            </div>
            {isOpen && chatRooms.slice(0, 3).map(room => (
                <ChatRoomItem
                    key={room.id}
                    room={room}
                    isActive={activeTab === room.id}
                    onClick={() => onTabChange(room.id)}
                    onMouseEnter={(e) => onMouseEnter(e, room.id)}
                    onMouseLeave={(e) => onMouseLeave(e, room.id)}
                />
            ))}
        </div>
    );
};
