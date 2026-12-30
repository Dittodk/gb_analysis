// npm start: runs the API, the queue worker and the website together. Ctrl+C stops all three.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), api = join(root, 'backend'), web = join(root, 'frontend')
const serverFile = join(api, 'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php')

function findPhp() {
  if (spawnSync('php', ['-v']).status === 0) return 'php'
  // A terminal opened before PHP was installed does not know about it yet
  const dir = join(process.env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages')
  const found = existsSync(dir) && readdirSync(dir).filter((n) => n.startsWith('PHP.PHP')).map((n) => join(dir, n, 'php.exe')).find(existsSync)
  return found || null
}
const php = findPhp()
if (!php || !existsSync(serverFile) || !existsSync(join(api, '.env')) || !existsSync(join(web, 'node_modules'))) {
  console.error(php ? 'Run "npm run setup" first.' : 'PHP was not found. Install PHP 8.3 or later, then run "npm run setup".')
  process.exit(1)
}

const children = []
let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  children.forEach((c) => c.kill())
  process.exitCode = code
}
function run(name, command, args, cwd, env = {}) {
  const child = spawn(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } })
  child.on('error', (e) => { console.error(`${name}: ${e.message}`); stop(1) })
  child.on('exit', (code) => { if (!stopping) { console.error(`${name} stopped (${code}).`); stop(1) } })
  children.push(child)
}
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop())

run('API', php, ['-S', '127.0.0.1:8000', serverFile], join(api, 'public'))
run('Queue', php, ['artisan', 'queue:work', '--tries=3'], api)
run('Website', process.execPath, [join(web, 'node_modules/vite/bin/vite.js'), '--port', '5173', '--strictPort'], web, { VITE_API_URL: 'http://127.0.0.1:8000' })
