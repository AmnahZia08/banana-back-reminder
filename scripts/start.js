const { spawn } = require('child_process');
const path = require('path');
const electronPath = require('electron');

const env = { ...process.env };

// Cursor and some editor shells set this while running Electron-based tools.
// The desktop app needs the real Electron runtime, not Electron-as-Node.
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, [path.join(__dirname, '..')], {
  env,
  stdio: 'inherit',
  windowsHide: false
});

child.on('close', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
