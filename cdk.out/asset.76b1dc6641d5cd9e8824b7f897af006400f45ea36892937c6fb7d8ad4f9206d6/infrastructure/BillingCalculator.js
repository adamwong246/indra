"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingCalculator = void 0;
class BillingCalculator {
    constructor(rates) {
        this.rates = rates;
    }
    calculateCharges(userUsage) {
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
            periodEnd: 0, // Would be set based on billing period
        };
    }
}
exports.BillingCalculator = BillingCalculator;
