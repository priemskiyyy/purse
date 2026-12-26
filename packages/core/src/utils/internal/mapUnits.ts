// `Object.entries` forgets which names there are.
export function mapUnits<All extends object, Value>(
  units: All,
  run: (name: string, unit: All[keyof All]) => Value,
): { [Name in keyof All]: Value };

export function mapUnits(
  units: object,
  run: (name: string, unit: unknown) => unknown,
): unknown {
  const entries: [string, unknown][] = Object.entries(units);

  return Object.fromEntries(
    entries.map(([name, unit]) => [name, run(name, unit)]),
  );
}
