/** Names come from whoever uses the app, and a terminal would take some of their characters for an order, or turn the line around. */
export const clean = (line: string) => line.replaceAll(/[\p{Cc}\p{Cf}]/gu, " ");
