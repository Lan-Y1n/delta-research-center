import type { IncomingMessage, ServerResponse } from 'node:http'

export interface VaultService {
  handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean>
}

export function createVaultService(options?: { dataDir?: string; initialPassphrase?: string }): VaultService
