export interface AwsResourceNames {
  usageTableName: string;
  costTableName: string;
  usageQueueUrl: string;
  processCostsFunctionName: string;
}

export class ConfigService {
  getAwsResourceNames(environment: string, config: any, accountId?: string, region?: string): AwsResourceNames {
    const envSuffix = environment === 'test' ? '-test' : '-prod';
    const account = accountId || process.env.CDK_DEFAULT_ACCOUNT || config.aws.defaultAccount;
    const awsRegion = region || process.env.CDK_DEFAULT_REGION || config.aws.defaultRegion;
    
    const usageTableName = `${config.resourceNames.usageTablePrefix}${envSuffix}`;
    const costTableName = `${config.resourceNames.costTablePrefix}${envSuffix}`;
    const usageQueueName = `${config.resourceNames.usageQueuePrefix}${envSuffix}`;
    const usageQueueUrl = `https://sqs.${awsRegion}.amazonaws.com/${account}/${usageQueueName}`;
    const processCostsFunctionName = `${config.resourceNames.processCostsFunctionPrefix}${envSuffix}`;
    
    return {
      usageTableName,
      costTableName,
      usageQueueUrl,
      processCostsFunctionName
    };
  }

  validateEnvironment(environment: string): void {
    if (!['test', 'prod'].includes(environment)) {
      throw new Error(`Invalid environment: ${environment}. Must be 'test' or 'prod'`);
    }
  }

  getApiUrl(environment: string, config: any): string {
    this.validateEnvironment(environment);
    const apiUrl = config.environments[environment as keyof typeof config.environments]?.apiUrl;
    if (!apiUrl) {
      throw new Error(`API URL not configured for environment: ${environment}`);
    }
    return apiUrl;
  }

  getCognitoConfig(environment: string, config: any): { userPoolId: string; clientId: string } {
    this.validateEnvironment(environment);
    const envConfig = config.environments[environment as keyof typeof config.environments];
    if (!envConfig?.userPoolId || !envConfig?.userPoolClientId) {
      throw new Error(`User pool configuration not found for environment: ${environment}`);
    }
    return {
      userPoolId: envConfig.userPoolId,
      clientId: envConfig.userPoolClientId
    };
  }

  getTestUserPassword(config: any): string {
    return config.testUser.password;
  }

  getTestUserEmailDomain(config: any): string {
    return config.testUser.emailDomain;
  }

  getTestUserEmailPattern(config: any): string {
    return config.testUser.emailPattern;
  }

  getIndraFeePercentage(config: any): number {
    return config.billing.indraFeePercentage;
  }

  getDefaultRegion(config: any): string {
    return config.aws.defaultRegion;
  }
}
