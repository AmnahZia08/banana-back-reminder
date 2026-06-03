const params = new URLSearchParams(window.location.search);
const isReminderWindow = params.get('reminder') === 'true';

const mainScreen = document.querySelector('[data-screen="main"]');
const reminderScreen = document.querySelector('[data-screen="reminder"]');
const countdown = document.getElementById('countdown');
const countdownLabel = document.getElementById('countdown-label');
const timerPanel = document.getElementById('timer-panel');
const mainMessage = document.getElementById('main-message');
const resetButton = document.getElementById('reset-button');
const dismissButton = document.getElementById('dismiss-button');
const reminderText = document.getElementById('reminder-text');
const remindersEnabled = document.getElementById('reminders-enabled');
const intervalMinutes = document.getElementById('interval-minutes');
const goblinHeading = document.getElementById('goblin-heading');

let timerState;
let tickInterval;

function showCorrectScreen() {
  mainScreen.hidden = isReminderWindow;
  reminderScreen.hidden = !isReminderWindow;
  document.documentElement.classList.toggle('reminder-mode', isReminderWindow);
  document.body.classList.toggle('reminder-mode', isReminderWindow);
}

function formatMinutesLabel(minutes) {
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

function updateSettingsControls(state) {
  if (!remindersEnabled || !intervalMinutes) {
    return;
  }

  remindersEnabled.checked = state.enabled;
  intervalMinutes.disabled = !state.enabled;

  if (document.activeElement !== intervalMinutes) {
    intervalMinutes.value = String(state.intervalMinutes);
  }
}

function onIntervalInput() {
  if (!intervalMinutes) {
    return;
  }

  const value = Number(intervalMinutes.value);
  if (!Number.isFinite(value) || value < 1) {
    return;
  }

  saveSettings({ intervalMinutes: value });
}

function updateCountdown() {
  if (!timerState || !countdown) {
    return;
  }

  if (!timerState.enabled) {
    countdown.textContent = '—';
    if (countdownLabel) {
      countdownLabel.hidden = false;
      countdownLabel.textContent = 'reminders off';
    }
    return;
  }

  const nextAt = Number(timerState.nextReminderAt);
  if (!Number.isFinite(nextAt) || nextAt <= 0) {
    return;
  }

  const remainingMs = Math.max(0, nextAt - Date.now());
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 0) {
    countdown.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    if (countdownLabel) {
      countdownLabel.textContent = '';
      countdownLabel.hidden = true;
    }
  } else {
    countdown.textContent = String(seconds);
    if (countdownLabel) {
      countdownLabel.hidden = false;
      countdownLabel.textContent = 'seconds until reminder';
    }
  }
}

function applyTimerState(state) {
  timerState = state;
  updateSettingsControls(state);

  if (goblinHeading) {
    goblinHeading.textContent = state.enabled
      ? 'Your posture goblin is awake'
      : 'Your posture goblin is on rest';
  }

  if (mainMessage) {
    mainMessage.textContent = state.enabled
      ? `A reminder pops up every ${formatMinutesLabel(state.intervalMinutes)}.`
      : 'Reminders are off.';
  }

  if (timerPanel) {
    timerPanel.classList.toggle('timer--paused', !state.enabled);
  }

  if (reminderText) {
    reminderText.textContent = state.reminderText;
  }

  updateCountdown();
}

async function saveSettings(partial) {
  applyTimerState(await window.bananaReminder.updateSettings(partial));
}

async function init() {
  showCorrectScreen();
  applyTimerState(await window.bananaReminder.getAppInfo());

  window.bananaReminder.onTimerState(applyTimerState);

  if (!isReminderWindow) {
    tickInterval = window.setInterval(updateCountdown, 250);

    remindersEnabled?.addEventListener('change', () => {
      saveSettings({ enabled: remindersEnabled.checked });
    });

    intervalMinutes?.addEventListener('input', onIntervalInput);
  }

  resetButton?.addEventListener('click', () => {
    window.bananaReminder.resetTimer();
  });

  dismissButton?.addEventListener('click', () => {
    window.bananaReminder.dismissReminder();
  });
}

window.addEventListener('beforeunload', () => {
  window.clearInterval(tickInterval);
});

init();
