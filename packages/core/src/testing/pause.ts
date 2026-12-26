/** Long enough for everything else that is under way to go on. */
export const pause = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 3);
  });
