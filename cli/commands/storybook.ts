import { Command } from 'commander';

export function setupStorybookCommands(program: Command) {
  program
    .command('storybook')
    .description('Start Storybook development server to preview React components')
    .action(async () => {
      console.log('Starting Storybook...');
      const { spawn } = await import('child_process');
      const storybookProcess = spawn('npm', ['run', 'storybook'], {
        stdio: 'inherit',
        shell: true
      });
      
      storybookProcess.on('close', (code) => {
        console.log(`Storybook process exited with code ${code}`);
      });
    });
}
