import { useCallback } from 'react';
import { RatingService, UserRatings } from '../services/ratingService';

export function useRatingUpdater(
    service: RatingService,
    currentUser: any,
    targetUser: any,
    userRatings: UserRatings,
    setUserRatings: (ratings: UserRatings) => void,
    setHasRated: (hasRated: boolean) => void,
    fetchAllRatings: () => Promise<void>
) {
    const handleRatingChange = useCallback(async (metric: keyof UserRatings, value: boolean | null) => {
        if (!targetUser || !currentUser) return;
        
        const newRatings = {
            ...userRatings,
            [metric]: value
        };
        setUserRatings(newRatings);
        
        try {
            await service.setUserRatings(currentUser.uid, targetUser.uid, newRatings);
            setHasRated(true);
            await fetchAllRatings();
        } catch (error) {
            console.error('Error setting user ratings:', error);
        }
    }, [service, currentUser, targetUser, userRatings, setUserRatings, setHasRated, fetchAllRatings]);

    return {
        handleRatingChange
    };
}
