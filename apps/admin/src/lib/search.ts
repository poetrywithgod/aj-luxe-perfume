/** `contains` compiles to ILIKE, so %, _ and \ in user input would act as wildcards. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}
