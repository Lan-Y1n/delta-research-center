import type { IncomingMessage, ServerResponse } from 'node:http'

export interface VaultService {
  handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean>
  startMessageScheduler(): Promise<void>
  sendMessageDigest(): Promise<number>
  close(): Promise<void>
}

export function loadSiteEnv(): void
export function createVaultService(options?: {
  dataDir?: string
  initialPassphrase?: string
  messageEnv?: NodeJS.ProcessEnv
}): VaultService
