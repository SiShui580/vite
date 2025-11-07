import fs from 'node:fs/promises'
import path from 'node:path'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import type { UserConfig } from '../config'
import type { Plugin } from '../plugin'

const execAsync = promisify(exec)

export interface PluginInfo {
  name: string
  version?: string
  enabled: boolean
  type: 'official' | 'community' | 'local'
  description?: string
  author?: string
  repository?: string
}

export interface PluginManager {
  getInstalledPlugins(): Promise<PluginInfo[]>
  installPlugin(name: string): Promise<void>
  uninstallPlugin(name: string): Promise<void>
  togglePlugin(name: string, enabled: boolean): Promise<void>
  reorderPlugins(plugins: string[]): Promise<void>
  getRecommendedPlugins(): Promise<PluginInfo[]>
  saveConfig(): Promise<void>
}

export class VitePluginManager implements PluginManager {
  private config: UserConfig
  private configPath: string
  private packageJsonPath: string

  constructor(config: UserConfig, configPath: string) {
    this.config = config
    this.configPath = configPath
    this.packageJsonPath = path.resolve(path.dirname(configPath), 'package.json')
  }

  async getInstalledPlugins(): Promise<PluginInfo[]> {
    // 读取package.json中的依赖
    const packageJson = JSON.parse(await fs.readFile(this.packageJsonPath, 'utf-8'))
    const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies }

    // 从配置中获取已启用的插件
    const enabledPlugins = new Set<string>()
    if (this.config.plugins) {
      for (const plugin of Array.isArray(this.config.plugins) ? this.config.plugins : [this.config.plugins]) {
        if (plugin && typeof plugin === 'object' && 'name' in plugin) {
          enabledPlugins.add(plugin.name)
        }
      }
    }

    // 转换为PluginInfo格式
    return Object.entries(dependencies)
      .filter(([name]) => name.startsWith('vite-plugin-') || name.startsWith('@vitejs/plugin-'))
      .map(([name, version]) => ({
        name,
        version: typeof version === 'string' ? version : undefined,
        enabled: enabledPlugins.has(name),
        type: name.startsWith('@vitejs/plugin-') ? 'official' : 'community',
        description: '',
        author: '',
        repository: ''
      }))
  }

  async installPlugin(name: string): Promise<void> {
    // 使用npm安装插件
    await execAsync(`npm install -D ${name}`, { cwd: path.dirname(this.packageJsonPath) })
  }

  async uninstallPlugin(name: string): Promise<void> {
    // 使用npm卸载插件
    await execAsync(`npm uninstall -D ${name}`, { cwd: path.dirname(this.packageJsonPath) })
  }

  async togglePlugin(name: string, enabled: boolean): Promise<void> {
    // 这个功能需要解析和修改配置文件，实现起来比较复杂
    // 因为配置文件可能是JS/TS格式，需要AST解析
    throw new Error('togglePlugin not implemented yet')
  }

  async reorderPlugins(plugins: string[]): Promise<void> {
    // 同样需要解析和修改配置文件的AST
    throw new Error('reorderPlugins not implemented yet')
  }

  async getRecommendedPlugins(): Promise<PluginInfo[]> {
    // 返回官方推荐的插件列表
    return [
      {
        name: '@vitejs/plugin-vue',
        version: 'latest',
        enabled: false,
        type: 'official',
        description: 'Vue 3 Single File Components support',
        author: 'Vite Team',
        repository: 'https://github.com/vitejs/vite-plugin-vue'
      },
      {
        name: '@vitejs/plugin-react',
        version: 'latest',
        enabled: false,
        type: 'official',
        description: 'React support with HMR',
        author: 'Vite Team',
        repository: 'https://github.com/vitejs/vite-plugin-react'
      },
      {
        name: '@vitejs/plugin-legacy',
        version: 'latest',
        enabled: false,
        type: 'official',
        description: 'Legacy browsers support',
        author: 'Vite Team',
        repository: 'https://github.com/vitejs/vite-plugin-legacy'
      }
    ]
  }

  async saveConfig(): Promise<void> {
    // 需要将修改后的配置写回文件
    throw new Error('saveConfig not implemented yet')
  }
}