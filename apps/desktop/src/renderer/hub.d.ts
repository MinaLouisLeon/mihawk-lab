import type { HubApi, RadioBridge } from "../shared/hub";

declare global {
  interface Window {
    hub: HubApi;
    radio: RadioBridge;
  }
}
