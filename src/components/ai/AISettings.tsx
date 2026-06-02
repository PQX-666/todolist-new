import { useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { Sparkles, Key, Globe, Sliders, BarChart3, Eye, EyeOff } from 'lucide-react'

export function AISettings() {
  const {
    apiKey, baseURL, enabled, callCount,
    setApiKey, setBaseURL, setEnabled, resetCallCount,
    rateLimited, cooldownUntil,
  } = useAIStore()

  const [showKey, setShowKey] = useState(false)
  const [model, setModel] = useState(localStorage.getItem('ai_model') || 'deepseek-chat')
  const [temperature, setTemperature] = useState(parseFloat(localStorage.getItem('ai_temperature') || '0.3'))

  const handleModelChange = (m: string) => {
    setModel(m)
    localStorage.setItem('ai_model', m)
  }

  const handleTemperatureChange = (t: number) => {
    setTemperature(t)
    localStorage.setItem('ai_temperature', String(t))
  }

  const cooldownRemaining = cooldownUntil
    ? Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 60000))
    : 0

  return (
    <div className="space-y-4 p-1">
      {/* Enable toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[var(--accent-cyan)]" />
          <span className="text-sm font-mono text-[var(--text-primary)]">AI 助手</span>
        </div>
        <button
          onClick={() => setEnabled(!enabled)}
          className={`relative w-10 h-5 rounded-full transition-colors ${
            enabled ? 'bg-[var(--accent-cyan)]' : 'bg-[var(--border)]'
          }`}
          role="switch"
          aria-checked={enabled}
        >
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            enabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
          }`} />
        </button>
      </div>

      {enabled && (
        <>
          {/* API Key */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] mb-1.5">
              <Key size={12} /> API Key
            </label>
            <div className="flex items-center gap-2">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="flex-1 bg-[var(--bg-tertiary)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-cyan)]/50"
              />
              <button
                onClick={() => setShowKey(!showKey)}
                className="p-1.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] mb-1.5">
              <Globe size={12} /> API 地址
            </label>
            <input
              type="text"
              value={baseURL}
              onChange={(e) => setBaseURL(e.target.value)}
              placeholder="https://api.deepseek.com"
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-cyan)]/50"
            />
          </div>

          {/* Model selection */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] mb-1.5">
              <Sliders size={12} /> 模型
            </label>
            <select
              value={model}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-cyan)]/50"
            >
              <option value="deepseek-chat">DeepSeek Chat (推荐)</option>
              <option value="deepseek-reasoner">DeepSeek Reasoner</option>
              <option value="gpt-4o">GPT-4o</option>
              <option value="gpt-4o-mini">GPT-4o Mini</option>
            </select>
          </div>

          {/* Temperature */}
          <div>
            <label className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] mb-1.5">
              <span>温度: {temperature.toFixed(1)}</span>
              <span className="text-[var(--text-tertiary)]">
                {temperature <= 0.2 ? '精确' : temperature <= 0.5 ? '平衡' : '创意'}
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) => handleTemperatureChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-[var(--border)] rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent-cyan)] [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(0,240,255,0.5)]"
            />
          </div>

          {/* Usage stats */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] mb-1.5">
              <BarChart3 size={12} /> 使用统计
            </label>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-[var(--text-primary)]">
                总调用: <span className="text-[var(--accent-cyan)]">{callCount}</span>
              </span>
              {rateLimited && cooldownRemaining > 0 && (
                <span className="text-[var(--danger)]">
                  冷却中: {cooldownRemaining}分钟
                </span>
              )}
            </div>
            {callCount > 0 && (
              <button
                onClick={resetCallCount}
                className="mt-1.5 text-[10px] font-mono text-[var(--text-tertiary)] hover:text-[var(--accent-magenta)] transition-colors"
              >
                重置计数
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
