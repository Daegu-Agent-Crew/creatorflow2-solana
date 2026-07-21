export type YoutubeMetrics = { viewCount: number; source: 'data_api' | 'public_page' }

export function parsePublicYoutubeViewCount(html: string) {
  const counts: number[] = []
  const patterns = [/\\?"viewCount\\?"\s*:\s*\\?"(\d+)\\?"/g, /itemprop=["']interactionCount["'][^>]*content=["'](\d+)["']/g]
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      const count = Number(match[1])
      if (Number.isSafeInteger(count) && count >= 0) counts.push(count)
    }
  }
  return counts.length ? Math.max(...counts) : null
}

export async function fetchYoutubeMetrics(videoId: string, apiKey?: string): Promise<YoutubeMetrics | null> {
  if (apiKey) {
    const params = new URLSearchParams({ part: 'statistics,status', id: videoId, key: apiKey })
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, { headers: { accept: 'application/json' } })
    if (response.ok) {
      const payload = await response.json() as { items?: Array<{ status?: { privacyStatus?: unknown }; statistics?: { viewCount?: unknown } }> }
      const item = payload.items?.[0]
      const viewCount = Number(item?.statistics?.viewCount)
      if (item?.status?.privacyStatus === 'public' && Number.isSafeInteger(viewCount) && viewCount >= 0) return { viewCount, source: 'data_api' }
      return null
    }
  }
  const response = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`, { headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; CreatorFlow/2.0)' } })
  if (!response.ok) return null
  const viewCount = parsePublicYoutubeViewCount(await response.text())
  return viewCount === null ? null : { viewCount, source: 'public_page' }
}
