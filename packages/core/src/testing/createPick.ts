/** Numbers from 0 that look random and are the same for the same seed. */
export const createPick = (seed: number) => {
  const state = { value: (seed * 7_919) % 2_147_483_647 || 1 };

  return (most: number) => {
    state.value = (state.value * 48_271) % 2_147_483_647;

    return state.value % most;
  };
};
