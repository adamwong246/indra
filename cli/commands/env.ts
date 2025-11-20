import { Command } from 'commander';
import { config } from '../../config';

export function setupEnvCommands(program: Command) {
  program
    .command('env:info')
    .description('Show current environment configuration')
    .action(async () => {
      console.log('🔧 Indra Environment Information\n');
      console.log('Available Environments:');
      Object.entries(config.environments).forEach(([env, envConfig]) => {
        console.log(`\n${env.toUpperCase()}:`);
        console.log(`  API URL: ${envConfig.apiUrl || 'Not configured'}`);
        console.log(`  Frontend URL: ${envConfig.frontendUrl || 'Not configured'}`);
        console.log(`  User Pool ID: ${envConfig.userPoolId || 'Not configured'}`);
        console.log(`  User Pool Client ID: ${envConfig.userPoolClientId || 'Not configured'}`);
      });
    });
}
