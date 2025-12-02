import React from 'react';
import { RatingButton } from './RatingButton';

interface RatingQuestionProps {
    title: string;
    metric: string;
    value: boolean | null;
    onRatingChange: (metric: string, value: boolean | null) => void;
    baseColor: string;
    percentages?: {
        true: number;
        false: number;
        null: number;
    };
}

export function RatingQuestion({ 
    title, 
    metric, 
    value, 
    onRatingChange, 
    baseColor,
    percentages 
}: RatingQuestionProps) {
    const options = [
        { label: 'Yes', value: true },
        { label: 'No', value: false },
        { label: 'Unsure', value: null }
    ];

    // For isHuman metric, adjust labels
    if (metric === 'isHuman') {
        options[0].label = 'Human';
        options[1].label = 'Machine';
    }

    return (
        <div style={{ marginBottom: '15px' }}>
            <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 'bold', 
                fontSize: '14px' 
            }}>
                {title}
            </label>
            <div>
                {options.map((option) => {
                    const label = percentages 
                        ? `${option.label} (${percentages[option.value === true ? 'true' : option.value === false ? 'false' : 'null']}%)`
                        : option.label;
                    return (
                        <RatingButton
                            key={option.label}
                            label={label}
                            value={option.value}
                            isSelected={value === option.value}
                            onClick={() => onRatingChange(metric, option.value)}
                            baseColor={baseColor}
                        />
                    );
                })}
            </div>
        </div>
    );
}
