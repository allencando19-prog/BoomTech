export const loadingFonts = ['Arial', 'Calibri', 'Georgia', 'Times New Roman', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Courier New', 'Garamond', 'Comic Sans MS', 'Impact']

export function loadingFontFamily(name) {
  return loadingFonts.includes(name) ? `"${name}", sans-serif` : 'Arial, sans-serif'
}
