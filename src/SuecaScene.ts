import Phaser from 'phaser';
import { isHeld, takePresses, TURBO } from './controls';
import { Dialogue, TEXT_STYLE } from './Dialogue';
import {
  chooseCard, deal, gamesFor, legalCards, match, MATCH_GAMES, next, RANKS, sameCard, strength, SUITS, team,
  trickPoints, trickWinner, type Card, type Play, type Rank, type Seat, type Suit,
} from './sueca';

const CARD_W = 22;
const CARD_H = 30;
const HAND_Y = 141; // the middle of the cards in your hand
const LIFT = 6; // the chosen card sticks up this much
const AI_MS = 700; // a computer player thinking
const TRICK_MS = 1100; // a finished trick stays on the table this long

/** Light text with a dark shadow, readable on the wooden table. */
const LIGHT_TEXT = { ...TEXT_STYLE, color: '#f8f8f8', shadow: { offsetX: 1, offsetY: 1, color: '#383850', fill: true } };

/**
 * Who sits where. The seats are numbered in playing order (see sueca.ts);
 * the old men keep the places they have in the garden.
 */
const SEATS: {
  name: string;
  sprite?: { key: string; facing: 'down' | 'left' | 'right'; x: number; y: number };
  trick: [number, number]; // where their card lands on the table
  hand: [number, number]; // where their cards come from, and won tricks go
  turnedUp: [number, number]; // where the trump card lies when they have dealt
}[] = [
  { name: 'YOU', trick: [120, 90], hand: [120, 180], turnedUp: [0, 0] },
  { name: 'MANEL', sprite: { key: 'old-grey', facing: 'left', x: 222, y: 78 }, trick: [152, 69], hand: [222, 66], turnedUp: [222, 99] },
  { name: 'TÓNI', sprite: { key: 'old-beard', facing: 'down', x: 120, y: 34 }, trick: [120, 48], hand: [120, 22], turnedUp: [92, 20] },
  { name: 'QUIM', sprite: { key: 'old-bald', facing: 'right', x: 18, y: 78 }, trick: [88, 69], hand: [18, 66], turnedUp: [18, 99] },
];

const RANK_NAMES: Partial<Record<Rank, string>> = { A: 'ace', K: 'king', J: 'jack', Q: 'queen' };
const WE_WIN = ['', 'TÓNI: The hand is ours! One game to us.', 'TÓNI: Over ninety! That counts as two games.', '', 'TÓNI: All 120! A bandeira, four games to us!'];
const THEY_WIN = ['', 'MANEL: Ha! Our hand. One game to us.', 'MANEL: Over ninety, rapaz. Two games to us.', '', 'QUIM: All 120! A bandeira, four games to us!'];

/**
 * The card table under the plane trees, where you sit in for ZÉ. The world
 * scene sleeps while you play and wakes up when you leave.
 */
export class SuecaScene extends Phaser.Scene {
  private dialogue!: Dialogue;
  private hands: Card[][] = [];
  private trumpCard!: Card;
  private trick: Play[] = [];
  private played: Card[] = [];
  private voids: Set<Suit>[] = [];
  private taken = [0, 0]; // points per team this hand: us, them
  private turn: Seat = 0;
  private yourTurn = false;
  private cursor = 0;

  private handCards: Phaser.GameObjects.Image[] = [];
  private trickCards: Phaser.GameObjects.Image[] = [];
  private turnedUp?: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Container;
  private trumpSign!: Sign;
  private scoreSign!: Sign;

  constructor() {
    super('sueca');
  }

  create() {
    makeCardTextures(this);
    this.handCards = [];
    this.trickCards = [];
    this.turnedUp = undefined;

    this.add.tileSprite(0, 0, 240, 160, 'lisbon', 'calcada').setOrigin(0);
    const table = this.add.graphics().setDepth(1);
    table.fillStyle(0x404868).fillRect(40, 26, 160, 90);
    table.fillStyle(0xc88c60).fillRect(41, 27, 158, 84);
    table.fillStyle(0xb87c52);
    for (const y of [47, 68, 89]) table.fillRect(41, y, 158, 1); // planks
    table.fillStyle(0xa86c48).fillRect(41, 111, 158, 3);
    table.fillStyle(0x784830).fillRect(41, 114, 158, 1);

    for (const { sprite } of SEATS) {
      if (!sprite) continue;
      // TÓNI sits behind the table (depth 0), the other two beside it.
      this.add.sprite(sprite.x, sprite.y, sprite.key, sprite.facing === 'down' ? 'down-0' : 'side-0')
        .setOrigin(0.5, 1)
        .setFlipX(sprite.facing === 'right')
        .setDepth(sprite.facing === 'down' ? 0 : 2);
    }

    const pointer = this.add.triangle(0, 0, 0, 0, 8, 0, 4, 4, 0xd05050).setOrigin(0);
    this.tweens.add({ targets: pointer, y: 2, duration: 300, yoyo: true, repeat: -1 });
    this.arrow = this.add.container(0, 0, [pointer]).setDepth(50).setVisible(false);

    this.trumpSign = new Sign(this);
    this.scoreSign = new Sign(this);
    this.dialogue = new Dialogue(this);
    this.cameras.main.fadeIn(200, 0, 0, 0);
    this.startHand();
  }

  update() {
    const speed = isHeld('fast') ? TURBO : 1;
    this.time.timeScale = speed;
    this.tweens.timeScale = speed;

    const pressed = takePresses();
    if (this.dialogue.isOpen) {
      this.dialogue.input(pressed);
      return;
    }
    if (!this.yourTurn) return;
    if (pressed.has('left')) this.moveCursor(-1);
    if (pressed.has('right')) this.moveCursor(1);
    if (pressed.has('a')) {
      this.playChosen();
    } else if (pressed.has('b')) {
      this.dialogue.ask(['Get up and give ZÉ his seat back?'], ['Keep playing', 'Get up'], (choice) => {
        if (choice === 1) this.leave();
      });
    }
  }

  private startHand() {
    const dealer = match.dealer;
    match.dealer = next(dealer); // everyone deals in turn
    const { hands, trumpCard } = deal(dealer);
    this.hands = hands;
    this.trumpCard = trumpCard;
    this.trick = [];
    this.played = [];
    this.voids = SEATS.map(() => new Set());
    this.taken = [0, 0];
    this.turn = next(dealer); // the player on the dealer's right leads

    // Your hand: grouped by suit, trumps at the right end, strongest first.
    const trump = trumpCard.suit;
    const suitOrder = [...SUITS.filter((suit) => suit !== trump), trump];
    this.hands[0].sort((a, b) => suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit) || strength(b) - strength(a));
    this.cursor = 0;
    this.layoutHand(true);

    this.turnedUp?.destroy();
    this.turnedUp = undefined;
    if (dealer !== 0) {
      // The dealer's turned-up card stays on show until he plays it.
      const [x, y] = SEATS[dealer].turnedUp;
      this.turnedUp = this.add.image(x, y, cardKey(trumpCard)).setDepth(5);
    }
    this.trumpSign.show(4, 'TRUMPS', `pip-${trump}`);
    this.showScore();

    const card = `the ${RANK_NAMES[trumpCard.rank] ?? trumpCard.rank} of ${trumpCard.suit}`;
    const who = dealer === 0 ? 'You deal and turn up' : `${SEATS[dealer].name} deals and turns up`;
    this.dialogue.open([`${who} ${card}. ${capitalise(trump)} are trumps!`], () => this.nextTurn());
  }

  private nextTurn() {
    const seat = this.turn;
    if (seat === 0) {
      this.arrow.setVisible(false);
      this.yourTurn = true;
      if (!this.legal().includes(this.hands[0][this.cursor])) this.cursor = this.hands[0].indexOf(this.legal()[0]);
      this.refreshHand();
      return;
    }
    const { x, y } = SEATS[seat].sprite!;
    this.arrow.setPosition(x - 4, y - 31).setVisible(true);
    this.time.delayedCall(AI_MS, () => {
      const table = { trump: this.trumpCard.suit, trick: this.trick, played: this.played, voids: this.voids };
      this.play(seat, chooseCard(seat, this.hands[seat], table));
    });
  }

  private play(seat: Seat, card: Card) {
    const hand = this.hands[seat];
    const index = hand.findIndex((c) => sameCard(c, card));
    let [fromX, fromY] = SEATS[seat].hand;
    if (seat === 0) [fromX, fromY] = [this.handCards[index].x, this.handCards[index].y];
    if (sameCard(card, this.trumpCard) && this.turnedUp) {
      [fromX, fromY] = SEATS[seat].turnedUp;
      this.turnedUp.destroy();
      this.turnedUp = undefined;
    }
    hand.splice(index, 1);

    const led = this.trick[0]?.card.suit;
    if (led && card.suit !== led) this.voids[seat].add(led); // everyone at the table notices
    this.trick.push({ seat, card });
    this.played.push(card);

    const [x, y] = SEATS[seat].trick;
    const image = this.add.image(fromX, fromY, cardKey(card)).setDepth(20 + this.trick.length);
    this.tweens.add({ targets: image, x, y, duration: 180, ease: 'Quad.easeOut' });
    this.trickCards.push(image);
    this.arrow.setVisible(false);
    if (seat === 0) {
      this.yourTurn = false;
      this.cursor = Math.min(this.cursor, hand.length - 1);
      this.layoutHand();
    }

    this.turn = next(seat);
    if (this.trick.length === 4) this.time.delayedCall(TRICK_MS, () => this.takeTrick());
    else this.time.delayedCall(250, () => this.nextTurn());
  }

  private takeTrick() {
    const winner = trickWinner(this.trick, this.trumpCard.suit);
    const pot = trickPoints(this.trick);
    this.taken[team(winner.seat)] += pot;

    const cards = this.trickCards;
    const [x, y] = SEATS[winner.seat].hand;
    this.tweens.add({
      targets: cards, x, y, alpha: 0, duration: 300, ease: 'Quad.easeIn',
      onComplete: () => cards.forEach((card) => card.destroy()),
    });
    const [px, py] = SEATS[winner.seat].trick;
    this.float(pot ? `+${pot}` : '+0', px, py);
    this.trickCards = [];
    this.trick = [];
    this.turn = winner.seat;
    this.showScore();

    if (this.hands[0].length) this.time.delayedCall(450, () => this.nextTurn());
    else this.time.delayedCall(700, () => this.endHand());
  }

  private endHand() {
    const [us, them] = this.taken;
    const lines = [`That's the last trick. We took ${us} points, they took ${them}.`];
    if (us === them) {
      lines.push('Sixty each! Nobody scores. TÓNI demands a recount.');
    } else if (us > them) {
      match.us += gamesFor(us);
      lines.push(WE_WIN[gamesFor(us)]);
    } else {
      match.them += gamesFor(them);
      lines.push(THEY_WIN[gamesFor(them)]);
    }
    if (match.us >= MATCH_GAMES || match.them >= MATCH_GAMES) {
      lines.push(match.us > match.them
        ? `That's the match, ${match.us} games to ${match.them}! TÓNI: Bicas are on MANEL today!`
        : `They take the match, ${match.them} games to ${match.us}. TÓNI: ZÉ is never letting us hear the end of this.`);
      match.us = match.them = 0;
    } else {
      lines.push(`Games: us ${match.us}, them ${match.them}. First to ${MATCH_GAMES} takes the match.`);
    }
    this.dialogue.ask([...lines, 'Deal another hand?'], ['Deal!', 'Get up'], (choice) => {
      if (choice === 0) this.startHand();
      else this.leave();
    });
  }

  private leave() {
    this.yourTurn = false;
    this.dialogue.open(['ZÉ: Obrigado, rapaz! My back feels like new.'], () => {
      const camera = this.cameras.main;
      camera.fadeOut(200, 0, 0, 0);
      camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.wake('world');
        this.scene.stop();
      });
    });
  }

  private legal() {
    return legalCards(this.hands[0], this.trick);
  }

  private moveCursor(step: number) {
    // Skip over cards you aren't allowed to play.
    const hand = this.hands[0];
    const legal = this.legal();
    for (let i = this.cursor + step; i >= 0 && i < hand.length; i += step) {
      if (legal.includes(hand[i])) {
        this.cursor = i;
        break;
      }
    }
    this.refreshHand();
  }

  private playChosen() {
    const card = this.hands[0][this.cursor];
    if (!this.legal().includes(card)) {
      // Not following suit is a renúncia, and at a real table it loses you the game.
      this.float(`Renúncia! Follow ${this.trick[0].card.suit}.`, 120, 69);
      this.tweens.add({ targets: this.handCards[this.cursor], x: '+=2', duration: 40, yoyo: true, repeat: 2 });
      return;
    }
    this.play(0, card);
  }

  /** Lay out your hand along the bottom edge. Dealing slides the cards in from the middle of the table. */
  private layoutHand(dealing = false) {
    this.handCards.forEach((image) => image.destroy());
    const hand = this.hands[0];
    const gap = Math.min(CARD_W - 1, Math.floor((232 - CARD_W) / Math.max(1, hand.length - 1)));
    const left = Math.round(120 - (gap * (hand.length - 1)) / 2);
    this.handCards = hand.map((card, i) => {
      const image = this.add.image(left + i * gap, HAND_Y, cardKey(card)).setDepth(10 + i);
      // Mouse and touch: point at a card to choose it, click to play it.
      image.setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          if (!this.yourTurn || this.dialogue.isOpen) return;
          this.cursor = i;
          this.refreshHand();
        })
        .on('pointerdown', () => {
          if (!this.yourTurn || this.dialogue.isOpen) return;
          this.cursor = i;
          this.playChosen();
        });
      if (dealing) {
        this.tweens.add({ targets: image, x: { from: 120, to: image.x }, y: { from: 69, to: HAND_Y }, alpha: { from: 0, to: 1 }, duration: 200, delay: i * 50 });
      }
      return image;
    });
    this.refreshHand();
  }

  /** Lift the chosen card and grey out the ones you can't play. */
  private refreshHand() {
    const legal = this.legal();
    this.handCards.forEach((image, i) => {
      const card = this.hands[0][i];
      image.setY(HAND_Y - (this.yourTurn && i === this.cursor ? LIFT : 0));
      if (this.yourTurn && !legal.includes(card)) image.setTint(0xa0a0b0);
      else image.clearTint();
    });
  }

  private showScore() {
    const [us, them] = this.taken;
    this.scoreSign.show(236, `US ${us}  THEM ${them}`, undefined, true);
  }

  /** Words that drift up off the table and fade: points won, or a telling-off. */
  private float(words: string, x: number, y: number) {
    const text = this.add.text(x, y, words, LIGHT_TEXT).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: text, y: y - 14, alpha: { from: 1, to: 0 }, duration: 1200, ease: 'Quad.easeIn', onComplete: () => text.destroy() });
  }
}

/** A little sign in the top corner, in the style of the map-name sign: text, and maybe a suit after it. */
class Sign {
  private readonly frame: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly icon: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.frame = scene.add.graphics().setDepth(900);
    this.label = scene.add.text(0, 0, '', TEXT_STYLE).setDepth(901);
    this.icon = scene.add.image(0, 0, 'pip-hearts').setOrigin(0).setDepth(901);
  }

  /** Draw it at `x` from the left edge, or with its right edge at `x` if `fromRight`. */
  show(x: number, text: string, icon?: string, fromRight = false) {
    this.label.setText(text);
    const width = 16 + this.label.width + (icon ? 11 : 0);
    const left = fromRight ? x - width : x;
    this.frame.clear();
    this.frame.fillStyle(0x383850).fillRect(left, 4, width, 20);
    this.frame.fillStyle(0xf8f0d8).fillRect(left + 2, 6, width - 4, 16);
    this.label.setPosition(left + 8, 7);
    this.icon.setVisible(!!icon);
    if (icon) this.icon.setTexture(icon).setPosition(left + width - 15, 10);
  }
}

// Card art, drawn pixel by pixel when the table is first set.

const RED = '#d04040';
const BLACK = '#383850';
const cardKey = (card: Card) => `card-${card.suit}-${card.rank}`;
const capitalise = (word: string) => word[0].toUpperCase() + word.slice(1);

const GLYPHS: Record<Rank, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '##.', '#.#', '.#.'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'],
  K: ['#.#', '##.', '#..', '##.', '#.#'],
};
const PIPS: Record<Suit, string[]> = {
  hearts: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  diamonds: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
  spades: ['...#...', '..###..', '.#####.', '#######', '##.#.##', '...#...', '..###..'],
  clubs: ['..###..', '..###..', '##.#.##', '#######', '##.#.##', '...#...', '..###..'],
};

function stamp(ctx: CanvasRenderingContext2D, bitmap: string[], x: number, y: number, color: string, upsideDown = false) {
  ctx.fillStyle = color;
  bitmap.forEach((row, dy) => [...row].forEach((pixel, dx) => {
    if (pixel !== '#') return;
    if (upsideDown) ctx.fillRect(x + row.length - 1 - dx, y + bitmap.length - 1 - dy, 1, 1);
    else ctx.fillRect(x + dx, y + dy, 1, 1);
  }));
}

function makeCardTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('pip-hearts')) return;
  for (const suit of SUITS) {
    const color = suit === 'hearts' || suit === 'diamonds' ? RED : BLACK;
    const pip = scene.textures.createCanvas(`pip-${suit}`, 7, 7)!;
    stamp(pip.context, PIPS[suit], 0, 0, color);
    pip.refresh();

    for (const rank of RANKS) {
      const card = scene.textures.createCanvas(cardKey({ suit, rank }), CARD_W, CARD_H)!;
      const ctx = card.context;
      ctx.fillStyle = BLACK; // outline, with the corners cut off
      ctx.fillRect(1, 0, CARD_W - 2, CARD_H);
      ctx.fillRect(0, 1, CARD_W, CARD_H - 2);
      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(1, 1, CARD_W - 2, CARD_H - 2);
      if (rank === 'J' || rank === 'Q' || rank === 'K') {
        ctx.fillStyle = '#f0c860'; // a gold panel marks the court cards
        ctx.fillRect(7, 10, 9, 11);
      }
      stamp(ctx, GLYPHS[rank], 3, 3, color);
      stamp(ctx, PIPS[suit], 8, 12, color);
      stamp(ctx, GLYPHS[rank], CARD_W - 6, CARD_H - 8, color, true);
      card.refresh();
    }
  }
}
