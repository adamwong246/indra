export interface UsageEvent {
  userId: string;
  metric: 'posts' | 'storage' | 'apiCalls' | 'messages';
  amount: number;
  timestamp: number;
}

export interface UserUsage {
  userId: string;
  usage?: {
    posts: number;
    storage: number;
    apiCalls: number;
    messages: number;
  };
  lastUpdated?: number;
}

export interface UserCosts {
  userId: string;
  totalCost?: number;
  periodStart?: number;
  periodEnd?: number;
  costByService?: Record<string, number>;
}

export class UsageService {
  validateMetric(metric: string): metric is 'posts' | 'storage' | 'apiCalls' | 'messages' {
    const validMetrics = ['posts', 'storage', 'apiCalls', 'messages'];
    return validMetrics.includes(metric);
  }

  validateAmount(amount: string): number {
    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum < 0) {
      throw new Error(`Invalid amount: ${amount}. Must be a positive number.`);
    }
    return amountNum;
  }

  createUsageEvent(userId: string, metric: string, amount: string): UsageEvent {
    if (!this.validateMetric(metric)) {
      throw new Error(`Invalid metric: ${metric}. Must be one of: posts, storage, apiCalls, messages`);
    }
    
    const amountNum = this.validateAmount(amount);
    
    return {
      userId,
      metric,
      amount: amountNum,
      timestamp: Date.now()
    };
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  formatUsageData(usageData: UserUsage): string[] {
    const lines: string[] = [];
    lines.push('📈 USAGE INFORMATION:');
    lines.push('=====================');
    lines.push(`User ID: ${usageData.userId}`);
    lines.push('\nUsage Metrics:');
    lines.push(`  Posts: ${usageData.usage?.posts || 0}`);
    lines.push(`  Storage: ${this.formatBytes(usageData.usage?.storage || 0)}`);
    lines.push(`  API Calls: ${usageData.usage?.apiCalls || 0}`);
    lines.push(`  Messages: ${usageData.usage?.messages || 0}`);
    lines.push(`  Last Updated: ${new Date(usageData.lastUpdated || Date.now()).toLocaleString()}`);
    return lines;
  }

  formatCostData(costData: UserCosts, indraFeePercentage: number = 0.1): string[] {
    const lines: string[] = [];
    lines.push('💰 AWS COST INFORMATION:');
    lines.push('========================');
    lines.push(`User ID: ${costData.userId}`);
    lines.push('\nCost Summary:');
    lines.push(`  Total AWS Costs: ${this.formatCurrency(costData.totalCost || 0)}`);
    lines.push(`  Period Start: ${new Date(costData.periodStart || 0).toLocaleDateString()}`);
    lines.push(`  Period End: ${new Date(costData.periodEnd || 0).toLocaleDateString()}`);
    
    if (costData.costByService && Object.keys(costData.costByService).length > 0) {
      lines.push('\nCosts by Service:');
      Object.entries(costData.costByService).forEach(([service, cost]) => {
        lines.push(`  ${service}: ${this.formatCurrency(cost as number)}`);
      });
    }
    
    // Calculate Indra fee using the provided percentage
    const totalCost = costData.totalCost || 0;
    const indraFee = totalCost * indraFeePercentage;
    const totalWithFee = totalCost + indraFee;
    const feePercentage = Math.round(indraFeePercentage * 100);
    
    lines.push('\nBilling Summary:');
    lines.push(`  Indra Fee (${feePercentage}%): ${this.formatCurrency(indraFee)}`);
    lines.push(`  Total with Fee: ${this.formatCurrency(totalWithFee)}`);
    
    return lines;
  }

  getUsageExamples(): string[] {
    return [
      '📝 Usage Recording Examples:\n',
      '  Record 5 posts for user "user123":',
      '    indra usage record --userId user123 --metric posts --amount 5\n',
      '  Record 1GB (1073741824 bytes) of storage for user "user456":',
      '    indra usage record --userId user456 --metric storage --amount 1073741824\n',
      '  Record 100 API calls for user "user789":',
      '    indra usage record --userId user789 --metric apiCalls --amount 100\n',
      '  Record 25 messages for user "user999" in production:',
      '    indra usage record --userId user999 --metric messages --amount 25 --environment prod',
      '\n📝 Usage Query Examples:\n',
      '  Get usage and billing for user "user123":',
      '    indra usage get --userId user123\n',
      '  Get usage and billing for user "user456" in production:',
      '    indra usage get --userId user456 --environment prod'
    ];
  }
}
