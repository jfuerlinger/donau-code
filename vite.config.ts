import { defineConfig } from "vite";
export default defineConfig({
  worker: { format: "es" },
  resolve: { alias: [{ find: /^three$/, replacement: "three/webgpu" }] },
  build: { target: "es2022" },
});
