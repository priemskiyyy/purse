/** The same as it goes over the wire, where a moment is its milliseconds. */
export type Written<Value> = Value extends Date
  ? number
  : { [Key in keyof Value]: Written<Value[Key]> };
