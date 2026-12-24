import { HUB_ERRORS, type HubErrorCode } from "../../shared/hub";

export class HubError extends Error {
  constructor(readonly code: HubErrorCode) {
    super(code);
  }
}

export function errorCode(error: unknown): HubErrorCode {
  return error instanceof HubError ? error.code : "failed";
}

/** A word from the hub; one we don't know counts as failed. */
export function fromHub(word: unknown): HubError {
  return new HubError((HUB_ERRORS as readonly unknown[]).includes(word) ? (word as HubErrorCode) : "failed");
}
