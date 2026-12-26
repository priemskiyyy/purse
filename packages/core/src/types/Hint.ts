declare const hint: unique symbol;

/**
 * A type no value has. The compiler prints its sentence at the mistake, and the sentence says what to write instead.
 *
 * @example
 * ```ts
 * type Within = Hint<'There is no option "witin"'>;
 * ```
 */
export type Hint<Sentence extends string> = { [hint]: Sentence };
