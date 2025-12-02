export interface UserRatings {
    isWhoTheySay: boolean | null;
    isBirthdateAccurate: boolean | null;
    isHuman: boolean | null;
}

export interface Rating {
    raterUid: string;
    ratings: UserRatings;
}

export class RatingService {
    constructor(private backend: any) {}

    async getUserRatings(currentUserUid: string, targetUserUid: string): Promise<UserRatings | null> {
        try {
            return await this.backend.getUserRatings(currentUserUid, targetUserUid);
        } catch (error) {
            console.error('Error fetching user ratings:', error);
            return null;
        }
    }

    async getAllUserRatings(targetUserUid: string): Promise<Rating[]> {
        try {
            return await this.backend.getAllUserRatings(targetUserUid);
        } catch (error) {
            console.error('Error fetching all ratings:', error);
            return [];
        }
    }

    async setUserRatings(currentUserUid: string, targetUserUid: string, ratings: UserRatings): Promise<void> {
        try {
            await this.backend.setUserRatings(currentUserUid, targetUserUid, ratings);
        } catch (error) {
            console.error('Error setting user ratings:', error);
            throw error;
        }
    }
}
