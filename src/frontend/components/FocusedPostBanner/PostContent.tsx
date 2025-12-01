import React from 'react';
import { PostContentProps } from './types';

export const PostContent: React.FC<PostContentProps> = ({ content }) => {
    return (
        <div style={{ fontSize: '16px', lineHeight: '1.4', marginBottom: '10px' }}>
            {content}
        </div>
    );
};
