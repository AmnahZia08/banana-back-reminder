const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bananaReminder', {
  getAppInfo: () => ipcRenderer.invoke('app-info'),
  updateSettings: (partial) => ipcRenderer.invoke('update-settings', partial),
  dismissReminder: () => ipcRenderer.send('dismiss-reminder'),
  resetTimer: () => ipcRenderer.send('reset-timer'),
  onTimerState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('timer-state', listener);

    return () => ipcRenderer.removeListener('timer-state', listener);
  }
});
