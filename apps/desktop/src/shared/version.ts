/** `window.version`: is there a newer app? (D-025, D-029 point 19) */
export interface VersionApi {
  /** The newer version, or null. Without internet also null. */
  newer(): Promise<string | null>;
  /** Opens its page on GitHub Releases in the browser. */
  download(): Promise<void>;
}
