import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'

const url = process.env.SUPABASE_URL || ''
const key = process.env.SUPABASE_PUBLISHABLE_KEY || ''
if (
  (url || key) &&
  (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(key))
) {
  throw Error('Provide both SUPABASE_URL and an sb_publishable_ key')
}
await writeFile(
  'public/config.js',
  'export default ' + JSON.stringify(url ? { url, key } : null) + '\n',
)
await build({
  stdin: {
    contents: "export { createClient } from '@supabase/supabase-js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  outfile: 'public/supabase.js',
})
