export type VideoSourceKind = 'youtube' | 'vimeo' | 'direct';

export interface ParsedVideoUrl {
  kind: VideoSourceKind;
  embedUrl?: string;
  directUrl?: string;
  thumbnailUrl?: string;
  watchUrl: string;
  providerLabel: string;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{4,15}$/;
const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|ogg)(\?|#|$)/i;

export function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = url.searchParams.get('v');
    if (vParam && YOUTUBE_ID_RE.test(vParam)) {
      return vParam;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    if (
      parts.length >= 2 &&
      (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') &&
      YOUTUBE_ID_RE.test(parts[1])
    ) {
      return parts[1];
    }
  }

  return null;
}

export function extractVimeoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      if (VIMEO_ID_RE.test(parts[i])) {
        return parts[i];
      }
    }
  }
  return null;
}

export function parseExternalVideoUrl(rawInput: string): ParsedVideoUrl | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const ytId = extractYouTubeId(parsed);
  if (ytId) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
      providerLabel: 'YouTube',
    };
  }

  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      watchUrl: `https://vimeo.com/${vimeoId}`,
      providerLabel: 'Vimeo',
    };
  }

  // Only allow direct media links over HTTPS (or HTTP in local dev) for recognized video files
  if (DIRECT_VIDEO_EXT_RE.test(parsed.pathname)) {
    return {
      kind: 'direct',
      directUrl: parsed.href,
      watchUrl: parsed.href,
      providerLabel: 'MP4 / Video URL',
    };
  }

  return null;
}

export function isSafeEmbedUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.youtube-nocookie.com' ||
      host === 'www.youtube.com' ||
      host === 'player.vimeo.com'
    );
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(url: string | undefined): url is string {
  if (!url) return false;
  if (url.startsWith('blob:') || url.startsWith('data:video/') || url.startsWith('/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
