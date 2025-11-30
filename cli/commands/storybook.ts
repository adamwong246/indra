import { Command } from 'commander';

export function setupStorybookCommands(program: Command) {
  program
    .command('rakonto')
    .description('Rakonto development server to preview React components')
    .action(async () => {
      console.log('Starting Rakonto...');
      const { spawn } = await import('child_process');
      const storybookProcess = spawn('npx', ['rakonto', '--dev'], {
        stdio: 'inherit',
        shell: true
      });
      
      storybookProcess.on('close', (code) => {
        console.log(`Rakonto process exited with code ${code}`);
      });
    });
}
