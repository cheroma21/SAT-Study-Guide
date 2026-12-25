// Desktop-only pieces the shared handlers import: windows, the hidden browser for school platforms, printing and linked
// devices. Reading them is harmless. Using them explains that the web version does not have them.
import { AulaError } from '@main/services/errors'
const unavailable = (): never => { throw new AulaError('unavailable', 'This is not available in the web version.') }
export const platformBrowser = unavailable, liveBrowser = unavailable, remoteAccess = unavailable
export const electronRasterizer = { available: () => false, rasterize: unavailable, render: unavailable }
export const registerShutdownHook = (): (() => void) => () => undefined
export const printPlanToPDF = async (): Promise<never> => unavailable()
export const getMainWindow = (): null => null
export const contextGuard = { setExam: () => undefined, markAnswerField: () => undefined }
export const secretProtection = (): string => 'basic'
export const powerState = (): object => ({ onBattery: false, idle: false, hidden: false, focused: true, locked: false })
export const registerRentalSessions = (): void => undefined
