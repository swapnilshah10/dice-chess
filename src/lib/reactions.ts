/** Preset reactions. Only the index travels over the wire, so there is nothing to moderate. */
export const REACTIONS = ['👍', '👏', '😂', '😮', '😭', '😡', '🔥', '🤝'] as const;

/** Preset quick phrases. Same channel and same rule: the wire carries an index into QUICK, never free text. */
export const PHRASES = ['Good luck!', 'Good game!', 'Nice move!', 'Oops!', 'Hurry up!', 'Thanks!', 'Well played', 'Rematch?'] as const;

/** Everything a player can send, emojis first. Indexes 0..7 are emojis, 8.. are phrases. */
export const QUICK: readonly string[] = [...REACTIONS, ...PHRASES];
export const isPhrase = (n: number) => n >= REACTIONS.length;
