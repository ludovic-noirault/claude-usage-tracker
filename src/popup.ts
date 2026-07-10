import browser from 'webextension-polyfill';
import { renderEmptyState, renderLoadingState, renderUsage } from './render-usage';
import type { UsageData } from './types';

async function init(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;

  const stored = await browser.storage.local.get('usage');
  const usage = stored.usage as UsageData | undefined;

  app.innerHTML = usage ? renderUsage(usage) : renderEmptyState();

  document.getElementById('refresh')?.addEventListener('click', async () => {
    app.innerHTML = renderLoadingState();
    await browser.runtime.sendMessage({ type: 'refreshNow' });
    const refreshed = await browser.storage.local.get('usage');
    const refreshedUsage = refreshed.usage as UsageData | undefined;
    app.innerHTML = refreshedUsage ? renderUsage(refreshedUsage) : renderEmptyState();
  });
}

void init();
