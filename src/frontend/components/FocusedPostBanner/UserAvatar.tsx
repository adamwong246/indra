import React from 'react';
import { UserAvatarProps } from './types';

export const UserAvatar: React.FC<UserAvatarProps> = ({ user }) => {
    const firstChar = user?.charAt(0) || 'U';
    
    return (
        <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontWeight: 'bold',
            border: '2px solid rgba(255, 255, 255, 0.3)'
        }}>
            {firstChar}
        </div>
    );
};
