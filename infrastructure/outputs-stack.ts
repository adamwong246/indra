import * as cdk from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";

export interface OutputsStackProps extends cdk.StackProps {
  environment: "prod" | "test";
  api: apigateway.RestApi;
  usageQueue: sqs.Queue;
  distribution: cloudfront.CloudFrontWebDistribution;
  userPool: cognito.UserPool;
  userPoolClient: cognito.UserPoolClient;
  bastionHost?: ec2.BastionHostLinux;
  developerEmail?: string;
  databaseSecretArn?: string;
  databaseEndpoint?: string;
}

export class OutputsStack extends Construct {
  constructor(scope: Construct, id: string, props: OutputsStackProps) {
    super(scope, id);

    // Output important URLs
    new cdk.CfnOutput(this, "ApiUrl", {
      value: props.api.url,
      description: `${props.environment.toUpperCase()} API URL`,
    });

    new cdk.CfnOutput(this, "UsageQueueUrl", {
      value: props.usageQueue.queueUrl,
      description: `${props.environment.toUpperCase()} Usage Queue URL`,
    });

    new cdk.CfnOutput(this, "FrontendUrl", {
      value: `https://${props.distribution.distributionDomainName}`,
      description: `${props.environment.toUpperCase()} Frontend URL`,
    });

    // SES Configuration for test environment email redirection
    if (props.environment === 'test' && props.developerEmail) {
      new cdk.CfnOutput(this, "SesVerifiedEmail", {
        value: props.developerEmail,
        description: "SES verified email for test environment - check your email to verify",
      });
    }

    // Add Cognito outputs
    new cdk.CfnOutput(this, "UserPoolId", {
      value: props.userPool.userPoolId,
      description: `${props.environment.toUpperCase()} User Pool ID`,
    });

    new cdk.CfnOutput(this, "UserPoolClientId", {
      value: props.userPoolClient.userPoolClientId,
      description: `${props.environment.toUpperCase()} User Pool Client ID`,
    });

    // Add developer email output for test environment
    if (props.environment === 'test' && props.developerEmail) {
      new cdk.CfnOutput(this, "DeveloperEmail", {
        value: props.developerEmail,
        description: "Developer email for test environment email redirection",
      });
    }

    // Add database secret ARN output
    if (props.databaseSecretArn) {
      new cdk.CfnOutput(this, "DatabaseSecretArn", {
        value: props.databaseSecretArn,
        description: `${props.environment.toUpperCase()} Database Secret ARN`,
      });
    }

    // Add RDS endpoint output
    if (props.databaseEndpoint) {
      new cdk.CfnOutput(this, "DatabaseEndpoint", {
        value: props.databaseEndpoint,
        description: `${props.environment.toUpperCase()} Database Endpoint`,
      });
    }

    // Add bastion host output for test environment
    if (props.environment === 'test' && props.bastionHost) {
      // Get the public IP from the instance
      const publicIp = props.bastionHost.instance.instancePublicIp;
      
      if (publicIp) {
        new cdk.CfnOutput(this, "BastionHostPublicIp", {
          value: publicIp,
          description: "Bastion host public IP for database access",
        });

        new cdk.CfnOutput(this, "BastionHostConnectionCommand", {
          value: `ssh -i "your-key.pem" ec2-user@${publicIp}`,
          description: "SSH command to connect to bastion host",
        });
      } else {
        console.warn('⚠️ Bastion host does not have a public IP assigned');
      }
    }
  }
}
