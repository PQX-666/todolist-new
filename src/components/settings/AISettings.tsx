import { useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { Sparkles, Eye, EyeOff, Check, Zap, RefreshCw } from 'lucide-react'
import { ConfirmDialog } from '../common/ConfirmDialog'

interface Props {
  onClose: () => void
}

export function AISettings({ onClose }: Props) {
  const { apiKey, baseURL, setApiKey, setBaseURL, setEnabled } = useAIStore()
  const [keyInput, setKeyInput] = useState(apiKey)
  const [showKey, setShowKey] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const [showDisableConfirm, setShowDisableConfirm] = useState(false)

  const handleSave = () => {
    setApiKey(keyInput)
    setEnabled(true)
  }

  const handleTest = async () => {
    if (!keyInput) return
    setTesting(true)
    setTestResult(null)
    try {
      const { getAIClient } = await import('@/ai/client')
      const ai = getAIClient(keyInput, baseURL)
      const response = await ai.chat.completions.create({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: '你好' }],
        max_tokens: 20,
      })
      if (response.choices[0]?.message?.content) {
        setTestResult('success')
      } else {
        setTestResult('fail')
      }
    } catch {
      setTestResult('fail')
    }
    setTesting(false)
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center" onClick={onClose}>
      <div
        className="w-[480px] cyber-panel-glow p-6 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-6">
          <Sparkles size={20} className="text-[var(--accent-cyan)] animate-neon-flicker" />
          <h2 className="text-lg font-bold text-[var(--accent-cyan)] font-display tracking-wider">NEON AI 设置</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">API Key</label>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="sk-..."
                  className="w-full text-sm px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <button
                onClick={handleTest}
                disabled={testing || !keyInput}
                className="flex items-center gap-1 px-3 py-2 text-sm rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors disabled:opacity-50"
              >
                {testing ? <RefreshCw size={14} className="animate-spin" /> : <Zap size={14} />}
                测试
              </button>
            </div>
            {testResult === 'success' && (
              <p className="text-xs text-emerald-500 mt-1 flex items-center gap-1">
                <Check size={12} /> 连接成功
              </p>
            )}
            {testResult === 'fail' && (
              <p className="text-xs text-red-500 mt-1">连接失败，请检查 API Key 和网络</p>
            )}
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              使用 DeepSeek API Key，在 <a href="https://platform.deepseek.com" target="_blank" className="text-[var(--accent)] underline">platform.deepseek.com</a> 获取
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">API 地址</label>
            <input
              type="text"
              value={baseURL}
              onChange={(e) => setBaseURL(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="bg-[var(--bg-elevated)] rounded-lg p-4 border border-[var(--border)]">
            <h3 className="text-sm font-medium text-[var(--text-primary)] mb-2">AI 功能</h3>
            <ul className="text-xs text-[var(--text-secondary)] space-y-1">
              <li>• AI 命令中心 — 一句话完成所有操作</li>
              <li>• 智能意图识别（创建/规划/搜索/导航）</li>
              <li>• 自然语言任务解析 + 自动拆解</li>
              <li>• 每日规划 & 工作报告一键生成</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2.5 rounded-lg [background:var(--accent-gradient)] text-[var(--bg-primary)] text-sm font-semibold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,240,255,0.3)]"
          >
            保存并启用
          </button>
          <button
            onClick={() => setShowDisableConfirm(true)}
            className="px-4 py-2.5 text-sm text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-colors"
          >
            禁用 AI
          </button>
        </div>

        {showDisableConfirm && (
          <ConfirmDialog
            title="禁用 AI"
            message="禁用后将清除 API Key，所有 AI 功能将不可用。确认禁用？"
            confirmLabel="确认禁用"
            onConfirm={() => { setEnabled(false); setApiKey(''); setKeyInput(''); onClose() }}
            onCancel={() => setShowDisableConfirm(false)}
          />
        )}
      </div>
    </div>
  )
}
