import { describe, it, expect } from 'vitest';
import {
  buildChromeManifest,
  buildFirefoxManifest,
  GECKO_EXTENSION_ID,
  type ExtensionManifest,
} from '../src/manifest';

const baseManifest: ExtensionManifest = {
  manifest_version: 3,
  name: 'Claude Usage Widget',
  version: '0.1.0',
  description: 'At-a-glance claude.ai usage tracking in your toolbar.',
  permissions: ['storage', 'alarms', 'tabs'],
  host_permissions: ['https://claude.ai/*'],
  action: {
    default_popup: 'popup.html',
  },
  content_scripts: [
    {
      matches: ['https://claude.ai/*'],
      js: ['content-script.js'],
      run_at: 'document_idle',
    },
  ],
};

describe('buildChromeManifest', () => {
  it('uses service_worker only', () => {
    const manifest = buildChromeManifest(baseManifest);

    expect(manifest.background).toEqual({ service_worker: 'background.js' });
    expect(manifest.background?.scripts).toBeUndefined();
    expect(manifest.browser_specific_settings).toBeUndefined();
  });
});

describe('buildFirefoxManifest', () => {
  it('uses scripts only and adds gecko id', () => {
    const manifest = buildFirefoxManifest(baseManifest);

    expect(manifest.background).toEqual({ scripts: ['background.js'] });
    expect(manifest.background?.service_worker).toBeUndefined();
    expect(manifest.browser_specific_settings).toEqual({
      gecko: { id: GECKO_EXTENSION_ID },
    });
  });
});
