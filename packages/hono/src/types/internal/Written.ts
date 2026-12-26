/** The same after it went through JSON, which writes a date as a text. */
export type Written<Value> = Value extends Date
  ? string
  : { [Key in keyof Value]: Written<Value[Key]> };
