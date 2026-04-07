import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load apps/api/.env (overrides root .env for DATABASE_URL)
config({ path: resolve(__dirname, "../.env"), override: true });
// Then load root .env for any missing vars (Anthropic key, etc.)
config({ path: resolve(__dirname, "../../../.env") });

import { app } from "./app.js";

const PORT = process.env.PORT ?? 3001;

app.listen(PORT, () => {
  console.log(`AgentGard API running on port ${PORT}`);
});
