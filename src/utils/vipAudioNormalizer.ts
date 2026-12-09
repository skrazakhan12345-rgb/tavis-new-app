// Crystal-Clear VIP Video Audio Engine
// Provides soft dynamic range compression + volume normalization without muting cross-origin streams.

let sharedAudioCtx: AudioContext | null = null;
const connectedMediaElements = new WeakSet<HTMLMediaElement>();
const rejectedCorsElements = new WeakSet<HTMLMediaElement>();

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedAudioCtx) return sharedAudioCtx;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    sharedAudioCtx = new Ctx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export async function unlockVipAudioContext(): Promise<void> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      // Ignore if called before user gesture completes
    }
  }
}

function isSameOriginOrLocalStream(src: string): boolean {
  if (!src) return false;
  if (src.startsWith("blob:") || src.startsWith("data:") || src.startsWith("/")) return true;
  if (typeof window === "undefined") return false;
  try {
    const parsed = new URL(src, window.location.href);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function attachNormalizedVideoAudio(videoEl: HTMLVideoElement | null): void {
  if (!videoEl) return;
  if (connectedMediaElements.has(videoEl) || rejectedCorsElements.has(videoEl)) return;

  const currentSrc = videoEl.currentSrc || videoEl.src || "";
  // External MP4 CDNs without guaranteed ACAO headers become silent if routed through
  // createMediaElementSource without crossOrigin="anonymous" + CORS headers.
  // Keep external videos on clean native playback with normalized volume, and route
  // same-origin/blob/data/CORS-enabled videos through soft compressor + gain normalization.
  const canUseWebAudio =
    isSameOriginOrLocalStream(currentSrc) || videoEl.crossOrigin === "anonymous";

  if (!canUseWebAudio) {
    rejectedCorsElements.add(videoEl);
    return;
  }

  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  try {
    const source = ctx.createMediaElementSource(videoEl);
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(24, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.2, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.88, ctx.currentTime);

    source.connect(compressor);
    compressor.connect(gain);
    gain.connect(ctx.destination);

    connectedMediaElements.add(videoEl);
  } catch {
    rejectedCorsElements.add(videoEl);
  }
}

export async function playVideoSmoothly(
  videoEl: HTMLVideoElement | null,
  shouldMute: boolean,
  targetVolume = 0.88
): Promise<"unmuted" | "muted_fallback" | "error"> {
  if (!videoEl) return "error";

  try {
    videoEl.volume = Math.max(0, Math.min(1, targetVolume));
  } catch {
    // Some mobile browsers treat volume as read-only
  }

  if (!shouldMute) {
    await unlockVipAudioContext();
    attachNormalizedVideoAudio(videoEl);
  }

  videoEl.muted = shouldMute;

  try {
    await videoEl.play();
    return shouldMute ? "muted_fallback" : "unmuted";
  } catch {
    // Autoplay policy blocked unmuted playback prior to first gesture: play muted,
    // then unlock cleanly on the user's very first tap/scroll.
    if (!shouldMute) {
      try {
        videoEl.muted = true;
        await videoEl.play();
        return "muted_fallback";
      } catch {
        return "error";
      }
    }
    return "error";
  }
}

export function pauseAndSilenceVideo(videoEl: HTMLVideoElement | null): void {
  if (!videoEl) return;
  try {
    videoEl.muted = true;
    videoEl.pause();
  } catch {
    // Ignore pause failures during unmount
  }
}
