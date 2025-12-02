import { RatingService } from '../services/ratingService';
import { useRatingFetcher } from './useRatingFetcher';
import { useRatingUpdater } from './useRatingUpdater';

export interface UserRatings {
    isWhoTheySay: boolean | null;
    isBirthdateAccurate: boolean | null;
    isHuman: boolean | null;
}

export function useUserRatings(backend, currentUser, targetUser, show = true) {
    const service = new RatingService(backend);
    
    const {
        userRatings,
        hasRated,
        allRatings,
        setUserRatings,
        setHasRated,
        fetchUserRatings,
        fetchAllRatings
    } = useRatingFetcher(service, currentUser, targetUser, show);

    const { handleRatingChange } = useRatingUpdater(
        service,
        currentUser,
        targetUser,
        userRatings,
        setUserRatings,
        setHasRated,
        fetchAllRatings
    );

    return {
        userRatings,
        hasRated,
        allRatings,
        handleRatingChange,
        fetchUserRatings,
        fetchAllRatings
    };
}
