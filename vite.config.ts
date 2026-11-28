import { defineConfig } from "vite-plus";
import vize from "@vizejs/vite-plugin";
export default defineConfig({
  plugins: [vize()],
  server: { proxy: { "/api": "http://localhost:3000" } },
  fmt: { ignorePatterns: ["public/keep-silk-open/**", "__gi_agent_work/**"] },
  lint: { ignorePatterns: ["public/keep-silk-open/**", "__gi_agent_work/**"] },
});
