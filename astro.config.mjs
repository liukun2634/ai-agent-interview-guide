import { defineConfig, passthroughImageService } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeBasePath from './src/lib/rehype-base-path.mjs';

const BASE = '/ai-agent-interview-guide';

export default defineConfig({
  site: 'https://liukun2634.github.io',
  base: BASE,
  trailingSlash: 'always',
  output: 'static',
  image: {
    service: passthroughImageService(),
  },
  integrations: [
    mdx({
      extendMarkdownConfig: true,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [
        [rehypeKatex, { throwOnError: true, strict: 'error' }],
        [rehypeBasePath, { base: BASE }],
      ],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: false,
    },
  },
});
