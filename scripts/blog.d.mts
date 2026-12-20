// Types for the part of blog.mjs that vite.config.ts imports (tsc checks the
// config; the scripts themselves are plain Node modules).
import type { Plugin } from 'vite';

export declare function blogPlugin(): Plugin;
