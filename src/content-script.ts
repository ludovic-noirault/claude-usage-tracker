import browser from 'webextension-polyfill';
import { parseUsagePage } from './parseUsagePage';

const USAGE_CONTENT_WAIT_MS = 8000;
const USAGE_POLL_MS = 500;

function hasUsageContent(doc: Document): boolean {
  const text = (doc.body as HTMLElement | null)?.innerText ?? doc.body?.textContent ?? '';
  return text.includes('% used') && text.includes('Current session') && text.includes('All models');
}

async function waitForUsageContent(doc: Document): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < USAGE_CONTENT_WAIT_MS) {
    if (hasUsageContent(doc)) return;
    await new Promise((resolve) => setTimeout(resolve, USAGE_POLL_MS));
  }
}

browser.runtime.onMessage.addListener((message) => {
  if ((message as { type?: string })?.type !== 'checkUsage') return undefined;
  return waitForUsageContent(document).then(() => parseUsagePage(document));
});
