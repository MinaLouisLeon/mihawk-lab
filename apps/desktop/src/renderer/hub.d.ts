import type { HubApi } from "../shared/hub";

declare global {
  interface Window {
    hub: HubApi;
  }
}
