// Icons from Lucide (https://lucide.dev), whose licence is in ../LICENSE-lucide. The app draws an Svg as an
// image, which cannot take the row's colour, so each ink is one that reads on light and on dark.
const icon = (ink: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

/** The row's icon by its status: its own when all is well, or the mark that needs a look. */
export const ICON = {
  warning: icon('#b7791f', '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  inactive: icon('#7c7c7c', '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>'),
}
