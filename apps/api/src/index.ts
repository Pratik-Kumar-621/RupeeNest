import { startServer } from './server.js';

startServer().catch((error: unknown) => {
  process.stderr.write('Failed to start RupeeNest API: ' + (error instanceof Error ? error.message : 'unknown error') + '\n');
  process.exitCode = 1;
});
