import { UserUsage, BillingInfo } from '../types';

export interface BillingRates {
    posts: number;
    storage: number;
    apiCalls: number;
    messages: number;
}

export class BillingCalculator {
    private rates: BillingRates;
    
    constructor(rates: BillingRates) {
        this.rates = rates;
    }
    
    calculateCharges(userUsage: UserUsage): BillingInfo {
        const { usage, userId } = userUsage;
        
        let baseCharges = 0;
        baseCharges += usage.posts * this.rates.posts;
        baseCharges += usage.storage * this.rates.storage;
        baseCharges += usage.apiCalls * this.rates.apiCalls;
        baseCharges += usage.messages * this.rates.messages;
        
        // Add 10% fee
        const totalCharges = baseCharges * 1.1;
        
        return {
            userId,
            baseCharges,
            totalCharges,
            periodStart: 0, // Would be set based on billing period
            periodEnd: 0,   // Would be set based on billing period
        };
    }
}
