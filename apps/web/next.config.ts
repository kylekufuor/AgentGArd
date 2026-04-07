import type { NextConfig } from "next";
import { resolve } from "node:path";
import { config } from "dotenv";

// Load root .env for local dev
config({ path: resolve(import.meta.dirname, "../../.env") });

const nextConfig: NextConfig = {};

export default nextConfig;
