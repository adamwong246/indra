import { Command } from 'commander';

export function setupAwsCommands(program: Command) {
  const awsCommand = program.command('aws')
    .description('AWS operations');

  awsCommand
    .command('login')
    .description('Setup AWS SSO login')
    .action(() => {
      console.log('🔐 Setting up AWS SSO login...\n');
      console.log('Run: npm run aws:sso:setup');
      console.log('Then: aws configure sso --profile indra-dev');
    });

  awsCommand
    .command('console')
    .description('Open AWS console for current environment')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action((options: { environment: string }) => {
      const env = options.environment;
      console.log(`🌐 Opening AWS console for ${env} environment...\n`);
      console.log(`Run: AWS_PROFILE=indra-${env} aws console`);
    });
}
