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
  play(): void;
  seek(t: number): void;
  show(on: boolean): void;
  place(r: Rect): void;
  remove(): void;
  state(): VideoState;
}

export function introVideo(src: string): Video {
  return EMBEDDED ? new OnPage(new URL(src, location.href).href) : new IntroVideo(src);
}

/** The video on the Game Boy page: commands go there, its state comes back every frame. */
class OnPage implements Video {
  private last: VideoState = { t: 0, waiting: true, ended: false, buffered: 0, refused: false };
  private seeking?: number; // a seek the page hasn't caught up with yet
  private readonly listen = (event: MessageEvent) => {
    if (event.source === window.parent && event.data?.kind === 'video-state' && event.data.state) this.last = event.data.state;
  };

  constructor(src: string) {
    window.addEventListener('message', this.listen);
    this.send('load', src);
  }

  play() { this.send('play'); }
  seek(t: number) { this.seeking = t; this.send('seek', t); }
  show(on: boolean) { this.send('show', on); }
  place(r: Rect) { this.send('place', { left: r.left, top: r.top, width: r.width, height: r.height }); }

  remove() {
    this.send('remove');
    window.removeEventListener('message', this.listen);
  }

  state(): VideoState {
    if (this.seeking !== undefined) {
      if (Math.abs(this.last.t - this.seeking) > 0.5) return { ...this.last, t: this.seeking, waiting: true };
      this.seeking = undefined;
    }
    return this.last;
  }

  private send(method: string, ...args: unknown[]) {
    window.parent.postMessage({ kind: 'video', method, args, module: AUDIO_MODULE }, '*');
  }
}
