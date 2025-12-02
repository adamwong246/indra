import { useState } from 'react';
import { UserRatings } from '../services/ratingService';

export function useRatingState(initialRatings: UserRatings = {
    isWhoTheySay: null,
    isBirthdateAccurate: null,
    isHuman: null
}) {
    const [userRatings, setUserRatings] = useState<UserRatings>(initialRatings);
    const [hasRated, setHasRated] = useState(false);

    const updateRating = (metric: keyof UserRatings, value: boolean | null) => {
        setUserRatings(prev => ({
            ...prev,
            [metric]: value
        }));
    };

    const resetRatings = () => {
        setUserRatings({
            isWhoTheySay: null,
            isBirthdateAccurate: null,
            isHuman: null
        });
        setHasRated(false);
    };

    return {
        userRatings,
        hasRated,
        setUserRatings,
        setHasRated,
        updateRating,
        resetRatings
    };
}
