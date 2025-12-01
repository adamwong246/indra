import React from 'react';
import { User } from '../../data/store';

interface FriendItemProps {
    user: User;
    isActive: boolean;
    isOnline: boolean;
    onClick: () => void;
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => void;
    onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const FriendItem: React.FC<FriendItemProps> = ({
    user,
    isActive,
    isOnline,
    onClick,
    onMouseEnter,
    onMouseLeave
}) => {
    const statusColor = isOnline ? '#28a745' : '#6c757d';
    const nameColor = isOnline ? 'white' : 'rgba(255, 255, 255, 0.6)';

    return (
        <div 
            style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 20px',
                marginBottom: '5px',
                backgroundColor: isActive ? '#611f69' : 'transparent',
                cursor: 'pointer',
                borderLeft: isActive ? '3px solid #ffffff' : '3px solid transparent'
            }}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: statusColor,
                marginRight: '10px'
            }}></div>
            <div style={{ fontSize: '14px', color: nameColor }}>
                {user.name}
            </div>
        </div>
    );
};
