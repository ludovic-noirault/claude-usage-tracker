export const GECKO_EXTENSION_ID = 'claude-usage@ludovicnoirault.dev';

export interface ExtensionManifest {
  manifest_version: number;
  name: string;
  version: string;
  description: string;
  permissions: string[];
  host_permissions: string[];
  action: {
    default_popup: string;
    default_icon?: Record<string, string>;
  };
  content_scripts: Array<{
    matches: string[];
    js: string[];
    run_at: string;
  }>;
  icons?: Record<string, string>;
  background?: {
    service_worker?: string;
    scripts?: string[];
  };
  browser_specific_settings?: {
    gecko: {
      id: string;
    };
  };
}

export function buildChromeManifest(base: ExtensionManifest): ExtensionManifest {
  const { background: _background, browser_specific_settings: _gecko, ...rest } = base;

  return {
    ...rest,
    background: {
      service_worker: 'background.js',
    },
  };
}

export function buildFirefoxManifest(base: ExtensionManifest): ExtensionManifest {
  const { background: _background, browser_specific_settings: _gecko, ...rest } = base;

  return {
    ...rest,
    background: {
      scripts: ['background.js'],
    },
    browser_specific_settings: {
      gecko: {
        id: GECKO_EXTENSION_ID,
      },
    },
  };
}
