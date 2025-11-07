import type { Connect } from 'connect'
import fs from 'node:fs/promises'
import path from 'node:path'
import type { ViteDevServer } from '../server'

export function pluginManagerUIMiddleware(_server: ViteDevServer): Connect.NextHandleFunction {
  return async (req, res, next) => {
    // 只处理插件管理界面的请求
    if (req.url !== '/__vite-plugin-manager/') {
      return next()
    }

    try {
      // 读取HTML文件
      const htmlPath = path.resolve(__dirname, 'public', 'plugin-manager.html')
      const htmlContent = await fs.readFile(htmlPath, 'utf-8')
      
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(htmlContent)
    } catch (error) {
      res.statusCode = 500
      res.end(`Error loading plugin manager UI: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
}