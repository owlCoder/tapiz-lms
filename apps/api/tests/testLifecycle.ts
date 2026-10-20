import { after } from "node:test";
import { closeValkeyClient } from "../src/Infrastructure/cache/valkeyClient";

// Tests that exercise fallback/flush paths may create the lazy client. Close its
// socket so the runner exits after assertions without hiding unfinished work.
after(() => closeValkeyClient());
