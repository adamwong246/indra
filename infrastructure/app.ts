#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { IndraStack } from './app-stack';

const app = new cdk.App();

// Production stack
new IndraStack(app, 'IndraStackProd', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  environment: 'prod',
});

// Test stack
new IndraStack(app, 'IndraStackTest', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  environment: 'test',
});
