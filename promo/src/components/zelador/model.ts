export type ZeladorMode = 'setup' | 'finish';

export type ZeladorSwitches = {
  cleanup: boolean;
  syncExtensions: boolean;
  blockInternet: boolean;
  startWamp: boolean;
  removeMacosJunk: boolean;
  importDb: boolean;
  copyProject: boolean;
  monitorProcesses: boolean;
  killMonitoredProcesses: boolean;
  monitorExternalDrive: boolean;
  openInVscode: boolean;
  copyProjectBack: boolean;
};

/** Defaults documentados em AGENTS.md (settings.json). */
export const DEFAULT_SWITCHES: ZeladorSwitches = {
  cleanup: true,
  syncExtensions: true,
  blockInternet: false,
  startWamp: true,
  removeMacosJunk: true,
  importDb: true,
  copyProject: true,
  monitorProcesses: true,
  killMonitoredProcesses: false,
  monitorExternalDrive: true,
  openInVscode: true,
  copyProjectBack: true,
};

export type ZeladorFields = {
  workFolder: string;
  sourceFolder: string;
  dbFile: string;
  destinationFolder: string;
};

export const DEFAULT_FIELDS: ZeladorFields = {
  workFolder: 'C:\\wamp64\\www',
  sourceFolder: '',
  dbFile: '',
  destinationFolder: '',
};

export type ZeladorBanner = {
  kind: 'error' | 'warning' | 'info';
  title: string;
  text: string;
  showRetry?: boolean;
  showReload?: boolean;
};

export type ZeladorCardId =
  | 'cleanup'
  | 'extensions'
  | 'internet'
  | 'wamp'
  | 'workFolder'
  | 'sourceFolder'
  | 'macos'
  | 'importDb'
  | 'copyProject'
  | 'vscode'
  | 'monitorProcesses'
  | 'killProcesses'
  | 'monitorDrive'
  | 'copyBack';
