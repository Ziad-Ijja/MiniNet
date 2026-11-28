import "server-only";

import { parseServerEnvironment } from "./env";

export function getServerEnvironment() {
  return parseServerEnvironment(process.env);
}
