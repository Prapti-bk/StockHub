import { useEffect, useState } from 'react'

/**
 * Full-screen splash shown once per session after login.
 * Phases:
 *   0 → 800 ms   : logo scales + fades in
 *   800 → 1600 ms: tagline fades in, progress bar fills
 *   1600 → 2200 ms: whole screen fades out
 *   2200 ms      : onDone() called → dashboard renders
 */
export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState('in')   // 'in' | 'out'

  useEffect(() => {
    // Start exit animation after 1.7 s
    const exitTimer = setTimeout(() => setPhase('out'), 1700)
    // Notify parent after exit animation completes (600 ms)
    const doneTimer = setTimeout(() => onDone(), 2300)
    return () => { clearTimeout(exitTimer); clearTimeout(doneTimer) }
  }, [onDone])

  return (
    <div style={{
      position:       'fixed',
      inset:          0,
      zIndex:         9999,
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      background:     'linear-gradient(160deg, #0d1117 0%, #0f172a 60%, #0d1117 100%)',
      animation:      phase === 'out'
        ? 'splash-out 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards'
        : 'splash-bg-in 0.3s ease forwards',
    }}>

      {/* Subtle radial glow behind logo */}
      <div style={{
        position:   'absolute',
        width:      '480px',
        height:     '480px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, #3b82f620 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Logo block */}
      <div style={{
        display:       'flex',
        flexDirection: 'column',
        alignItems:    'center',
        gap:           '12px',
        animation:     'splash-logo-in 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s both',
        position:      'relative',
        zIndex:        1,
      }}>
        {/* Icon mark */}
        <div style={{
          width:        '72px',
          height:       '72px',
          borderRadius: '20px',
          background:   'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
          display:      'flex',
          alignItems:   'center',
          justifyContent: 'center',
          boxShadow:    '0 0 40px #3b82f640, 0 8px 32px #00000060',
        }}>
          {/* Simple "S" lettermark */}
          <span style={{
            color:      '#fff',
            fontSize:   '32px',
            fontWeight: '800',
            fontFamily: 'Inter, system-ui, sans-serif',
            letterSpacing: '-1px',
            lineHeight: 1,
          }}>S</span>
        </div>

        {/* Wordmark */}
        <h1 style={{
          color:       '#e2e8f0',
          fontSize:    '2.6rem',
          fontWeight:  '800',
          letterSpacing: '-1.5px',
          margin:      0,
          fontFamily:  'Inter, system-ui, sans-serif',
          lineHeight:  1,
        }}>
          Stock<span style={{ color: '#3b82f6' }}>Hub</span>
        </h1>

        {/* Tagline */}
        <p style={{
          color:      '#4b5a72',
          fontSize:   '13px',
          fontWeight: '500',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          margin:     0,
          animation:  'splash-tagline-in 0.5s ease 0.6s both',
        }}>
          Inventory Management
        </p>
      </div>

      {/* Progress bar */}
      <div style={{
        position:     'absolute',
        bottom:       '80px',
        width:        '180px',
        height:       '2px',
        borderRadius: '999px',
        background:   '#1e2d45',
        overflow:     'hidden',
        animation:    'splash-tagline-in 0.4s ease 0.5s both',
      }}>
        <div style={{
          height:           '100%',
          borderRadius:     '999px',
          background:       'linear-gradient(90deg, #3b82f6, #60a5fa)',
          animation:        'splash-bar-fill 1.4s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both',
        }} />
      </div>

      {/* Version / brand footer */}
      <p style={{
        position:   'absolute',
        bottom:     '32px',
        color:      '#1e2d45',
        fontSize:   '11px',
        letterSpacing: '0.05em',
        animation:  'splash-tagline-in 0.4s ease 0.8s both',
      }}>
        StockHub · Admin Panel
      </p>
    </div>
  )
}
