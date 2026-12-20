/**
 * The intro's video for TitleScene, wherever it plays: here, or inside the Game Boy on
 * alexramalho.dev on the page around the game (audio.ts's videoCommand), which is the page that
 * gets the taps, and so the one a phone lets start a video. Either way it's laid over the game's
 * screen and answers to the same calls.
 */
import { IntroVideo, type Rect, type VideoState } from './audio';
import { EMBEDDED } from './controls';
import { AUDIO_MODULE } from './sound';

export interface Video {
  play(withSound: boolean): void;
  seek(t: number): void;
  loopVideo(t: number): void;
  fadeOut(ms: number): void;
  show(on: boolean): void;
  hint(text: string | null): void;
  place(r: Rect): void;
  remove(): void;
  state(): VideoState;
}

export function introVideo(src: string, musicSrc?: string): Video {
  const videoUrl = new URL(src, location.href).href;
  const musicUrl = musicSrc ? new URL(musicSrc, location.href).href : undefined;
  return EMBEDDED ? new OnPage(videoUrl, musicUrl) : new IntroVideo(videoUrl, musicUrl);
}

/** The video (and its synced music) on the Game Boy page: commands go there, state comes back every frame. */
class OnPage implements Video {
  private last: VideoState = { t: 0, waiting: true, ended: false, buffered: 0, refused: false };
  private seeking?: { t: number; loop: boolean }; // a seek the page hasn't caught up with yet
  private readonly listen = (event: MessageEvent) => {
    if (event.source === window.parent && event.data?.kind === 'video-state' && event.data.state) this.last = event.data.state;
  };

  constructor(src: string, musicSrc?: string) {
    window.addEventListener('message', this.listen);
    this.send('load', src, musicSrc);
  }

  play(withSound: boolean) { this.seeking = undefined; this.send('play', withSound); }
  seek(t: number) { this.seeking = { t, loop: false }; this.send('seek', t); }
  loopVideo(t: number) { this.seeking = { t, loop: true }; this.send('loopVideo', t); }
  fadeOut(ms: number) { this.send('fadeOut', ms); }
  show(on: boolean) { this.send('show', on); }
  hint(text: string | null) { this.send('hint', text); }
  place(r: Rect) { this.send('place', { left: r.left, top: r.top, width: r.width, height: r.height }); }

  remove() {
    this.send('remove');
    window.removeEventListener('message', this.listen);
  }

  state(): VideoState {
    if (this.seeking !== undefined) {
      if (Math.abs(this.last.t - this.seeking.t) > 0.5 || this.last.ended) {
        return { ...this.last, t: this.seeking.t, ended: false, waiting: !this.seeking.loop };
      }
      this.seeking = undefined;
    }
    return this.last;
  }

  private send(method: string, ...args: unknown[]) {
    window.parent.postMessage({ kind: 'video', method, args, module: AUDIO_MODULE }, '*');
  }
}
