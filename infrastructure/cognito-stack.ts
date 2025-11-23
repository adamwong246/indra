import * as cdk from "aws-cdk-lib";
import * as cognito from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

export interface CognitoStackProps extends cdk.StackProps {
  environment: "prod" | "test";
  developerEmail?: string;
}

export class CognitoStack extends Construct {
  public readonly userPool: cognito.UserPool;
  public readonly userPoolClient: cognito.UserPoolClient;

  constructor(scope: Construct, id: string, props: CognitoStackProps) {
    super(scope, id);

    const envSuffix = props.environment === "test" ? "-test" : "-prod";

    // Cognito User Pool
    this.userPool = new cognito.UserPool(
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
        // For test environment, use Cognito's default email (no SES)
        // This will send emails from no-reply@verificationemail.com
        email: cognito.UserPoolEmail.withCognito(),
        lambdaTriggers: undefined,
      }
    );

    // User Pool Client
    this.userPoolClient = new cognito.UserPoolClient(
      this,
      `UserPoolClient${envSuffix.replace("-", "")}`,
      {
        userPool: this.userPool,
        userPoolClientName: `IndraUserPoolClient${envSuffix}`,
        authFlows: {
          userPassword: true,
          userSrp: true,
        },
        generateSecret: false,
      }
    );

    // Admin Group
    new cognito.CfnUserPoolGroup(
      this,
      `AdminGroup${envSuffix.replace("-", "")}`,
      {
        userPoolId: this.userPool.userPoolId,
        groupName: `Admin${envSuffix}`,
        description: "Administrators with full access",
      }
    );
  }
}
