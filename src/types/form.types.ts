/** One choice of a dropdown field. */
export interface SelectOption {
  value: string;
  label: string;
}

/** Choices given inline: plain values are shown with underscores turned into spaces. */
export type StaticOptions = readonly (string | SelectOption)[];

/**
 * Choices loaded from the API. `key` names the lookup in the query cache, so every form
 * that uses the same source shares one request.
 */
export interface OptionSource {
  key: string;
  load: () => Promise<SelectOption[]>;
}
