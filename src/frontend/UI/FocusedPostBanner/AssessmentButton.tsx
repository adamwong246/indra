import React from 'react';
import { AssessmentButtonProps } from './types';

export const AssessmentButton: React.FC<AssessmentButtonProps> = ({ 
    hasLikability, 
    likability, 
    onClick 
}) => {
    if (!hasLikability) {
        return null;
    }
    
    return (
        <button 
            onClick={onClick}
            style={{
                fontSize: '14px',
                padding: '8px 16px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '20px',
                cursor: 'pointer',
                color: 'white',
                fontWeight: 'bold'
            }}
        >
            Assess Post: {likability || 0}%
        </button>
    );
};
