/**
 * How far the story has got: flags set as things happen ('garden-open' once the grandma has
 * opened the convent's garden). Map entries can depend on them (`flag`, `unless` in maps.ts).
 * Kept for the session, like the bag.
 */
export type Flag = 'garden-open';

export const flags = new Set<Flag>();

/** Whether a map entry is there now: it needs its `flag` set, and its `unless` not. */
export function present(entry: { flag?: Flag; unless?: Flag }) {
  return (!entry.flag || flags.has(entry.flag)) && (!entry.unless || !flags.has(entry.unless));
}
