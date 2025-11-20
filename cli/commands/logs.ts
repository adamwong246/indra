import { Command } from 'commander';
import { execSync } from 'child_process';

export function setupLogsCommands(program: Command) {
  const logsCommand = program.command('logs')
    .description('View application logs');

  logsCommand
    .command('api')
    .description('View API logs')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .option('-f, --follow', 'Follow log output in real-time', false)
    .action((options: { environment: string; follow: boolean }) => {
      const env = options.environment;
      const logGroupName = `/aws/lambda/IndraApiHandler-${env}`;
      
      console.log(`📋 API logs for ${env} environment:\n`);
      console.log(`Log Group: ${logGroupName}`);
      
      try {
        const followFlag = options.follow ? '--follow' : '';
        const command = `aws logs tail "${logGroupName}" ${followFlag} --format short`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('lambda <function>')
    .description('View Lambda function logs')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .option('-f, --follow', 'Follow log output in real-time', false)
    .action((functionName: string, options: { environment: string; follow: boolean }) => {
      const env = options.environment;
      const logGroupName = `/aws/lambda/${functionName}-${env}`;
      
      console.log(`📋 ${functionName} logs for ${env} environment:\n`);
      console.log(`Log Group: ${logGroupName}`);
      
      try {
        const followFlag = options.follow ? '--follow' : '';
        const command = `aws logs tail "${logGroupName}" ${followFlag} --format short`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('list-groups')
    .description('List available CloudWatch log groups')
    .option('--prefix <prefix>', 'Filter log groups by prefix')
    .action((options: { prefix?: string }) => {
      console.log('📋 Available CloudWatch Log Groups:\n');
      
      try {
        const prefixFlag = options.prefix ? `--log-group-name-prefix "${options.prefix}"` : '';
        const command = `aws logs describe-log-groups ${prefixFlag}`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to list log groups: ${error}`);
        process.exit(1);
      }
    });

  // Commands to replace the specific npm scripts
  logsCommand
    .command('api:test')
    .description('View API logs for test environment (replaces npm run logs:api:test)')
    .option('-f, --follow', 'Follow log output in real-time', false)
    .action((options: { follow: boolean }) => {
      console.log(`📋 API logs for test environment:\n`);
      
      try {
        const followFlag = options.follow ? '--follow' : '';
        const command = `aws logs describe-log-groups --log-group-name-prefix /aws/lambda/IndraApiHandler-test`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('api:prod')
    .description('View API logs for production environment (replaces npm run logs:api:prod)')
    .option('-f, --follow', 'Follow log output in real-time', false)
    .action((options: { follow: boolean }) => {
      console.log(`📋 API logs for production environment:\n`);
      
      try {
        const followFlag = options.follow ? '--follow' : '';
        const command = `aws logs describe-log-groups --log-group-name-prefix /aws/lambda/IndraApiHandler-prod`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('api:all')
    .description('View all API logs (replaces npm run logs:api:all)')
    .action(() => {
      console.log(`📋 All API logs:\n`);
      
      try {
        const command = `aws logs describe-log-groups --log-group-name-prefix /aws/lambda/IndraApiHandler`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('test')
    .description('View test environment logs (replaces npm run logs:test)')
    .action(() => {
      console.log(`📋 Test environment logs:\n`);
      
      try {
        const command = `aws logs describe-log-groups --log-group-name-prefix /aws/lambda/IndraStackTest`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('prod')
    .description('View production environment logs (replaces npm run logs:prod)')
    .action(() => {
      console.log(`📋 Production environment logs:\n`);
      
      try {
        const command = `aws logs describe-log-groups --log-group-name-prefix /aws/lambda/IndraStackProd`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to fetch logs: ${error}`);
        process.exit(1);
      }
    });

  logsCommand
    .command('search <pattern>')
    .description('Search logs for a specific pattern')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .option('--log-group <logGroup>', 'Specific log group to search')
    .option('--since <time>', 'Search logs since time (e.g., 1h, 2d, 2023-01-01)')
    .action((pattern: string, options: { environment: string; logGroup?: string; since?: string }) => {
      const env = options.environment;
      const logGroupName = options.logGroup || `/aws/lambda/IndraApiHandler-${env}`;
      
      console.log(`🔍 Searching for "${pattern}" in ${logGroupName}:\n`);
      
      try {
        const sinceFlag = options.since ? `--start-time ${calculateStartTime(options.since)}` : '';
        const command = `aws logs filter-log-events --log-group-name "${logGroupName}" --filter-pattern "${pattern}" ${sinceFlag}`;
        console.log(`Running: ${command}\n`);
        execSync(command, { stdio: 'inherit' });
      } catch (error) {
        console.error(`❌ Failed to search logs: ${error}`);
        process.exit(1);
      }
    });
}

function calculateStartTime(since: string): number {
  if (!since) {
    return Math.floor((Date.now() - (60 * 60 * 1000)) / 1000); // 1 hour ago
  }
  
  // Parse relative time
  const match = since.match(/^(\d+)([hmd])$/);
  if (match) {
    const value = parseInt(match[1]);
    const unit = match[2];
    
    let multiplier = 60 * 60 * 1000; // hours default
    if (unit === 'm') multiplier = 60 * 1000; // minutes
    if (unit === 'd') multiplier = 24 * 60 * 60 * 1000; // days
    
    return Math.floor((Date.now() - (value * multiplier)) / 1000);
  }
  
  // Try to parse as absolute date
  const date = new Date(since);
  if (!isNaN(date.getTime())) {
    return Math.floor(date.getTime() / 1000);
  }
  
  console.log('⚠️  Could not parse time, defaulting to 1 hour ago');
  return Math.floor((Date.now() - (60 * 60 * 1000)) / 1000);
}
