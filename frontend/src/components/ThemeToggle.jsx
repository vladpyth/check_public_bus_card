import { useTheme } from '../ThemeContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={theme === 'light' ? 'Включить ночную тему' : 'Включить дневную тему'}
      title={theme === 'light' ? 'Ночная тема' : 'Дневная тема'}
    >
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  )
}
