const { app, BrowserWindow, ipcMain, screen } = require('electron');
const fs = require('fs');
const path = require('path');

const REMINDER_TEXT = 'Straighten your back, you banana-shaped idiot!';
const DEFAULT_SETTINGS = {
  enabled: true,
  intervalMinutes: 1
};
const MIN_INTERVAL_MINUTES = 1;
const MAX_INTERVAL_MINUTES = 480;

const SETTINGS_PATH = () => path.join(app.getPath('userData'), 'settings.json');

let mainWindow;
let reminderWindow;
let reminderTimer;
let nextReminderAt = 0;
let settings = { ...DEFAULT_SETTINGS };

function clampIntervalMinutes(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value)) {
    return DEFAULT_SETTINGS.intervalMinutes;
  }

  return Math.min(MAX_INTERVAL_MINUTES, Math.max(MIN_INTERVAL_MINUTES, Math.round(value)));
}

function loadSettings() {
  try {
    const stored = JSON.parse(fs.readFileSync(SETTINGS_PATH(), 'utf8'));
    let intervalMinutes = stored.intervalMinutes;

    if (intervalMinutes === undefined && stored.intervalSeconds !== undefined) {
      intervalMinutes = Math.max(1, Math.round(stored.intervalSeconds / 60));
    }

    settings = {
      enabled: Boolean(stored.enabled),
      intervalMinutes: clampIntervalMinutes(intervalMinutes)
    };
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  fs.mkdirSync(path.dirname(SETTINGS_PATH()), { recursive: true });
  fs.writeFileSync(SETTINGS_PATH(), JSON.stringify(settings, null, 2), 'utf8');
}

function getIntervalMs() {
  return settings.intervalMinutes * 60 * 1000;
}

const MAIN_WINDOW_WIDTH = 420;
const MAIN_WINDOW_HEIGHT = 600;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: MAIN_WINDOW_WIDTH,
    height: MAIN_WINDOW_HEIGHT,
    minWidth: MAIN_WINDOW_WIDTH,
    maxWidth: MAIN_WINDOW_WIDTH,
    minHeight: MAIN_WINDOW_HEIGHT,
    maxHeight: MAIN_WINDOW_HEIGHT,
    resizable: false,
    title: 'Banana Back Reminder',
    backgroundColor: '#fff7cb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showReminderWindow() {
  if (!settings.enabled) {
    return;
  }

  if (reminderWindow && !reminderWindow.isDestroyed()) {
    reminderWindow.destroy();
    reminderWindow = null;
  }

  const { workArea } = screen.getPrimaryDisplay();
  const width = 400;
  const height = 72;

  reminderWindow = new BrowserWindow({
    width,
    height,
    x: Math.round(workArea.x + workArea.width - width - 12),
    y: Math.round(workArea.y + 12),
    title: 'Posture reminder',
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  reminderWindow.loadFile(path.join(__dirname, 'index.html'), {
    query: { reminder: 'true' }
  });

  reminderWindow.webContents.on('did-finish-load', () => {
    reminderWindow.setBackgroundColor('#00000000');
  });

  reminderWindow.on('closed', () => {
    reminderWindow = null;
  });
}

function getTimerState() {
  return {
    nextReminderAt,
    intervalMs: getIntervalMs(),
    intervalMinutes: settings.intervalMinutes,
    enabled: settings.enabled,
    reminderText: REMINDER_TEXT
  };
}

function broadcastTimerState() {
  if (!mainWindow) {
    return;
  }

  mainWindow.webContents.send('timer-state', getTimerState());
}

function stopReminderLoop() {
  clearInterval(reminderTimer);
  reminderTimer = null;

  if (reminderWindow && !reminderWindow.isDestroyed()) {
    reminderWindow.close();
  }
}

function startReminderLoop() {
  stopReminderLoop();

  if (!settings.enabled) {
    nextReminderAt = 0;
    broadcastTimerState();
    return;
  }

  const intervalMs = getIntervalMs();
  nextReminderAt = Date.now() + intervalMs;
  reminderTimer = setInterval(triggerReminder, intervalMs);
  broadcastTimerState();
}

function triggerReminder() {
  if (!settings.enabled) {
    return;
  }

  nextReminderAt = Date.now() + getIntervalMs();
  showReminderWindow();
  broadcastTimerState();
}

function applySettings(partial) {
  if (typeof partial.enabled === 'boolean') {
    settings.enabled = partial.enabled;
  }

  if (partial.intervalMinutes !== undefined) {
    settings.intervalMinutes = clampIntervalMinutes(partial.intervalMinutes);
  }

  saveSettings();
  startReminderLoop();
  return getTimerState();
}

ipcMain.handle('app-info', () => getTimerState());

ipcMain.handle('update-settings', (_event, partial) => applySettings(partial));

ipcMain.on('dismiss-reminder', () => {
  if (reminderWindow) {
    reminderWindow.close();
  }
});

ipcMain.on('reset-timer', () => {
  startReminderLoop();
});

app.whenReady().then(() => {
  loadSettings();
  app.setAppUserModelId('com.bananaback.reminder');
  createMainWindow();
  startReminderLoop();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
      broadcastTimerState();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopReminderLoop();
});
