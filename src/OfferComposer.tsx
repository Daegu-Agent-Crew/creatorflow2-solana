import { useState, type FormEvent } from 'react'
import { completeGeminiOffer, requestGeminiOfferChallenge } from './api'
import { connectPhantom, signPhantomMessage } from './phantom'

const ownerWallet = 'FWmGGKtczrdtWQJNdimApAfzBxEKdoDFwCFQtP9DEB5i'

export function OfferComposer({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [creatorName, setCreatorName] = useState('')
  const [youtubeChannel, setYoutubeChannel] = useState('')
  const [minimumViews, setMinimumViews] = useState('1')
  const [deadlineAt, setDeadlineAt] = useState(() => new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString().slice(0, 10))
  const [inviteUrl, setInviteUrl] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true); setMessage('')
    try {
      const { provider, wallet } = await connectPhantom()
      if (wallet !== ownerWallet) throw new Error('관리자 브랜드 지갑(FWmG…EB5i)을 Phantom에서 선택해 주세요.')
      const deadline = new Date(`${deadlineAt}T23:59:59+09:00`).toISOString()
      const challenge = await requestGeminiOfferChallenge({ creatorName, youtubeChannel, minimumViews: Number(minimumViews), deadlineAt: deadline })
      const signature = await signPhantomMessage(provider, challenge.message)
      const result = await completeGeminiOffer(challenge.challengeId, signature)
      const url = new URL(window.location.href)
      url.search = `?invite=${result.inviteToken}`
      url.hash = ''
      setInviteUrl(url.toString())
      onCreated()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '제안을 만들지 못했습니다.')
    } finally { setPending(false) }
  }

  return (
    <div className="detail-backdrop" role="presentation" onMouseDown={onClose}>
      <aside className="offer-composer" role="dialog" aria-modal="true" aria-label="새 크리에이터 제안" onMouseDown={(event) => event.stopPropagation()}>
        <button className="detail-close" onClick={onClose} aria-label="닫기">×</button>
        <span className="kicker">브랜드 AI 실행</span>
        <h2>새 크리에이터 제안</h2>
        {inviteUrl ? (
          <div className="invite-link-result">
            <strong>제안 링크가 준비됐습니다.</strong>
            <p>{creatorName}님은 이 링크에서 수락과 영상 제출만 하면 됩니다.</p>
            <input value={inviteUrl} readOnly aria-label="크리에이터 제안 링크" />
            <button className="primary-button" onClick={() => navigator.clipboard.writeText(inviteUrl)}>링크 복사</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label className="field"><span>크리에이터 이름</span><input value={creatorName} onChange={(event) => setCreatorName(event.target.value)} placeholder="예: 대구루" required /></label>
            <label className="field"><span>YouTube 채널명</span><input value={youtubeChannel} onChange={(event) => setYoutubeChannel(event.target.value)} placeholder="영상에 표시되는 채널명" required /></label>
            <div className="composer-criteria">
              <label className="field"><span>최소 조회수</span><input type="number" min="1" max="10000000" step="1" value={minimumViews} onChange={(event) => setMinimumViews(event.target.value)} required /></label>
              <label className="field"><span>제출 마감일</span><input type="date" value={deadlineAt} onChange={(event) => setDeadlineAt(event.target.value)} required /></label>
            </div>
            <div className="payout-preview"><span>지급 금액</span><strong>Gemini가 적합도에 따라 결정</strong></div>
            <button className="primary-button full-button" disabled={pending}>{pending ? 'Gemini 판단 중…' : '관리자 서명 후 제안 만들기'}</button>
          </form>
        )}
        {message ? <p className="api-message" role="status">{message}</p> : null}
      </aside>
    </div>
  )
}
