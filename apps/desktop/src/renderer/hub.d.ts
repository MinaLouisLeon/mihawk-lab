import type { CompilerApi } from "../shared/compiler";
import type { HubApi, RadioBridge } from "../shared/hub";
import type { ProjectApi } from "../shared/project";

declare global {
  interface Window {
    hub: HubApi;
    radio: RadioBridge;
    compiler: CompilerApi;
    projects: ProjectApi;
  }
}
