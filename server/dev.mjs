import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const node = process.execPath;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [
  spawn(node, ['server/index.mjs'], { cwd: root, stdio: 'inherit' }),
  spawn(npm, ['run', 'dev', '--', '--host', '127.0.0.1'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' }),
];

function stop() {
  for (const child of children) if (!child.killed) child.kill();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of children) child.on('exit', (code) => {
  if (code && code !== 0) process.exitCode = code;
  stop();
});
