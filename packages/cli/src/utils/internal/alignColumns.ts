/** Lines with two spaces between their columns. The last column stays as it is. */
export const alignColumns = (rows: string[][]) =>
  rows.map((row) =>
    row
      .map((cell, column) => {
        if (column === row.length - 1) {
          return cell;
        }

        const widths = rows.map((other) => other[column]?.length ?? 0);

        return cell.padEnd(Math.max(...widths));
      })
      .join("  "),
  );
