import { Command } from 'commander';

export function setupBuildCommands(program: Command) {
  program
    .command('build')
    .description('Build the project')
    .option('--frontend', 'Build frontend only')
    .option('--lambda', 'Build Lambda functions only')
    .action((options: { frontend?: boolean; lambda?: boolean }) => {
      if (options.frontend) {
        console.log('🏗️ Building frontend...\n');
        console.log('Run: npm run build:frontend');
      } else if (options.lambda) {
        console.log('🏗️ Building Lambda functions...\n');
        console.log('Run: npm run build:lambda');
      } else {
        console.log('🏗️ Building entire project...\n');
        console.log('Run: npm run build');
      }
    });
}
