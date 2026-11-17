'use strict';
const offlineLabel = document.querySelector('#offline-status span');
const offlineAction = document.querySelector('#offline-action');
let offlineReady = false;
let updateReady = false;

function showOfflineState() {
  if (updateReady) return;
  if (!offlineReady) return;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  offlineLabel.textContent = !navigator.onLine ? 'Offline · leagues and results save on this phone' :
    standalone ? 'Ready offline · saved on this phone' :
      'Ready offline. In Safari, tap Share, then Add to Home Screen.';
}

window.addEventListener('online', showOfflineState);
window.addEventListener('offline', showOfflineState);

async function prepareOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    offlineLabel.textContent = 'Open the HTTPS link in Safari to enable offline access.';
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {scope: './'});
    function offerUpdate() {
      if (!registration.waiting || !navigator.serviceWorker.controller) return;
      updateReady = true;
      offlineLabel.textContent = 'An app update is ready. Your saved leagues will stay on this phone.';
      offlineAction.hidden = false;
      offlineAction.textContent = 'Update';
      offlineAction.onclick = () => registration.waiting?.postMessage('ACTIVATE_UPDATE');
    }
    offerUpdate();
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', offerUpdate);
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateReady) window.location.reload();
    });
    // ready resolves after every required app file has been cached and activated.
    let setupTimer;
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve, reject) => {
          setupTimer = setTimeout(() => reject(new Error('Offline download timed out')), 45000);
        })
      ]);
    } finally {
      clearTimeout(setupTimer);
    }
    offlineReady = true;
    showOfflineState();
  } catch {
    offlineLabel.textContent = 'Offline setup did not finish. Reconnect and tap Retry.';
    offlineAction.hidden = false;
    offlineAction.textContent = 'Retry';
    offlineAction.onclick = () => window.location.reload();
  }
}
prepareOffline();
