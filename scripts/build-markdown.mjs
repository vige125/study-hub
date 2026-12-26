import {build} from 'esbuild';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await build({
  absWorkingDir:root, entryPoints:['scripts/markdown-renderer.js'],
  bundle:true, outfile:'vendor/markdown.js', format:'iife', minify:true,
  loader:{'.woff2':'file','.woff':'file','.ttf':'file'},
  assetNames:'fonts/[name]-[hash]', legalComments:'eof'
});
