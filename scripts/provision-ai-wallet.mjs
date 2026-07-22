import { spawnSync } from 'node:child_process'
import { Keypair } from '@solana/web3.js'

const keypair = Keypair.generate()
const secret = JSON.stringify(Array.from(keypair.secretKey))
const result = spawnSync('npx', ['wrangler', 'secret', 'put', 'AI_WALLET_SECRET_KEY', '--config', 'worker/wrangler.jsonc'], {
  cwd: new URL('..', import.meta.url),
  input: `${secret}\n`,
  encoding: 'utf8',
  stdio: ['pipe', 'pipe', 'pipe'],
})

if (result.status !== 0) {
  process.stderr.write(result.stderr || 'AI wallet provisioning failed.\n')
  process.exit(result.status || 1)
}

process.stdout.write(`${keypair.publicKey.toBase58()}\n`)
