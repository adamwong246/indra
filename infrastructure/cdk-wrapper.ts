#!/usr/bin/env node
import { execSync } from 'child_process';

// Get command line arguments
const args = process.argv.slice(2);

// Build the command to run
const command = `npx cdk ${args.join(' ')} --app "tsx infrastructure/app.ts"`;

console.log(`Running: ${command}`);

try {
  execSync(command, { stdio: 'inherit' });
} catch (error) {
  process.exit(1);
}
