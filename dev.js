const { spawn } = require('child_process');
const path = require('path');

const projectRoot = __dirname;
const services = [
  { name: 'API', cwd: path.join(projectRoot, 'Backend'), entry: 'server.js' },
  { name: 'Frontend', cwd: path.join(projectRoot, 'Frontend'), entry: 'server.js' }
];

let stopping = false;
let children = [];

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exitCode = exitCode;
}

children = services.map(({ name, cwd, entry }) => {
  const child = spawn(process.execPath, [entry], { cwd, stdio: 'inherit' });
  child.on('error', (error) => {
    console.error(`[${name}] Could not start: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] Stopped with exit code ${code}`);
      stop(code);
    }
  });
  return child;
});

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
