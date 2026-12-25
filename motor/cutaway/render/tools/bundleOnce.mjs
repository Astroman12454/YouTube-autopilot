// Empaqueta `src` en la carpeta indicada y termina: en un proceso aparte, el empaquetador devuelve su memoria (~1,2 GB) antes de dibujar (25-12-2026)
import { bundle } from "@remotion/bundler";
import path from "node:path";
await bundle({ outDir: process.argv[2], entryPoint: path.resolve("src/index.ts") });
process.exit(0);
