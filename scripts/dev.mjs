#!/usr/bin/env node
/**
 * scripts/dev.mjs — start the whole monorepo with one command.
 *
 * Loads the workspace-root .env (if present; existing env wins) and spawns
 * all seven projects with prefixed, colourised output:
 *
 *   api :4000 · customer :3001 · vendor :3002 · courier :3003
 *   affiliate :3004 · admin :3005 · super_admin :3006
 *
 * Ctrl+C (or any project crashing) shuts everything down.
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// --- load the root .env (values already in the environment always win) ----
const envFile = path.join(ROOT, '.env')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
}

const PROJECTS = [
  { name: 'api       :4000', color: '\x1b[36m', workspace: '@store/server' },
  { name: 'customer  :3001', color: '\x1b[32m', workspace: '@store/customer' },
  { name: 'vendor    :3002', color: '\x1b[33m', workspace: '@store/vendor' },
  { name: 'courier   :3003', color: '\x1b[35m', workspace: '@store/courier' },
  { name: 'affiliate :3004', color: '\x1b[34m', workspace: '@store/affiliate' },
  { name: 'admin     :3005', color: '\x1b[31m', workspace: '@store/admin' },
  { name: 'super_adm :3006', color: '\x1b[91m', workspace: '@store/super_admin' }
]
const RESET = '\x1b[0m'
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const isWin = process.platform === 'win32'
const children = []
let shuttingDown = false

function stop(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const c of children) {
    if (c.exitCode !== null) continue
    try {
      // On Windows npm.cmd is a shell wrapper — kill the whole tree.
      if (isWin) spawn('taskkill', ['/pid', String(c.pid), '/t', '/f'])
      else c.kill('SIGTERM')
    } catch { /* already gone */ }
  }
  setTimeout(() => process.exit(code), 800)
}

for (const p of PROJECTS) {
  const child = spawn(npm, ['run', 'dev', '--workspace', p.workspace], {
    cwd: ROOT,
    env: { ...process.env, FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin // npm.cmd needs a shell on Windows
  })
  children.push(child)

  const prefix = `${p.color}[${p.name}]${RESET} `
  const pipe = (stream, out) => {
    let buf = ''
    stream.on('data', chunk => {
      buf += chunk.toString()
      const lines = buf.split(/\r?\n/)
      buf = lines.pop() ?? ''
      for (const line of lines) out.write(prefix + line + '\n')
    })
  }
  pipe(child.stdout, process.stdout)
  pipe(child.stderr, process.stderr)

  child.on('exit', code => {
    if (!shuttingDown) {
      process.stderr.write(`${prefix}exited with code ${code} — shutting everything down\n`)
      stop(code ?? 1)
    }
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
process.stdout.write('Starting 7 projects — api:4000, customer:3001, vendor:3002, courier:3003, affiliate:3004, admin:3005, super_admin:3006 (Ctrl+C to stop)\n')
