export const countStatus = (answers: { status: string }[], wanted: string) =>
  answers.filter(({ status }) => status === wanted).length;
