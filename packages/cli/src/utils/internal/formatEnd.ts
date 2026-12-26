import { formatMoment } from "src/utils/internal/formatMoment";

export const formatEnd = (until: Date | null) => {
  if (until === null) {
    return "never ends";
  }

  return `until ${formatMoment(until).slice(0, 16)} UTC`;
};
