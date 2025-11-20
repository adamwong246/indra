import { Command } from 'commander';

export function setupDeployCommands(program: Command) {
  const deployCommand = program.command('deploy')
    .description('Deployment operations');

  deployCommand
    .command('test')
    .description('Deploy to test environment')
    .action(() => {
      console.log('🚀 Deploying to test environment...\n');
      console.log('Run: npm run deploy:test');
    });

  deployCommand
    .command('prod')
    .description('Deploy to production environment')
    .action(() => {
      console.log('🚀 Deploying to production environment...\n');
      console.log('Run: npm run deploy:prod');
    });
}
