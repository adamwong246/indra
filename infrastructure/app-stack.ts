import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaEventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import { Construct } from 'constructs';

export class IndraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB table for usage aggregation
    const usageTable = new dynamodb.Table(this, 'UsageTable', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Change for production
    });

    // Users table for authentication
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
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

    // SQS queue for usage events
    const usageQueue = new sqs.Queue(this, 'UsageQueue', {
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(14),
    });

    // Lambda function to process usage from SQS
    const processUsageLambda = new lambda.Function(this, 'ProcessUsage', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'lambda/processUsage.handler',
      code: lambda.Code.fromAsset('dist'),
      environment: {
        USAGE_TABLE_NAME: usageTable.tableName,
        USAGE_QUEUE_URL: usageQueue.queueUrl,
      },
    });

    // Grant permissions
    usageQueue.grantConsumeMessages(processUsageLambda);
    usageTable.grantReadWriteData(processUsageLambda);

    // Trigger lambda from SQS
    processUsageLambda.addEventSource(new lambdaEventSources.SqsEventSource(usageQueue));

    // API Lambda for user-facing endpoints
    const apiHandler = new lambda.Function(this, 'ApiHandler', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'lambda/apiHandler.handler',
      code: lambda.Code.fromAsset('dist'),
      environment: {
        USAGE_TABLE_NAME: usageTable.tableName,
        USAGE_QUEUE_URL: usageQueue.queueUrl,
        USERS_TABLE_NAME: usersTable.tableName,
        JWT_SECRET: 'your-jwt-secret-key-here-change-in-production', // Use AWS Secrets Manager in production
        PASSWORD_SALT: 'your-password-salt-here-change-in-production', // Add password salt
      },
    });

    usageTable.grantReadData(apiHandler);
    usageQueue.grantSendMessages(apiHandler);
    usersTable.grantReadWriteData(apiHandler);

    // API Gateway
    const api = new apigateway.RestApi(this, 'IndraApi', {
      restApiName: 'Indra Service',
      description: 'API for Indra social network',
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

    // Frontend hosting infrastructure
    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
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
    });

    new cdk.CfnOutput(this, 'UsageQueueUrl', {
      value: usageQueue.queueUrl,
    });

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: `https://${distribution.distributionDomainName}`,
    });
  }
}
