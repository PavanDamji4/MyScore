const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const projectRoot = __dirname;
const frontendRoot = path.join(projectRoot, 'Frontend');
const defaultFrontendPort = Number(process.env.FRONTEND_PORT || 5500);

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

const frontendServer = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const requestedPath = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const filePath = path.resolve(frontendRoot, `.${requestedPath}`);

  if (filePath !== frontendRoot && !filePath.startsWith(`${frontendRoot}${path.sep}`)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, contents) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Unable to read this file');
      return;
    }

    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(contents);
  });
});

function listenFrontend(candidatePort) {
  frontendServer.once('error', (error) => {
    if (error.code === 'EADDRINUSE' && candidatePort === defaultFrontendPort) {
      listenFrontend(candidatePort + 1);
      return;
    }
    throw error;
  });
  frontendServer.listen(candidatePort, '0.0.0.0', () => {
    console.log(`MyScore frontend running at http://localhost:${candidatePort}`);
  });
}

let stopping = false;
const apiChild = spawn(process.execPath, ['server.js'], {
  cwd: path.join(projectRoot, 'Backend'),
  stdio: 'inherit'
});

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  frontendServer.close();
  if (!apiChild.killed) apiChild.kill();
  process.exitCode = exitCode;
}

apiChild.on('error', (error) => {
  console.error(`[API] Could not start: ${error.message}`);
  stop(1);
});

apiChild.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[API] Stopped with exit code ${code}`);
    stop(code);
  }
});

listenFrontend(defaultFrontendPort);

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
