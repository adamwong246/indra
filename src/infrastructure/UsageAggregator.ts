import { UserUsage, UsageEvent } from '../types';

// Abstract class for aggregating usage - can use DynamoDB, Redis, etc.
export abstract class UsageAggregator {
    abstract getUserUsage(userId: string): Promise<UserUsage | null>;
    abstract updateUsage(event: UsageEvent): Promise<void>;
    abstract resetUsage(userId: string): Promise<void>;
}

// Example implementation using a simple in-memory store (replace with DynamoDB for production)
export class InMemoryUsageAggregator extends UsageAggregator {
    private userUsage: Map<string, UserUsage> = new Map();
    
    async getUserUsage(userId: string): Promise<UserUsage | null> {
        return this.userUsage.get(userId) || null;
    }
    
    async updateUsage(event: UsageEvent): Promise<void> {
        const existing = await this.getUserUsage(event.userId);
        const usage = existing?.usage || {
            posts: 0,
            storage: 0,
            apiCalls: 0,
            messages: 0,
        };
        
        usage[event.metric] += event.amount;
        
        this.userUsage.set(event.userId, {
            userId: event.userId,
            usage,
            lastUpdated: Date.now(),
        });
    }
    
    async resetUsage(userId: string): Promise<void> {
        this.userUsage.delete(userId);
    }
}
