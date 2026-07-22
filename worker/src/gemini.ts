export type GeminiPaymentDecision = { decision: 'approve' | 'reject'; amountUsdc: string; reason: string }
export type GeminiCreatorRecommendation = { fitScore: number; reason: string }

async function generateStructured<T>(apiKey: string, systemInstruction: string, input: unknown, responseSchema: unknown): Promise<T | null> {
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema },
    }),
  })
  if (!response.ok) return null
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }> }
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof text !== 'string') return null
  try { return JSON.parse(text) as T } catch { return null }
}

export async function recommendCreator(apiKey: string, input: { creatorName: string; youtubeChannel: string; campaignTitle: string }): Promise<GeminiCreatorRecommendation | null> {
  const result = await generateStructured<Partial<GeminiCreatorRecommendation>>(
    apiKey,
    'You are the CreatorFlow2 brand AI. Assess a YouTube creator for the campaign. Return a conservative integer fit score from 0 to 100 and a short Korean reason. Do not invent private or unavailable metrics.',
    input,
    { type: 'OBJECT', properties: { fitScore: { type: 'INTEGER', minimum: 0, maximum: 100 }, reason: { type: 'STRING' } }, required: ['fitScore', 'reason'] },
  )
  if (!result || !Number.isInteger(result.fitScore) || Number(result.fitScore) < 0 || Number(result.fitScore) > 100 || typeof result.reason !== 'string') return null
  return { fitScore: Number(result.fitScore), reason: result.reason.trim().slice(0, 240) }
}

export async function decideCreatorPayment(apiKey: string, input: {
  creatorName: string
  youtubeChannel: string
  videoTitle: string
  youtubeUrl: string
  viewCount: number
  minimumViews: number
  amountUsdc: string
  campaignCapUsdc: string
  dailyCapUsdc: string
}): Promise<GeminiPaymentDecision | null> {
  const result = await generateStructured<Partial<GeminiPaymentDecision>>(
    apiKey,
    'You are the CreatorFlow2 brand AI. Decide whether an already-submitted YouTube creator milestone should be paid. Approve only when the supplied objective facts meet the campaign rule. Never increase or change the proposed amount.',
    input,
    { type: 'OBJECT', properties: { decision: { type: 'STRING', enum: ['approve', 'reject'] }, amountUsdc: { type: 'STRING' }, reason: { type: 'STRING' } }, required: ['decision', 'amountUsdc', 'reason'] },
  )
  if (!result || (result.decision !== 'approve' && result.decision !== 'reject') || typeof result.amountUsdc !== 'string' || typeof result.reason !== 'string') return null
  return { decision: result.decision, amountUsdc: result.amountUsdc, reason: result.reason.trim().slice(0, 500) }
}
