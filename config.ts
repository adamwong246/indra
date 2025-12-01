import cdkOutputs from "./cdk-outputs-test.json";

export const config = {
  testUserPool: cdkOutputs.IndraStackTest.OutputsStackUserPoolId3D2E2F72,
  environments: {
    test: {
      apiUrl: 'https://kdll1o9svh.execute-api.us-east-1.amazonaws.com/prod/',
      frontendUrl: 'https://d9hox9ty0gcj6.cloudfront.net',
      userPoolId: cdkOutputs.IndraStackTest.OutputsStackUserPoolId3D2E2F72,
      userPoolClientId: cdkOutputs.IndraStackTest.OutputsStackUserPoolClientId984C3FCE,
    },
    prod: {
      // These will be populated after deploying the prod stack
      apiUrl: '',
      frontendUrl: '',
      userPoolId: '',
      userPoolClientId: ''
    }
  },
  // Safe config strings
  aws: {
    defaultRegion: 'us-east-1',
    defaultAccount: '268552146578'
  },
  testUser: {
    password: 'TestPassword123!',
    emailDomain: '@test.indra.com',
    emailPattern: 'TIMESTAMP-ADJECTIVE-NOUN-VERB-ADVERB'
  },
  billing: {
    indraFeePercentage: 0.1
  },
  resourceNames: {
    usageTablePrefix: 'IndraUsageTable',
    costTablePrefix: 'IndraCostTable',
    usageQueuePrefix: 'indra-usage-queue',
    processCostsFunctionPrefix: 'IndraProcessCosts'
  }
}
