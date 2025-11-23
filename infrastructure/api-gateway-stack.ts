import * as cdk from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export interface ApiGatewayStackProps extends cdk.StackProps {
  environment: "prod" | "test";
  apiHandler: lambda.Function;
}

export class ApiGatewayStack extends Construct {
  public readonly api: apigateway.RestApi;

  constructor(scope: Construct, id: string, props: ApiGatewayStackProps) {
    super(scope, id);

    // API Gateway
    this.api = new apigateway.RestApi(this, "IndraApi", {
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
    const authResource = this.api.root.addResource("auth");
    authResource
      .addResource("signup")
      .addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));
    authResource
      .addResource("login")
      .addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));
    authResource
      .addResource("confirm")
      .addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));
    authResource
      .addResource("resend-confirmation")
      .addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));

    // Usage endpoints
    const usageResource = this.api.root.addResource("usage");
    const userIdResource = usageResource.addResource("{userId}");
    userIdResource.addMethod("GET", new apigateway.LambdaIntegration(props.apiHandler));
    usageResource.addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));

    // Cost endpoints
    const costsResource = this.api.root.addResource("costs");
    const costsUserIdResource = costsResource.addResource("{userId}");
    costsUserIdResource.addMethod("GET", new apigateway.LambdaIntegration(props.apiHandler));
    costsResource.addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler));

    // Add manual cost processing endpoint
    const costsProcessResource = costsResource.addResource("process");
    costsProcessResource.addMethod("POST", new apigateway.LambdaIntegration(props.apiHandler), {
      authorizationType: apigateway.AuthorizationType.NONE,
    });
  }
}
