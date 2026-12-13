/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        success: 'hsl(var(--success))',
        danger: 'hsl(var(--danger))',
        hud: {
          space: '#05060A',
          panel: '#0B0F19',
          cyan: '#38BDF8',
          gold: '#F5B942',
          crimson: '#E23B4E',
          lab: '#F4F7FB',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        heading: ['Space Grotesk', 'Manrope', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 2px 10px -2px rgba(0, 0, 0, 0.08)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.12)',
        'card-hover': '0 12px 32px -6px rgba(56, 189, 248, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.25)',
        'hud-cyan': '0 0 24px -4px rgba(56, 189, 248, 0.45)',
        'hud-gold': '0 0 24px -4px rgba(245, 185, 66, 0.40)',
        'hud-crimson': '0 0 24px -4px rgba(226, 59, 78, 0.45)',
        'glass': '0 8px 32px 0 rgba(15, 23, 42, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.85)',
        'glass-dark': '0 10px 40px 0 rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(56, 189, 248, 0.14)',
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        xl: '12px',
        lg: '10px',
        md: '8px',
        sm: '6px',
      },
      backdropBlur: {
        '2xl': '28px',
        '3xl': '44px',
      },
      transitionTimingFunction: {
        'hud-snap': 'cubic-bezier(0.2, 0.9, 0.3, 1)',
        'hud-cinematic': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.16s cubic-bezier(0.2, 0.9, 0.3, 1)',
        'slide-up': 'slideUp 0.22s cubic-bezier(0.2, 0.9, 0.3, 1)',
        'pop-in': 'popIn 0.18s cubic-bezier(0.2, 0.9, 0.3, 1)',
        'float-slow': 'floatSlow 4s ease-in-out infinite',
        'border-beam': 'borderBeam 6s linear infinite',
        'hud-pulse': 'hudPulse 2.4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'scale(0.99)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(4px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        borderBeam: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        hudPulse: {
          '0%, 100%': { opacity: '0.65' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
