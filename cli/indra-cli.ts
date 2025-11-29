#!/usr/bin/env node
import { Command } from 'commander';

import { setupAuthCommands } from './commands/auth.js';
import { setupUserCommands } from './commands/user.js';
import { setupUsageCommands } from './commands/usage.js';
import { setupDeployCommands } from './commands/deploy.js';
import { setupAwsCommands } from './commands/aws.js';
import { setupLogsCommands } from './commands/logs.js';
import { setupCostCommands } from './commands/cost.js';
import { setupDbCommands } from './commands/db.js';
import { setupEnvCommands } from './commands/env.js';
import { setupTestCommands } from './commands/test.js';
import { setupBuildCommands } from './commands/build.js';
import { setupEmailCommands } from './commands/email.js';
import { setupNetworkCommands } from './commands/network.js';
import { setupStatusCommands } from './commands/status.js';
import { setupStorybookCommands } from './commands/storybook.js';

const program = new Command();

program
  .name('indra')
  .description('Indra Developer CLI Tool')
  .version('1.0.0');

// Setup commands from modules
setupAuthCommands(program);
setupUserCommands(program);
setupUsageCommands(program);
setupDeployCommands(program);
setupAwsCommands(program);
setupLogsCommands(program);
setupCostCommands(program);
setupDbCommands(program);
setupEnvCommands(program);
setupTestCommands(program);
setupBuildCommands(program);
setupEmailCommands(program);
setupNetworkCommands(program);
setupStatusCommands(program);
setupStorybookCommands(program);


program.parse();

if (!process.argv.slice(2).length) {
  program.outputHelp();
}
