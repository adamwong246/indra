import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as iam from "aws-cdk-lib/aws-iam";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as logs from "aws-cdk-lib/aws-logs";
import * as kms from "aws-cdk-lib/aws-kms";
import * as rds from "aws-cdk-lib/aws-rds";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";

// Add environment configuration interface
interface IndraStackProps extends cdk.StackProps {
  environment: "prod" | "test";
}

export class IndraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IndraStackProps) {
    super(scope, id, props);

    // Use environment-specific naming
    const envSuffix = props.environment === "test" ? "-test" : "-prod";

    // RDS PostgreSQL Database - Create VPC with only public subnets
    const vpc = new ec2.Vpc(this, "Vpc", {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        }
      ]
    });
    
    const database = new rds.DatabaseInstance(this, "Database", {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15,
      }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
      vpc: vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
      publiclyAccessible: true,
      databaseName: `indra_${props.environment === 'test' ? 'test' : 'prod'}`,
      credentials: rds.Credentials.fromGeneratedSecret('indra_admin'),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Allow connections from anywhere (for development)
    // In production, you should restrict this to specific IP ranges
    database.connections.allowDefaultPortFromAnyIpv4();
    
    // Add a more permissive security group rule to ensure connectivity
    // This explicitly allows all IP addresses on port 5432
    const securityGroup = database.connections.securityGroups[0];
    securityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(5432),
      'Allow PostgreSQL access from anywhere'
    );

    // DynamoDB table for usage aggregation
    const usageTable = new dynamodb.Table(this, "UsageTable", {
      tableName: `IndraUsageTable${envSuffix}`,
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Change for production
    });

    // DynamoDB table for cost aggregation
    const costTable = new dynamodb.Table(this, "CostTable", {
      tableName: `IndraCostTable${envSuffix}`,
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "periodStart", type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Users table for authentication
    const usersTable = new dynamodb.Table(this, "UsersTable", {
      tableName: `IndraUsersTable${envSuffix}`,
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Add global secondary index for email lookup
    usersTable.addGlobalSecondaryIndex({
      indexName: "EmailIndex",
      partitionKey: { name: "email", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // SES Configuration for email delivery
    // For test environment, we'll redirect all emails to a developer address
    const developerEmail = 'adamwong246@gmail.com'; // You can make this configurable
    
    // Import required modules for SES
    const ses = require('aws-cdk-lib/aws-ses');
    const sesActions = require('aws-cdk-lib/aws-ses-actions');
    
    // Create KMS key for email triggers (needed for test environment)
    const emailKey = props.environment === 'test' 
      ? new kms.Key(this, `EmailKey${envSuffix.replace("-", "")}`, {
          description: `KMS key for Cognito email triggers in ${props.environment} environment`,
          enableKeyRotation: true,
        })
      : undefined;

    // Cognito User Pool
    const userPool = new cognito.UserPool(
      this,
      `UserPool${envSuffix.replace("-", "")}`,
      {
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
        email: props.environment === 'test' 
          ? cognito.UserPoolEmail.withSES({
              fromEmail: `no-reply@indra-${props.environment}.com`,
              fromName: 'Indra Test',
              sesRegion: 'us-east-1',
              sesVerifiedDomain: `indra-${props.environment}.com`,
            })
          : undefined,
        // For test environment, configure email redirection
        // We'll add the trigger later after creating the Lambda function
        lambdaTriggers: undefined,
        customSenderKmsKey: emailKey,
      }
    );

    // User Pool Client
    const userPoolClient = new cognito.UserPoolClient(
      this,
      `UserPoolClient${envSuffix.replace("-", "")}`,
      {
        userPool,
        userPoolClientName: `IndraUserPoolClient${envSuffix}`,
        authFlows: {
          userPassword: true,
          userSrp: true,
        },
        generateSecret: false,
      }
    );

    // Admin Group
    const adminGroup = new cognito.CfnUserPoolGroup(
      this,
      `AdminGroup${envSuffix.replace("-", "")}`,
      {
        userPoolId: userPool.userPoolId,
        groupName: `Admin${envSuffix}`,
        description: "Administrators with full access",
      }
    );

    // SQS queue for usage events
    const usageQueue = new sqs.Queue(this, "UsageQueue", {
      queueName: `indra-usage-queue${envSuffix}`,
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(14),
    });

    // Lambda function to process usage from SQS
    const processUsageLambda = new lambda.Function(this, "ProcessUsage", {
      functionName: `IndraProcessUsage${envSuffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "processUsage.handler",
      code: lambda.Code.fromAsset("dist"),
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
    processUsageLambda.addEventSource(
      new lambdaEventSources.SqsEventSource(usageQueue)
    );

    // Cost processing Lambda
    const processCostsLambda = new lambda.Function(this, "ProcessCosts", {
      functionName: `IndraProcessCosts${envSuffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "processCosts.handler",
      code: lambda.Code.fromAsset("dist"),
      environment: {
        NODE_ENV: props.environment,
        COST_TABLE_NAME: costTable.tableName,
        STAGE: props.environment,
      },
      timeout: cdk.Duration.minutes(5),
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Add Cost Explorer permissions
    processCostsLambda.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ce:GetCostAndUsage"],
        resources: ["*"],
      })
    );
    costTable.grantReadWriteData(processCostsLambda);

    // Schedule cost processing (daily at 2 AM)
    new events.Rule(this, "CostProcessingSchedule", {
      schedule: events.Schedule.cron({ minute: "0", hour: "2" }),
      targets: [new targets.LambdaFunction(processCostsLambda)],
    });

    // API Lambda for user-facing endpoints
    const apiHandler = new lambda.Function(this, "ApiHandler", {
      functionName: `IndraApiHandler${envSuffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "apiHandler.handler",
      code: lambda.Code.fromAsset("dist"),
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
      "cognito-idp:AdminGetUser",
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminSetUserPassword",
      "cognito-idp:AdminAddUserToGroup",
      "cognito-idp:AdminRemoveUserFromGroup",
      "cognito-idp:AdminInitiateAuth",
      "cognito-idp:AdminConfirmSignUp",
      "cognito-idp:SignUp",
      "cognito-idp:ConfirmSignUp",
      "cognito-idp:ResendConfirmationCode",
      "cognito-idp:InitiateAuth",
      "cognito-idp:GetUser"
    );

    // API Gateway
    const api = new apigateway.RestApi(this, "IndraApi", {
      restApiName: `Indra API ${props.environment.toUpperCase()}`,
      description: `API for Indra social network - ${props.environment}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          "Content-Type",
          "Authorization",
          "X-Amz-Date",
          "X-Api-Key",
          "X-Amz-Security-Token",
        ],
        allowCredentials: true,
      },
    });

    // Auth endpoints
    const authResource = api.root.addResource("auth");
    authResource
      .addResource("signup")
      .addMethod("POST", new apigateway.LambdaIntegration(apiHandler));
    authResource
      .addResource("login")
      .addMethod("POST", new apigateway.LambdaIntegration(apiHandler));
    authResource
      .addResource("confirm")
      .addMethod("POST", new apigateway.LambdaIntegration(apiHandler));
    authResource
      .addResource("resend-confirmation")
      .addMethod("POST", new apigateway.LambdaIntegration(apiHandler));

    // Usage endpoints
    const usageResource = api.root.addResource("usage");
    const userIdResource = usageResource.addResource("{userId}");

    userIdResource.addMethod(
      "GET",
      new apigateway.LambdaIntegration(apiHandler)
    );
    usageResource.addMethod(
      "POST",
      new apigateway.LambdaIntegration(apiHandler)
    );

    // Cost endpoints
    const costsResource = api.root.addResource("costs");
    const costsUserIdResource = costsResource.addResource("{userId}");

    costsUserIdResource.addMethod(
      "GET",
      new apigateway.LambdaIntegration(apiHandler)
    );
    costsResource.addMethod(
      "POST",
      new apigateway.LambdaIntegration(apiHandler)
    );

    // Add manual cost processing endpoint
    const costsProcessResource = costsResource.addResource("process");
    costsProcessResource.addMethod(
      "POST",
      new apigateway.LambdaIntegration(apiHandler),
      {
        authorizationType: apigateway.AuthorizationType.NONE, // We handle auth in the Lambda
      }
    );

    // Frontend hosting infrastructure
    const frontendBucket = new s3.Bucket(this, "FrontendBucket", {
      bucketName: `indra-frontend-${props.environment}-${this.account}`,
      websiteIndexDocument: "index.html",
      websiteErrorDocument: "index.html",
      publicReadAccess: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true, // For easier cleanup in development
    });

    // Create Origin Access Identity for CloudFront
    const originAccessIdentity = new cloudfront.OriginAccessIdentity(
      this,
      "FrontendOAI",
      {
        comment: `OAI for Indra frontend ${props.environment}`,
      }
    );

    // Grant CloudFront access to the S3 bucket
    frontendBucket.grantRead(originAccessIdentity);

    // CloudFront distribution
    const distribution = new cloudfront.CloudFrontWebDistribution(
      this,
      "FrontendDistribution",
      {
        originConfigs: [
          {
            s3OriginSource: {
              s3BucketSource: frontendBucket,
              originAccessIdentity: originAccessIdentity,
            },
            behaviors: [{ isDefaultBehavior: true }],
          },
        ],
        errorConfigurations: [
          {
            errorCode: 404,
            responseCode: 200,
            responsePagePath: "/index.html",
          },
          {
            errorCode: 403,
            responseCode: 200,
            responsePagePath: "/index.html",
          },
        ],
      }
    );

    // Deploy frontend files
    new s3deploy.BucketDeployment(this, "FrontendDeployment", {
      sources: [s3deploy.Source.asset("frontend-dist")],
      destinationBucket: frontendBucket,
      distribution,
      distributionPaths: ["/*"],
    });

    // Output important URLs
    new cdk.CfnOutput(this, "ApiUrl", {
      value: api.url,
      description: `${props.environment.toUpperCase()} API URL`,
    });

    new cdk.CfnOutput(this, "UsageQueueUrl", {
      value: usageQueue.queueUrl,
      description: `${props.environment.toUpperCase()} Usage Queue URL`,
    });

    new cdk.CfnOutput(this, "FrontendUrl", {
      value: `https://${distribution.distributionDomainName}`,
      description: `${props.environment.toUpperCase()} Frontend URL`,
    });

    // SES Configuration for test environment email redirection
    if (props.environment === 'test') {
      // Import required modules
      const ses = require('aws-cdk-lib/aws-ses');
      
      // Use the emailKey we created earlier
      if (!emailKey) {
        throw new Error('Email key is not defined for test environment');
      }
      
      // Create SES email identity for the developer email
      const emailIdentity = new ses.EmailIdentity(this, `DeveloperEmailIdentity${envSuffix.replace("-", "")}`, {
        identity: ses.Identity.email(developerEmail),
      });

      // Grant the email redirect Lambda function permissions to send emails via SES
      const emailRedirectLambda = new lambda.Function(this, `EmailRedirectLambda${envSuffix.replace("-", "")}`, {
        functionName: `IndraEmailRedirect${envSuffix}`,
        runtime: lambda.Runtime.NODEJS_18_X,
        handler: 'emailRedirect.handler',
        code: lambda.Code.fromAsset("dist"),
        environment: {
          DEVELOPER_EMAIL: developerEmail,
          ENVIRONMENT: props.environment,
        },
      });
      
      // Grant SES permissions to the email redirect Lambda
      emailRedirectLambda.addToRolePolicy(new iam.PolicyStatement({
        actions: [
          'ses:SendEmail',
          'ses:SendRawEmail',
        ],
        resources: ['*'], // Use wildcard since emailIdentityArn might not be available yet
      }));

      // Grant the Lambda function permissions to use the KMS key
      emailKey.grantEncryptDecrypt(emailRedirectLambda);
      
      // Update the user pool to use the email redirect Lambda
      userPool.addTrigger(cognito.UserPoolOperation.CUSTOM_EMAIL_SENDER, emailRedirectLambda);
      
      // Set the KMS key for the user pool's custom email sender
      // This needs to be done through the user pool's email configuration
      // We'll need to recreate the user pool with the proper configuration
      // For now, we'll add the KMS key to the user pool's email configuration
      const cfnUserPool = userPool.node.defaultChild as cognito.CfnUserPool;
      cfnUserPool.emailConfiguration = {
        emailSendingAccount: 'DEVELOPER',
        from: `no-reply@indra-${props.environment}.com`,
        sourceArn: emailIdentity.emailIdentityArn,
        configurationSet: undefined
      };

      // Add outputs for SES configuration
      new cdk.CfnOutput(this, "SesVerifiedEmail", {
        value: developerEmail,
        description: "SES verified email for test environment - check your email to verify",
      });

      console.log(`📧 Email redirection configured for test environment`);
      console.log(`   Developer email: ${developerEmail}`);
      console.log(`   IMPORTANT: Check ${developerEmail} for verification email from AWS SES`);
    }

    // Add Cognito outputs
    new cdk.CfnOutput(this, "UserPoolId", {
      value: userPool.userPoolId,
      description: `${props.environment.toUpperCase()} User Pool ID`,
    });

    new cdk.CfnOutput(this, "UserPoolClientId", {
      value: userPoolClient.userPoolClientId,
      description: `${props.environment.toUpperCase()} User Pool Client ID`,
    });

    // Add developer email output for test environment
    if (props.environment === 'test') {
      new cdk.CfnOutput(this, "DeveloperEmail", {
        value: developerEmail,
        description: "Developer email for test environment email redirection",
      });
    }
  }
}
