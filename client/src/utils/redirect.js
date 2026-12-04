// Parametr ?redirect= po logowaniu - tylko ścieżki wewnątrz aplikacji (ochrona przed open redirect)
export function safeRedirect(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}
