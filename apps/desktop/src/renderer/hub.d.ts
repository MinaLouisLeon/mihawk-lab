import type { CompilerApi } from "../shared/compiler";
import type { HubApi, RadioBridge } from "../shared/hub";
import type { ProjectApi } from "../shared/project";
import type { VersionApi } from "../shared/version";

declare global {
  interface Window {
    hub: HubApi;
    radio: RadioBridge;
    compiler: CompilerApi;
    projects: ProjectApi;
    version: VersionApi;
  }
}
