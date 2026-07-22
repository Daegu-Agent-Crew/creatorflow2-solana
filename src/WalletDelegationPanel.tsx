import { useEffect, useState } from 'react'
import { confirmGeminiAutomationDelegation, confirmWalletDelegationRevocation, getGeminiAutomation, type GeminiAutomation } from './api'
import { connectPhantom } from './phantom'
import { approveDevnetUsdcDelegate, revokeDevnetUsdcDelegate } from './solanaPayment'

const devnetUsdcMint = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'

function shortWallet(wallet: string) { return `${wallet.slice(0, 6)}…${wallet.slice(-4)}` }

export function WalletDelegationPanel({ refreshKey }: { refreshKey: number }) {
  const [automation, setAutomation] = useState<GeminiAutomation | null>(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    getGeminiAutomation().then((result) => setAutomation(result.automation)).catch((error) => setMessage(error instanceof Error ? error.message : 'AI 자동 지급 설정을 불러오지 못했습니다.'))
  }, [refreshKey])

  async function approve() {
    if (!automation) return
    setPending(true); setMessage('')
    try {
      const { provider, wallet } = await connectPhantom()
      if (wallet !== automation.ownerWallet) throw new Error('관리자 브랜드 지갑(FWmG…EB5i)을 Phantom에서 선택해 주세요.')
      const result = await approveDevnetUsdcDelegate(provider, { ownerWallet: wallet, delegateWallet: automation.agentWallet, mint: devnetUsdcMint, allowanceBaseUnits: automation.allowanceBaseUnits })
      const confirmed = await confirmGeminiAutomationDelegation(result.transactionSignature)
      setAutomation((current) => current ? { ...current, delegation: confirmed.delegation } : current)
      setMessage('Gemini 브랜드 AI에 0.10 Devnet USDC 자동 지급 한도를 연결했습니다.')
    } catch (error) { setMessage(error instanceof Error ? error.message : '지갑 위임을 완료하지 못했습니다.') }
    finally { setPending(false) }
  }

  async function revoke() {
    const delegation = automation?.delegation
    if (!delegation) return
    setPending(true); setMessage('')
    try {
      const { provider, wallet } = await connectPhantom()
      if (wallet !== delegation.ownerWallet) throw new Error('관리자 브랜드 지갑을 Phantom에서 선택해 주세요.')
      const signature = await revokeDevnetUsdcDelegate(provider, { ownerWallet: wallet, tokenAccount: delegation.tokenAccount })
      const confirmed = await confirmWalletDelegationRevocation(delegation.delegationId, signature)
      setAutomation((current) => current ? { ...current, delegation: confirmed.delegation } : current)
      setMessage('AI 지갑의 자동 지급 권한을 해제했습니다.')
    } catch (error) { setMessage(error instanceof Error ? error.message : '위임 해제를 완료하지 못했습니다.') }
    finally { setPending(false) }
  }

  const active = automation?.delegation?.status === 'active'
  return (
    <article className="wallet-delegation-panel">
      <div className="section-heading"><div><span className="kicker">관리자 지갑 → Gemini AI 지갑</span><h2>자동 지급 예산</h2></div><span className={`state-badge ${active ? '' : 'muted-badge'}`}>{active ? '자동 지급 켜짐' : '연결 전'}</span></div>
      <div className="delegation-content">
        <div>
          <strong>{active ? '0.10 USDC 범위에서 자동 지급' : '0.10 USDC 예산과 수수료용 0.01 SOL 승인'}</strong>
          <p>Gemini가 지급을 결정하고 시스템 검증을 통과하면 AI 전용 지갑이 자동 서명합니다. 자금 소유권은 관리자 지갑에 남습니다.</p>
          {automation ? <small>AI 지급 지갑: {shortWallet(automation.agentWallet)} · Gemini {automation.geminiConfigured ? '연결됨' : '연결 필요'}</small> : null}
        </div>
        {active
          ? <button className="secondary-button" onClick={revoke} disabled={pending}>{pending ? '확인 중…' : '자동 지급 끄기'}</button>
          : <button className="primary-button" onClick={approve} disabled={pending || !automation}>{pending ? 'Phantom 확인 중…' : '자동 지급 예산 승인'}</button>}
      </div>
      {message ? <p className="api-message" role="status">{message}</p> : null}
    </article>
  )
}
