/** Brand: local calendar day YYYY-MM-DD. Never a UTC instant. */
export type IsoDate = string & { readonly __isoDate: unique symbol };
