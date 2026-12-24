// What is left of Electron in a browser tab: links open in a new tab and the rest does nothing.
import { EDITION } from '@shared/edition'
const nothing = (): undefined => undefined
export const app = { getName: () => EDITION.name || 'App', getVersion: () => '1.0.0', getLocale: () => navigator.language, getPreferredSystemLanguages: () => [...navigator.languages], isPackaged: true, getPath: () => '/data', getAppPath: () => '/', on: nothing, once: nothing, off: nothing, quit: () => location.reload(), relaunch: nothing, exit: () => location.reload(), whenReady: async () => undefined, setBadgeCount: nothing, dock: undefined, commandLine: { hasSwitch: () => false, appendSwitch: nothing }, getLoginItemSettings: () => ({ openAtLogin: false }), setLoginItemSettings: nothing, setAppUserModelId: nothing }
export const shell = { openExternal: async (url: string) => { window.open(url, '_blank', 'noopener') }, showItemInFolder: nothing, openPath: async () => 'Not available in the web version', trashItem: async () => undefined }
export class BrowserWindow { static getAllWindows(): never[] { return [] } static getFocusedWindow(): null { return null } static fromWebContents(): null { return null } }
export class Notification { static isSupported(): boolean { return false } show(): void {} on(): void {} }
export const dialog = { showOpenDialog: async () => ({ canceled: true, filePaths: [] }), showSaveDialog: async () => ({ canceled: true, filePath: undefined }), showMessageBox: async () => ({ response: 0 }) }
export const nativeTheme = { shouldUseDarkColors: false, themeSource: 'system', on: nothing }
export const powerMonitor = { on: nothing, off: nothing, removeListener: nothing, getSystemIdleTime: () => 0, getSystemIdleState: () => 'active', isOnBatteryPower: () => false, onBatteryPower: false }
export const safeStorage = { isEncryptionAvailable: () => false, encryptString: (s: string) => s, decryptString: (s: unknown) => String(s), getSelectedStorageBackend: () => 'basic_text' }
export const nativeImage = { createFromPath: () => ({ isEmpty: () => true }), createFromBuffer: () => ({ isEmpty: () => true }), createEmpty: () => ({ isEmpty: () => true }) }
export const net = { fetch: (...a: Parameters<typeof fetch>) => fetch(...a), isOnline: () => navigator.onLine }
export const ipcMain = { handle: nothing, on: nothing }, clipboard = { writeText: (t: string) => void navigator.clipboard.writeText(t).catch(nothing), writeImage: nothing }, screen = { getPrimaryDisplay: () => ({ workAreaSize: { width: innerWidth, height: innerHeight } }), getAllDisplays: () => [] }, protocol = { handle: nothing, registerSchemesAsPrivileged: nothing }
export const session = { defaultSession: {}, fromPartition: () => ({}) }, Menu = class { static buildFromTemplate(): object { return { popup: nothing } } static setApplicationMenu(): void {} }, Tray = class {}, utilityProcess = { fork: () => { throw new Error('Not available in the web version') } }, webContents = { fromId: () => null, getAllWebContents: () => [] }
export default { app, shell }
