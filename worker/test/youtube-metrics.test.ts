import { describe, expect, it } from 'vitest'
import { parsePublicYoutubeViewCount } from '../src/youtube-metrics'

describe('parsePublicYoutubeViewCount', () => {
  it('reads public watch page JSON', () => expect(parsePublicYoutubeViewCount('{"viewCount":"1234"}')).toBe(1234))
  it('reads escaped JSON', () => expect(parsePublicYoutubeViewCount(String.raw`\"viewCount\":\"9\" ... \"viewCount\":\"42\"`)).toBe(42))
  it('fails closed', () => expect(parsePublicYoutubeViewCount('<html>no metrics</html>')).toBeNull())
})
