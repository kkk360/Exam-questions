const { spawnSync } = require('child_process')
const { readFileSync } = require('fs')
const { join } = require('path')
const readline = require('readline')

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

const pkgPath = join(__dirname, '..', 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))

const projectDir = join(__dirname, '..')
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function exec(command, args) {
  console.log(`\n> ${command} ${args.join(' ')}`)
  const result = spawnSync(command, args, { stdio: 'inherit', cwd: projectDir })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`${command} 执行失败，退出码 ${result.status}`)
  }
}

function capture(command, args) {
  const result = spawnSync(command, args, { cwd: projectDir, encoding: 'utf-8' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr || `${command} 执行失败`)
  return result.stdout.trim()
}

function parseVersion(version) {
  const [major, minor, patch] = version.split('.').map(Number)
  return { major, minor, patch }
}

function bumpVersion(version, type) {
  const { major, minor, patch } = parseVersion(version)
  switch (type) {
    case 'patch':
      return `${major}.${minor}.${patch + 1}`
    case 'minor':
      return `${major}.${minor + 1}.0`
    case 'major':
      return `${major + 1}.0.0`
    default:
      return version
  }
}

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve))
}

async function main() {
  console.log('\n========================================')
  console.log('       智能出题系统 - 一键发版')
  console.log('========================================')
  console.log(`\n当前版本: v${pkg.version}`)

  if (capture('git', ['status', '--porcelain'])) {
    console.log('\n工作区存在未提交更改，请先提交或暂存后再发版。')
    rl.close()
    process.exit(1)
  }

  console.log('\n请选择版本类型:')
  console.log('  1) patch - 小版本 (修复 Bug)')
  console.log(`     v${pkg.version} -> v${bumpVersion(pkg.version, 'patch')}`)
  console.log('  2) minor - 中版本 (新功能)')
  console.log(`     v${pkg.version} -> v${bumpVersion(pkg.version, 'minor')}`)
  console.log('  3) major - 大版本 (重大更新)')
  console.log(`     v${pkg.version} -> v${bumpVersion(pkg.version, 'major')}`)

  const choice = await ask('\n请输入选项 (1/2/3): ')

  let type
  switch (choice.trim()) {
    case '1':
      type = 'patch'
      break
    case '2':
      type = 'minor'
      break
    case '3':
      type = 'major'
      break
    default:
      console.log('无效选项')
      rl.close()
      process.exit(1)
  }

  const newVersion = bumpVersion(pkg.version, type)
  const tagName = `v${newVersion}`

  console.log(`\n版本号: v${pkg.version} -> v${newVersion}`)
  console.log(`标签: ${tagName}`)

  const releaseNotes = await ask('\n请输入更新说明 (可选，直接回车跳过): ')

  const confirm = await ask(`\n确认发版 v${newVersion} ? (y/n): `)
  if (confirm.trim().toLowerCase() !== 'y') {
    console.log('已取消')
    rl.close()
    process.exit(0)
  }

  rl.close()

  // 1. 同步更新 package.json 和 package-lock.json
  console.log('\n[1/7] 更新版本号...')
  exec(npmCommand, ['version', newVersion, '--no-git-tag-version'])

  // 2. 发布前检查
  console.log('\n[2/7] 运行发布前检查...')
  exec(npmCommand, ['run', 'typecheck'])
  exec(npmCommand, ['run', 'lint'])

  // 3. 清理并打包
  console.log('\n[3/7] 打包应用...')
  exec(npmCommand, ['run', 'build:clean'])

  // 4. 提交版本并创建指向该提交的标签
  console.log('\n[4/7] 提交版本并创建标签...')
  exec('git', ['add', 'package.json', 'package-lock.json'])
  exec('git', ['commit', '-m', `release: v${newVersion}`])
  exec('git', ['tag', '-a', tagName, '-m', `智能出题系统 v${newVersion}`])

  // 5. 先推送提交和准确标签，避免 Release 标签落后一个版本
  console.log('\n[5/7] 推送提交和标签...')
  exec('git', ['push', 'origin', 'master'])
  exec('git', ['push', 'origin', tagName])

  // 6. 创建 GitHub Release
  console.log('\n[6/7] 创建 GitHub Release...')
  const notes = releaseNotes.trim() || `Release v${newVersion}`
  const setupExe = join(__dirname, '..', 'dist', `smart-exam-system-${newVersion}.exe`)
  const blockmap = join(__dirname, '..', 'dist', `smart-exam-system-${newVersion}.exe.blockmap`)
  const latestYml = join(__dirname, '..', 'dist', 'latest.yml')

  exec('gh', [
    'release',
    'create',
    tagName,
    '--repo',
    'kkk360/Exam-questions',
    '--title',
    `智能出题系统 v${newVersion}`,
    '--notes',
    notes,
    setupExe,
    blockmap,
    latestYml
  ])

  console.log('\n[7/7] 发版完成')

  console.log('\n========================================')
  console.log(`  发版成功! v${newVersion}`)
  console.log(`  Release: https://github.com/kkk360/Exam-questions/releases/tag/${tagName}`)
  console.log('========================================\n')
}

main().catch((err) => {
  console.error('发版失败:', err.message)
  process.exit(1)
})
