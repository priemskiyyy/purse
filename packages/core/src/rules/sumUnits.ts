export const sumUnits = (all: { units: number }[]) =>
  all.reduce((total, { units }) => total + units, 0);
