/**
 * Sueca, the card game the old men play in the garden: the rules, the score,
 * and how the computer players pick their cards. No Phaser in here; the table
 * you see is SuecaScene.ts.
 *
 * Four players in two teams, partners sitting opposite. 40 cards (no 8s, 9s or
 * 10s), ten each. The dealer's last card is shown to everyone and sets trumps.
 * You must follow the suit that was led if you can; the highest trump wins the
 * trick, otherwise the highest card of the suit led. Cards are worth
 * A 11, 7 10, K 4, J 3, Q 2 (120 in all): a team needs 61 to win the hand.
 */

export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';
export const SUITS: Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

/** Strongest first: the 7 beats the king. */
export const RANKS = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2'] as const;
export type Rank = (typeof RANKS)[number];
const POINTS: Record<Rank, number> = { A: 11, 7: 10, K: 4, J: 3, Q: 2, 6: 0, 5: 0, 4: 0, 3: 0, 2: 0 };

export interface Card { suit: Suit; rank: Rank }

/**
 * Seats in the order they play (anticlockwise, seen from above):
 * 0 you (south), 1 east, 2 north, 3 west. You and north are a team.
 */
export type Seat = 0 | 1 | 2 | 3;
export interface Play { seat: Seat; card: Card }

export const points = (card: Card) => POINTS[card.rank];
export const strength = (card: Card) => RANKS.length - RANKS.indexOf(card.rank);
export const team = (seat: Seat) => seat % 2;
export const next = (seat: Seat) => ((seat + 1) % 4) as Seat;
export const sameCard = (a: Card, b: Card) => a.suit === b.suit && a.rank === b.rank;
export const trickPoints = (trick: Play[]) => trick.reduce((sum, play) => sum + points(play.card), 0);

export const RULES = [
  'Sueca is four players in two teams. Your partner sits across the table.',
  'There are 40 cards: no 8s, 9s or 10s. The last card the dealer deals himself is shown to all, and its suit is trumps.',
  'Cards rank A, 7, K, J, Q, then 6 down to 2. Yes, the 7 beats the king!',
  'Aces are worth 11, sevens 10, kings 4, jacks 3 and queens 2. That makes 120 in all.',
  'Follow the suit that was led if you can. If you can\'t, play anything you like, even a trump.',
  'The highest trump takes the trick; otherwise the highest card of the suit led. The winner leads next.',
  'Your team needs 61 points to win the hand. 91 counts double, and taking all 120 counts four.',
];

/** Games (hands won) across visits to the table. The first team to four wins the match. */
export const match = { us: 0, them: 0, dealer: 3 as Seat };
export const MATCH_GAMES = 4;

/** Shuffle and deal ten each. The dealer's last card is turned up for trumps. */
export function deal(dealer: Seat) {
  const deck = SUITS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank })));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const hands = [0, 1, 2, 3].map((seat) => deck.slice(seat * 10, seat * 10 + 10));
  return { hands, trumpCard: hands[dealer][9] };
}

/** Does `card` beat `best`, the card winning the trick so far? */
export function beats(card: Card, best: Card, trump: Suit) {
  if (card.suit === best.suit) return strength(card) > strength(best);
  return card.suit === trump;
}

export function trickWinner(trick: Play[], trump: Suit): Play {
  return trick.reduce((best, play) => (beats(play.card, best.card, trump) ? play : best));
}

export function legalCards(hand: Card[], trick: Play[]) {
  if (!trick.length) return hand;
  const following = hand.filter((card) => card.suit === trick[0].card.suit);
  return following.length ? following : hand;
}

/** How many games a hand is worth to whoever took `taken` points. */
export function gamesFor(taken: number) {
  if (taken === 120) return 4;
  if (taken >= 91) return 2;
  return taken >= 61 ? 1 : 0;
}

/** Everything a player at the table can see. */
export interface Table {
  trump: Suit;
  trick: Play[];
  played: Card[]; // every card played this hand, the current trick included
  voids: Set<Suit>[]; // per seat: suits they have shown they're out of
}

/**
 * The computer players. They remember every card played and who has run out
 * of which suit, and play like a decent café regular: cash their sure
 * winners, pile points onto a partner's winning trick, trump only when it's
 * worth it, and otherwise throw away their cheapest card.
 */
export function chooseCard(seat: Seat, hand: Card[], table: Table): Card {
  const { trump, trick, played, voids } = table;
  const isTrump = (card: Card) => card.suit === trump;

  // Cards of a suit that someone else might still hold.
  const outstanding = (suit: Suit) => RANKS
    .map((rank) => ({ suit, rank }))
    .filter((card) => !played.some((p) => sameCard(p, card)) && !hand.some((h) => sameCard(h, card)));
  const isBoss = (card: Card) => outstanding(card.suit).every((other) => strength(other) < strength(card));
  const mayBeVoid = (s: Seat, suit: Suit) => voids[s].has(suit) || outstanding(suit).length < 2;

  const led = trick[0]?.card.suit;
  const opponentsAfter: Seat[] = [];
  for (let s = next(seat), i = trick.length + 1; i < 4; s = next(s), i++) {
    if (team(s) !== team(seat)) opponentsAfter.push(s);
  }

  /** Would `card` still be winning once the opponents after us have played? */
  const survives = (card: Card) => {
    const suitLed = led ?? card.suit;
    return opponentsAfter.every((s) => {
      const canTrump = !voids[s].has(trump) && (suitLed === trump || mayBeVoid(s, suitLed));
      if (isTrump(card)) {
        return !canTrump || !outstanding(trump).some((other) => strength(other) > strength(card));
      }
      const canFollowHigher = !voids[s].has(suitLed) && outstanding(suitLed).some((other) => strength(other) > strength(card));
      return !canFollowHigher && !(canTrump && outstanding(trump).length > 0);
    });
  };

  // What losing a card costs: its points, its power, and whether it could win a trick of its own.
  const cost = (card: Card) =>
    points(card) * 3 + strength(card) + (isTrump(card) ? 20 : 0) + (isBoss(card) && points(card) ? 10 : 0);
  const cheapest = (cards: Card[]) => cards.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  const richest = (cards: Card[]) =>
    cards.reduce((a, b) => (points(b) > points(a) || (points(b) === points(a) && strength(b) < strength(a)) ? b : a));

  // Leading.
  if (!trick.length) {
    const plain = hand.filter((card) => !isTrump(card));
    const trumps = hand.filter(isTrump).sort((a, b) => strength(b) - strength(a));

    const sureWinners = plain.filter((card) => isBoss(card) && survives(card));
    if (sureWinners.length) return richest(sureWinners);
    if (trumps.length >= 4 && isBoss(trumps[0])) return trumps[0]; // pull the opponents' trumps

    const partner = ((seat + 2) % 4) as Seat;
    const opponentVoid = (suit: Suit) => [next(seat), next(partner)].some((s) => voids[s].has(suit));
    const length = (suit: Suit) => hand.filter((card) => card.suit === suit).length;
    const leadCost = (card: Card) =>
      points(card) * 4 + strength(card) - length(card.suit) * 2
      + (opponentVoid(card.suit) ? 12 : 0)
      - (voids[partner].has(card.suit) && !voids[partner].has(trump) ? 8 : 0);
    const pool = plain.length ? plain : hand;
    return pool.reduce((a, b) => (leadCost(b) < leadCost(a) ? b : a));
  }

  // Following.
  const legal = legalCards(hand, trick);
  const winning = trickWinner(trick, trump);
  const pot = trickPoints(trick);

  if (team(winning.seat) === team(seat)) {
    if (survives(winning.card)) {
      // Partner has it: load it with points, though not with trumps.
      const plain = legal.filter((card) => !isTrump(card));
      return plain.length ? richest(plain) : cheapest(legal);
    }
    const takeOver = legal.filter((card) => !isTrump(card) && beats(card, winning.card, trump) && survives(card));
    return takeOver.length ? richest(takeOver) : cheapest(legal);
  }

  const winners = legal.filter((card) => beats(card, winning.card, trump));
  const safe = winners.filter(survives);
  const safePlain = safe.filter((card) => !isTrump(card));
  if (safePlain.length) return richest(safePlain);
  const safeTrumps = safe.filter(isTrump);
  if (safeTrumps.length && pot >= 3) return cheapest(safeTrumps);
  // A big trick is worth gambling a trump on, even if someone might overtrump.
  const trumpWinners = winners.filter(isTrump);
  if (trumpWinners.length && pot >= 10) return cheapest(trumpWinners);
  return cheapest(legal);
}
