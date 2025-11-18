import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaEventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

// Add environment configuration interface
interface IndraStackProps extends cdk.StackProps {
  environment: 'prod' | 'test';
}

export class IndraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IndraStackProps) {
    super(scope, id, props);

    // Use environment-specific naming
    const envSuffix = props.environment === 'test' ? '-test' : '-prod';
    
    // DynamoDB table for usage aggregation
    const usageTable = new dynamodb.Table(this, 'UsageTable', {
      tableName: `IndraUsageTable${envSuffix}`,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Change for production
    });

    // DynamoDB table for cost aggregation
    const costTable = new dynamodb.Table(this, 'CostTable', {
      tableName: `IndraCostTable${envSuffix}`,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'periodStart', type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Users table for authentication
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: `IndraUsersTable${envSuffix}`,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Add global secondary index for email lookup
    usersTable.addGlobalSecondaryIndex({
      indexName: 'EmailIndex',
      partitionKey: { name: 'email', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Cognito User Pool
    const userPool = new cognito.UserPool(this, `UserPool${envSuffix.replace('-', '')}`, {
        userPoolName: `IndraUserPool${envSuffix}`,
        selfSignUpEnabled: true,
        signInAliases: {
            email: true,
        },
        autoVerify: {
            email: true,
        },
        standardAttributes: {
            email: {
                required: true,
                mutable: true,
            },
            givenName: {
                required: true,
                mutable: true,
            },
        },
        passwordPolicy: {
            minLength: 6,
            requireLowercase: true,
            requireUppercase: true,
            requireDigits: true,
            requireSymbols: false,
        },
        accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // User Pool Client
    const userPoolClient = new cognito.UserPoolClient(this, `UserPoolClient${envSuffix.replace('-', '')}`, {
        userPool,
        userPoolClientName: `IndraUserPoolClient${envSuffix}`,
        authFlows: {
            userPassword: true,
            userSrp: true,
        },
        generateSecret: false,
    });

    // Admin Group
    const adminGroup = new cognito.CfnUserPoolGroup(this, `AdminGroup${envSuffix.replace('-', '')}`, {
        userPoolId: userPool.userPoolId,
        groupName: `Admin${envSuffix}`,
        description: 'Administrators with full access',
    });

    // SQS queue for usage events
    const usageQueue = new sqs.Queue(this, 'UsageQueue', {
      queueName: `indra-usage-queue${envSuffix}`,
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(14),
    });

    // Lambda function to process usage from SQS
    const processUsageLambda = new lambda.Function(this, 'ProcessUsage', {
      functionName: `IndraProcessUsage${envSuffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'processUsage.handler',
      code: lambda.Code.fromAsset('dist'),
      environment: {
        NODE_ENV: props.environment,
        USAGE_TABLE_NAME: usageTable.tableName,
        USAGE_QUEUE_URL: usageQueue.queueUrl,
        STAGE: props.environment,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Grant permissions
    usageQueue.grantConsumeMessages(processUsageLambda);
    usageTable.grantReadWriteData(processUsageLambda);
    costTable.grantReadWriteData(processUsageLambda);

    // Trigger lambda from SQS
    processUsageLambda.addEventSource(new lambdaEventSources.SqsEventSource(usageQueue));

    // Cost processing Lambda
    const processCostsLambda = new lambda.Function(this, 'ProcessCosts', {
        functionName: `IndraProcessCosts${envSuffix}`,
        runtime: lambda.Runtime.NODEJS_18_X,
        handler: 'processCosts.handler',
        code: lambda.Code.fromAsset('dist'),
        environment: {
            NODE_ENV: props.environment,
            COST_TABLE_NAME: costTable.tableName,
            STAGE: props.environment,
        },
        timeout: cdk.Duration.minutes(5),
        logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Add Cost Explorer permissions
    processCostsLambda.addToRolePolicy(new iam.PolicyStatement({
        actions: ['ce:GetCostAndUsage'],
        resources: ['*'],
    }));
    costTable.grantReadWriteData(processCostsLambda);

    // Schedule cost processing (daily at 2 AM)
    new events.Rule(this, 'CostProcessingSchedule', {
        schedule: events.Schedule.cron({ minute: '0', hour: '2' }),
        targets: [new targets.LambdaFunction(processCostsLambda)],
    });

    // API Lambda for user-facing endpoints
    const apiHandler = new lambda.Function(this, 'ApiHandler', {
      functionName: `IndraApiHandler${envSuffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'apiHandler.handler',
      code: lambda.Code.fromAsset('dist'),
      environment: {
        NODE_ENV: props.environment,
        USAGE_TABLE_NAME: usageTable.tableName,
        COST_TABLE_NAME: costTable.tableName,
        USAGE_QUEUE_URL: usageQueue.queueUrl,
        USERS_TABLE_NAME: usersTable.tableName,
        USER_POOL_ID: userPool.userPoolId,
        USER_POOL_CLIENT_ID: userPoolClient.userPoolClientId,
        COST_PROCESSOR_FUNCTION_NAME: processCostsLambda.functionName,
        STAGE: props.environment,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    usageTable.grantReadData(apiHandler);
    costTable.grantReadWriteData(apiHandler);
    usageQueue.grantSendMessages(apiHandler);
    usersTable.grantReadWriteData(apiHandler);
    processCostsLambda.grantInvoke(apiHandler);
    
    // Grant API handler permission to access Cognito
    userPool.grant(
        apiHandler,
        'cognito-idp:AdminGetUser',
        'cognito-idp:AdminCreateUser',
        'cognito-idp:AdminSetUserPassword',
        'cognito-idp:AdminAddUserToGroup',
        'cognito-idp:AdminRemoveUserFromGroup',
        'cognito-idp:AdminInitiateAuth',
        'cognito-idp:SignUp',
        'cognito-idp:ConfirmSignUp'
    );

    // API Gateway
    const api = new apigateway.RestApi(this, 'IndraApi', {
      restApiName: `Indra API ${props.environment.toUpperCase()}`,
      description: `API for Indra social network - ${props.environment}`,
      defaultCorsPreflightOptions: {
        allowOrigins: [
          // 'http://localhost:8000',  // Development frontend
          // 'http://localhost:3000',  // Common React dev server port
          ...apigateway.Cors.ALL_ORIGINS  // Production - you might want to restrict this later
        ],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
        allowCredentials: true,
      },
    });

    // Auth endpoints
    const authResource = api.root.addResource('auth');
    authResource.addResource('signup').addMethod('POST', new apigateway.LambdaIntegration(apiHandler));
    authResource.addResource('login').addMethod('POST', new apigateway.LambdaIntegration(apiHandler));

    // Usage endpoints
    const usageResource = api.root.addResource('usage');
    const userIdResource = usageResource.addResource('{userId}');
    
    userIdResource.addMethod('GET', new apigateway.LambdaIntegration(apiHandler));
    usageResource.addMethod('POST', new apigateway.LambdaIntegration(apiHandler));

    // Cost endpoints
    const costsResource = api.root.addResource('costs');
    const costsUserIdResource = costsResource.addResource('{userId}');
    
    costsUserIdResource.addMethod('GET', new apigateway.LambdaIntegration(apiHandler));
    costsResource.addMethod('POST', new apigateway.LambdaIntegration(apiHandler));
    
    // Add manual cost processing endpoint
    const costsProcessResource = costsResource.addResource('process');
    costsProcessResource.addMethod('POST', new apigateway.LambdaIntegration(apiHandler), {
        authorizationType: apigateway.AuthorizationType.NONE, // We handle auth in the Lambda
    });

    // Frontend hosting infrastructure
    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: `indra-frontend-${props.environment}-${this.account}`,
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      publicReadAccess: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true, // For easier cleanup in development
    });

    // CloudFront distribution
    const distribution = new cloudfront.CloudFrontWebDistribution(this, 'FrontendDistribution', {
      originConfigs: [
        {
          s3OriginSource: {
            s3BucketSource: frontendBucket,
          },
          behaviors: [{ isDefaultBehavior: true }],
        },
      ],
      errorConfigurations: [
        {
          errorCode: 404,
          responseCode: 200,
          responsePagePath: '/index.html',
        },
        {
          errorCode: 403,
          responseCode: 200,
          responsePagePath: '/index.html',
        },
      ],
    });

    // Deploy frontend files
    new s3deploy.BucketDeployment(this, 'FrontendDeployment', {
      sources: [s3deploy.Source.asset('frontend-dist')],
      destinationBucket: frontendBucket,
      distribution,
      distributionPaths: ['/*'],
    });

    // Output important URLs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: `${props.environment.toUpperCase()} API URL`,
    });

    new cdk.CfnOutput(this, 'UsageQueueUrl', {
      value: usageQueue.queueUrl,
      description: `${props.environment.toUpperCase()} Usage Queue URL`,
    });

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: `https://${distribution.distributionDomainName}`,
      description: `${props.environment.toUpperCase()} Frontend URL`,
    });

    // Add Cognito outputs
    new cdk.CfnOutput(this, 'UserPoolId', {
      value: userPool.userPoolId,
      description: `${props.environment.toUpperCase()} User Pool ID`,
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
      description: `${props.environment.toUpperCase()} User Pool Client ID`,
    });
  }
}
