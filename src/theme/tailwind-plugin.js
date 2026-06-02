const plugin = require('tailwindcss/plugin')

module.exports = plugin(function ({ addUtilities, addComponents }) {
  addComponents({
    '.cyber-panel': {
      background: 'rgba(19, 24, 32, 0.75)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(0, 240, 255, 0.15)',
      borderRadius: 'var(--radius-lg)',
    },
    '.cyber-panel-glow': {
      background: 'rgba(19, 24, 32, 0.75)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(0, 240, 255, 0.25)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: '0 0 10px rgba(0, 240, 255, 0.3), 0 0 30px rgba(0, 240, 255, 0.1)',
    },
    '.cyber-input': {
      background: 'rgba(0, 0, 0, 0.3)',
      border: '1px solid rgba(0, 240, 255, 0.15)',
      borderRadius: 'var(--radius-md)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-mono)',
      fontSize: '14px',
      padding: '10px 14px',
      outline: 'none',
      transition: 'all 200ms ease',
      '&:focus': {
        borderColor: 'var(--accent-cyan)',
        boxShadow: '0 0 10px rgba(0, 240, 255, 0.3), 0 0 30px rgba(0, 240, 255, 0.1)',
      },
      '&::placeholder': {
        color: 'var(--text-tertiary)',
      },
    },
    '.cyber-btn': {
      background: 'rgba(0, 240, 255, 0.08)',
      border: '1px solid rgba(0, 240, 255, 0.25)',
      color: 'var(--accent-cyan)',
      borderRadius: 'var(--radius-sm)',
      padding: '6px 16px',
      fontSize: '13px',
      fontFamily: 'var(--font-mono)',
      cursor: 'pointer',
      transition: 'all 200ms ease',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      '&:hover': {
        background: 'rgba(0, 240, 255, 0.15)',
        boxShadow: '0 0 10px rgba(0, 240, 255, 0.3), 0 0 30px rgba(0, 240, 255, 0.1)',
      },
      '&:active': {
        transform: 'scale(0.97)',
      },
    },
  })

  addUtilities({
    '.cyber-glow-cyan': {
      boxShadow: '0 0 10px rgba(0, 240, 255, 0.3), 0 0 30px rgba(0, 240, 255, 0.1)',
    },
    '.cyber-glow-magenta': {
      boxShadow: '0 0 10px rgba(255, 0, 255, 0.3), 0 0 30px rgba(255, 0, 255, 0.1)',
    },
    '.cyber-glow-green': {
      boxShadow: '0 0 10px rgba(0, 255, 65, 0.3), 0 0 30px rgba(0, 255, 65, 0.1)',
    },
    '.cyber-text-glow': {
      textShadow: '0 0 10px var(--accent-cyan), 0 0 30px rgba(0, 240, 255, 0.3)',
    },
    '.cyber-text-glow-magenta': {
      textShadow: '0 0 10px var(--accent-magenta), 0 0 30px rgba(255, 0, 255, 0.3)',
    },
    '.cyber-text-glow-green': {
      textShadow: '0 0 10px var(--accent-green), 0 0 30px rgba(0, 255, 65, 0.3)',
    },
    '.cyber-border-cyan': {
      borderColor: 'rgba(0, 240, 255, 0.25)',
    },
    '.cyber-border-glow': {
      borderColor: 'rgba(0, 240, 255, 0.4)',
      animation: 'glowPulse 2s ease-in-out infinite alternate',
    },
    '.font-mono': {
      fontFamily: 'var(--font-mono)',
    },
    '.font-display': {
      fontFamily: 'var(--font-display)',
    },
  })
})
