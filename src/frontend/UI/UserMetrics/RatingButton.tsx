import React from 'react';

interface RatingButtonProps {
    label: string;
    value: boolean | null;
    isSelected: boolean;
    onClick: () => void;
    baseColor: string;
}

export function RatingButton({ label, value, isSelected, onClick, baseColor }: RatingButtonProps) {
    const buttonStyle = {
        padding: '8px 16px',
        margin: '0 5px',
        border: '1px solid #ddd',
        borderRadius: '4px',
        backgroundColor: isSelected ? baseColor : 'white',
        color: isSelected ? 'white' : '#333',
        cursor: 'pointer',
        fontSize: '14px'
    };

    return (
        <button style={buttonStyle} onClick={onClick}>
            {label}
        </button>
    );
}
