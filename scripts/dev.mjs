import { spawn } from 'node:child_process';

const child = spawn(
  process.execPath,
  ['./node_modules/next/dist/bin/next', 'dev', '-p', '3000', '-H', '0.0.0.0'],
  { stdio: 'inherit' },
);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!child.killed) {
      child.kill(signal);
    }
  });
}

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
