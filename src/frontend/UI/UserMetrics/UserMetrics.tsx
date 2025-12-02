import React, { useContext } from 'react';
import { BackendContext } from '../../Backend.js';
import { BaseColor } from '../../style/style.js';
import { useUserRatings } from '../../hooks/useUserRatings.js';
import { RatingQuestion } from './RatingQuestion.jsx';

export function UserMetrics({ targetUser, currentUser }) {
    const backend = useContext(BackendContext);
    
    const { userRatings, hasRated, handleRatingChange } = useUserRatings(
        backend, 
        currentUser, 
        targetUser, 
        true
    );

    if (!targetUser || targetUser.uid === currentUser?.uid) return null;

    return (
        <div style={{
            background: '#f8f9fa',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
            border: '1px solid #e9ecef'
        }}>
            <h5 style={{ marginBottom: '15px', color: '#495057' }}>User Verification</h5>
            <p style={{ fontSize: '14px', color: '#6c757d', marginBottom: '20px' }}>
                Help verify this user by answering these questions:
            </p>
            
            <RatingQuestion
                title="1. Is this person who they say they are?"
                metric="isWhoTheySay"
                value={userRatings.isWhoTheySay}
                onRatingChange={handleRatingChange}
                baseColor={BaseColor}
            />
            
            <RatingQuestion
                title="2. Is this person's birthdate accurate?"
                metric="isBirthdateAccurate"
                value={userRatings.isBirthdateAccurate}
                onRatingChange={handleRatingChange}
                baseColor={BaseColor}
            />
            
            <RatingQuestion
                title="3. Is this user machine or human?"
                metric="isHuman"
                value={userRatings.isHuman}
                onRatingChange={handleRatingChange}
                baseColor={BaseColor}
            />
            
            {hasRated && (
                <div style={{ 
                    marginTop: '15px', 
                    padding: '10px', 
                    backgroundColor: '#d4edda', 
                    borderRadius: '4px',
                    color: '#155724',
                    fontSize: '14px'
                }}>
                    Thank you for your ratings!
                </div>
            )}
        </div>
    );
}
