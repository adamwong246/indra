import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources";
import * as logs from "aws-cdk-lib/aws-logs";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as cognito from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

export interface LambdaStackProps extends cdk.StackProps {
  environment: "prod" | "test";
  usageTable: dynamodb.Table;
  costTable: dynamodb.Table;
  usersTable: dynamodb.Table;
  usageQueue: sqs.Queue;
  userPool: cognito.UserPool;
  userPoolClient: cognito.UserPoolClient;
}

export class LambdaStack extends Construct {
  public readonly processUsageLambda: lambda.Function;
  public readonly processCostsLambda: lambda.Function;
  public readonly apiHandler: lambda.Function;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id);

    const envSuffix = props.environment === "test" ? "-test" : "-prod";

    // Lambda function to process usage from SQS
    this.processUsageLambda = new lambda.Function(this, "ProcessUsage", {
      // Remove explicit function name to avoid naming conflicts
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "processUsage.handler",
      code: lambda.Code.fromAsset("dist"),
      environment: {
        NODE_ENV: props.environment,
        USAGE_TABLE_NAME: props.usageTable.tableName,
        USAGE_QUEUE_URL: props.usageQueue.queueUrl,
        STAGE: props.environment,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Grant permissions
    props.usageQueue.grantConsumeMessages(this.processUsageLambda);
    props.usageTable.grantReadWriteData(this.processUsageLambda);
    props.costTable.grantReadWriteData(this.processUsageLambda);

    // Trigger lambda from SQS
    this.processUsageLambda.addEventSource(
      new lambdaEventSources.SqsEventSource(props.usageQueue)
    );

    // Cost processing Lambda
    this.processCostsLambda = new lambda.Function(this, "ProcessCosts", {
      // Remove explicit function name to avoid naming conflicts
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "processCosts.handler",
      code: lambda.Code.fromAsset("dist"),
      environment: {
        NODE_ENV: props.environment,
        COST_TABLE_NAME: props.costTable.tableName,
        STAGE: props.environment,
      },
      timeout: cdk.Duration.minutes(5),
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Add Cost Explorer permissions
    this.processCostsLambda.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ce:GetCostAndUsage"],
        resources: ["*"],
      })
    );
    props.costTable.grantReadWriteData(this.processCostsLambda);

    // Schedule cost processing (daily at 2 AM)
    new events.Rule(this, "CostProcessingSchedule", {
      schedule: events.Schedule.cron({ minute: "0", hour: "2" }),
      targets: [new targets.LambdaFunction(this.processCostsLambda)],
    });

    // API Lambda for user-facing endpoints
    this.apiHandler = new lambda.Function(this, "ApiHandler", {
      // Remove explicit function name to avoid naming conflicts
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: "apiHandler.handler",
      code: lambda.Code.fromAsset("dist"),
      environment: {
        NODE_ENV: props.environment,
        USAGE_TABLE_NAME: props.usageTable.tableName,
        COST_TABLE_NAME: props.costTable.tableName,
        USAGE_QUEUE_URL: props.usageQueue.queueUrl,
        USERS_TABLE_NAME: props.usersTable.tableName,
        USER_POOL_ID: props.userPool.userPoolId,
        USER_POOL_CLIENT_ID: props.userPoolClient.userPoolClientId,
        COST_PROCESSOR_FUNCTION_NAME: this.processCostsLambda.functionName,
        STAGE: props.environment,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.usageTable.grantReadData(this.apiHandler);
    props.costTable.grantReadWriteData(this.apiHandler);
    props.usageQueue.grantSendMessages(this.apiHandler);
    props.usersTable.grantReadWriteData(this.apiHandler);
    this.processCostsLambda.grantInvoke(this.apiHandler);

    // Grant API handler permission to access Cognito
    props.userPool.grant(
      this.apiHandler,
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
  }
}
