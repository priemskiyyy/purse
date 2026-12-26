const HEX = 16;

const escape = (character: string) =>
  character
    .split("")
    .map((unit) => `\\u${unit.charCodeAt(0).toString(HEX).padStart(4, "0")}`)
    .join("");

/** JSON that a terminal may show. `JSON.stringify` leaves some characters in it that give orders, and a program reads the same either way. */
export const toJson = (value: unknown) =>
  JSON.stringify(value, null, 2).replaceAll(/[\p{Cc}\p{Cf}]/gu, (character) => {
    // A line that ends is one that `JSON.stringify` made. In a text it is written as two characters already.
    if (character === "\n") {
      return character;
    }

    return escape(character);
  });
