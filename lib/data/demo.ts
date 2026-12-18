import demo from "./demo-data.json";
import type { Workspace } from "@/lib/model/types";

/** A fresh deep copy of the fictional Meridian demo workspace. */
export const demoWorkspace = (): Workspace => JSON.parse(JSON.stringify(demo)) as Workspace;
