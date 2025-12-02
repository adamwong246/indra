export interface Rating {
    ratings: {
        isWhoTheySay: boolean | null;
        isBirthdateAccurate: boolean | null;
        isHuman: boolean | null;
    };
    raterUid: string;
}

export function calculatePercentage(ratings: Rating[], metric: string, value: boolean | null): number {
    if (!ratings || ratings.length === 0) return 0;
    
    const ratingsWithValue = ratings.filter(
        (rating) => rating.ratings && rating.ratings[metric as keyof typeof rating.ratings] === value
    );
    return Math.round((ratingsWithValue.length / ratings.length) * 100);
}

export function getAllPercentages(ratings: Rating[], metric: string) {
    return {
        true: calculatePercentage(ratings, metric, true),
        false: calculatePercentage(ratings, metric, false),
        null: calculatePercentage(ratings, metric, null)
    };
}
