import { useState, useEffect, useCallback } from 'react';
import { RatingService, Rating } from '../services/ratingService';
import { useRatingState } from './useRatingState';

export function useRatingFetcher(service: RatingService, currentUser: any, targetUser: any, show: boolean) {
    const {
        userRatings,
        hasRated,
        setUserRatings,
        setHasRated,
        resetRatings
    } = useRatingState();

    const [allRatings, setAllRatings] = useState<Rating[]>([]);

    const fetchUserRatings = useCallback(async () => {
        if (!targetUser || !currentUser) return;
        
        const ratings = await service.getUserRatings(currentUser.uid, targetUser.uid);
        if (ratings) {
            setUserRatings(ratings);
            setHasRated(true);
        } else {
            resetRatings();
        }
    }, [service, currentUser, targetUser, setUserRatings, setHasRated, resetRatings]);

    const fetchAllRatings = useCallback(async () => {
        if (!targetUser) return;
        
        const ratings = await service.getAllUserRatings(targetUser.uid);
        setAllRatings(ratings);
    }, [service, targetUser]);

    useEffect(() => {
        if (targetUser && currentUser && show) {
            fetchUserRatings();
            fetchAllRatings();
        }
    }, [targetUser, currentUser, show, fetchUserRatings, fetchAllRatings]);

    return {
        userRatings,
        hasRated,
        allRatings,
        setUserRatings,
        setHasRated,
        fetchUserRatings,
        fetchAllRatings
    };
}
