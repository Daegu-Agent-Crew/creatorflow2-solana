import { describe, expect, it } from 'vitest'
import { loadAiWallet } from '../src/automatic-payment'

describe('AI payment wallet', () => {
  it('rejects malformed secrets', () => expect(() => loadAiWallet('[1,2,3]')).toThrow('INVALID_AI_WALLET_SECRET'))
})
