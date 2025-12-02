import React from 'react';
import { ChatRoom } from '../../data/store';

interface ChatRoomItemProps {
    room: ChatRoom;
    isActive: boolean;
    onClick: () => void;
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => void;
    onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const ChatRoomItem: React.FC<ChatRoomItemProps> = ({
    room,
    isActive,
    onClick,
    onMouseEnter,
    onMouseLeave
}) => {
    const getRoomIcon = (type: string) => {
        switch (type) {
            case "private-1-1": return "💬";
            case "private-group": return "👥";
            default: return "🌐";
        }
    };

    return (
        <div 
            style={{
                padding: '10px 20px',
                marginBottom: '5px',
                backgroundColor: isActive ? '#611f69' : 'transparent',
                cursor: 'pointer',
                borderLeft: isActive ? '3px solid #ffffff' : '3px solid transparent'
            }}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            <div style={{ fontWeight: 'bold', fontSize: '14px', color: 'white' }}>
                {getRoomIcon(room.type)} {room.name}
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)' }}>
                Last message: Just now
            </div>
        </div>
    );
};
