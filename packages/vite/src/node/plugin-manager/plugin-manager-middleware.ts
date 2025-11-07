import type { Connect } from 'connect'
import type { ViteDevServer } from '../server'
import { VitePluginManager } from './plugin-manager'

export function pluginManagerMiddleware(server: ViteDevServer): Connect.NextHandleFunction {
  return async (req, res, next) => {
    // 只处理插件管理相关的请求
    if (!req.url?.startsWith('/__vite-plugin-manager/')) {
      return next()
    }

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Access-Control-Allow-Origin', '*')

    try {
      // 创建插件管理器实例
      const configPath = server.config.configFile || ''
      if (!configPath) {
        res.statusCode = 404
        res.end(JSON.stringify({ error: 'No config file found' }))
        return
      }

      const pluginManager = new VitePluginManager(server.config, configPath)

      // 处理不同的API端点
      if (req.url === '/__vite-plugin-manager/plugins') {
        if (req.method === 'GET') {
          // 获取已安装插件
          const plugins = await pluginManager.getInstalledPlugins()
          res.end(JSON.stringify(plugins))
        } else if (req.method === 'POST') {
          // 安装插件
          const body = await parseBody(req)
          await pluginManager.installPlugin(body.name)
          res.end(JSON.stringify({ success: true }))
        }
      } else if (req.url?.startsWith('/__vite-plugin-manager/plugins/')) {
        const pluginName = req.url.split('/')[3]
        if (req.method === 'DELETE') {
          // 卸载插件
          await pluginManager.uninstallPlugin(pluginName)
          res.end(JSON.stringify({ success: true }))
        } else if (req.method === 'PATCH') {
          // 切换插件状态
          const body = await parseBody(req)
          await pluginManager.togglePlugin(pluginName, body.enabled)
          res.end(JSON.stringify({ success: true }))
        }
      } else if (req.url === '/__vite-plugin-manager/recommended-plugins') {
        if (req.method === 'GET') {
          // 获取推荐插件
          const plugins = [
            { name: 'vite-plugin-react', description: 'React 插件', version: 'latest', type: 'official', enabled: false },
            { name: 'vite-plugin-vue', description: 'Vue 插件', version: 'latest', type: 'official', enabled: false },
            { name: 'vite-plugin-svelte', description: 'Svelte 插件', version: 'latest', type: 'official', enabled: false },
            { name: 'vite-plugin-typescript', description: 'TypeScript 插件', version: 'latest', type: 'official', enabled: false },
            { name: 'vite-plugin-eslint', description: 'ESLint 插件', version: 'latest', type: 'community', enabled: false },
            { name: 'vite-plugin-prettier', description: 'Prettier 插件', version: 'latest', type: 'community', enabled: false },
          ]
          res.end(JSON.stringify(plugins))
        }
      } else if (req.url === '/__vite-plugin-manager/reorder-plugins') {
        if (req.method === 'POST') {
          // 重新排序插件
          const body = await parseBody(req)
          await pluginManager.reorderPlugins(body.plugins)
          res.end(JSON.stringify({ success: true }))
        }
      } else {
        res.statusCode = 404
        res.end(JSON.stringify({ error: 'Not found' }))
      }
    } catch (error) {
      res.statusCode = 500
      res.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }))
    }
  }
}

async function parseBody(req: Connect.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk.toString()
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}