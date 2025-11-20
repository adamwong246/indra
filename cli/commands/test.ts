import { Command } from 'commander';

export function setupTestCommands(program: Command) {
  program
    .command('test')
    .description('Run tests')
    .action(() => {
      console.log('🧪 Running tests...\n');
      console.log('Run: npm test');
    });
}
