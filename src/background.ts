import browser from 'webextension-polyfill';
import { computeBadgeColor, computeBadgeText } from './badge';
import { USAGE_URL } from './constants';
import { RefreshCoordinator } from './refresh-coordinator';
import type { ParsedUsage, UsageData } from './types';

const ALARM_NAME = 'refresh-usage';
const REFRESH_MINUTES = 15;
const SCRAPE_TIMEOUT_MS = 10000;
const SPA_RENDER_DELAY_MS = 2500;

const refreshCoordinator = new RefreshCoordinator();

async function setBadge(usage: UsageData): Promise<void> {
  await browser.action.setBadgeText({ text: computeBadgeText(usage) });
  await browser.action.setBadgeBackgroundColor({ color: computeBadgeColor(usage) });
}

async function scrapeUsage(): Promise<ParsedUsage | null> {
  const tab = await browser.tabs.create({ url: USAGE_URL, active: false });
  const tabId = tab.id;
  if (tabId === undefined) return null;

  try {
    return await new Promise<ParsedUsage | null>((resolve) => {
      const timeout = setTimeout(() => resolve(null), SCRAPE_TIMEOUT_MS);

      const onUpdated = (updatedTabId: number, changeInfo: browser.Tabs.OnUpdatedChangeInfoType) => {
        if (updatedTabId !== tabId || changeInfo.status !== 'complete') return;
        browser.tabs.onUpdated.removeListener(onUpdated);

        setTimeout(async () => {
          try {
            const result = await browser.tabs.sendMessage(tabId, { type: 'checkUsage' });
            clearTimeout(timeout);
            resolve((result as ParsedUsage | null) ?? null);
          } catch {
            clearTimeout(timeout);
            resolve(null);
          }
        }, SPA_RENDER_DELAY_MS);
      };

      browser.tabs.onUpdated.addListener(onUpdated);
    });
  } finally {
    await browser.tabs.remove(tabId);
  }
}

export async function refreshUsage(): Promise<void> {
  return refreshCoordinator.run(async () => {
    const parsed = await scrapeUsage();
    const stored = await browser.storage.local.get('usage');
    const previous = stored.usage as UsageData | undefined;

    const usage: UsageData = parsed
      ? { ...parsed, lastCheckedAt: new Date().toISOString(), stale: false }
      : previous
        ? { ...previous, stale: true }
        : {
            session: { percentUsed: 0, resetsLabel: 'unknown' },
            weekly: { percentUsed: 0, resetsLabel: 'unknown' },
            lastCheckedAt: new Date().toISOString(),
            stale: true,
          };

    await browser.storage.local.set({ usage });
    await setBadge(usage);
  });
}

browser.alarms.create(ALARM_NAME, { periodInMinutes: REFRESH_MINUTES });

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) void refreshUsage();
});

browser.runtime.onMessage.addListener((message) => {
  if ((message as { type?: string })?.type === 'refreshNow') {
    return refreshUsage();
  }
  return undefined;
});

void refreshUsage();
