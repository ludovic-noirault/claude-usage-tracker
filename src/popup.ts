import browser from 'webextension-polyfill';
import { USAGE_URL } from './constants';
import { renderEmptyState, renderLoadingState, renderUsage } from './render-usage';
import type { UsageData } from './types';

function renderApp(usage: UsageData | undefined): string {
  return usage ? renderUsage(usage) : renderEmptyState();
}

function setRefreshBusy(busy: boolean): void {
  const refreshButton = document.getElementById('refresh');
  if (!(refreshButton instanceof HTMLButtonElement)) return;

  refreshButton.disabled = busy;
  refreshButton.classList.toggle('refresh-btn--busy', busy);
}

async function loadUsageIntoApp(app: HTMLElement): Promise<void> {
  const stored = await browser.storage.local.get('usage');
  const usage = stored.usage as UsageData | undefined;
  app.innerHTML = renderApp(usage);
}

async function init(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;

  await loadUsageIntoApp(app);

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.usage) return;
    app.innerHTML = renderApp(changes.usage.newValue as UsageData | undefined);
    setRefreshBusy(false);
  });

  document.getElementById('open-usage')?.addEventListener('click', async () => {
    await browser.tabs.create({ url: USAGE_URL, active: true });
  });

  document.getElementById('refresh')?.addEventListener('click', async () => {
    setRefreshBusy(true);
    app.innerHTML = renderLoadingState();

    try {
      await browser.runtime.sendMessage({ type: 'refreshNow' });
      await loadUsageIntoApp(app);
    } finally {
      setRefreshBusy(false);
    }
  });
}

void init();
