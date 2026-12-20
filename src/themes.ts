export const themeNames = { studio: 'Studio', gruvbox: 'Gruvbox', cyberpunk: 'Cyberpunk', catppuccin: 'Catppuccin' };
export type ThemeName = keyof typeof themeNames;
export type ColorMode = 'light' | 'dark';
type Palette = {
    canvas: string; paper: string; editor: string; ink: string; muted: string; line: string;
    grid: string; accent: string; onAccent: string; string: string; keyword: string; number: string;
    danger: string; highlight: string; onHighlight: string;
};

const themes: Record<ThemeName, Record<ColorMode, Palette>> = {
    studio: {
        light: { canvas: '#f1efe8', paper: '#faf9f4', editor: '#ffffff', ink: '#252b25', muted: '#62685d', line: '#d7d9cd', grid: '#777d6b', accent: '#354d37', onAccent: '#ffffff', string: '#306749', keyword: '#664699', number: '#954915', danger: '#873e30', highlight: '#c4e7a3', onHighlight: '#22361b' },
        dark: { canvas: '#1d221e', paper: '#262d27', editor: '#202621', ink: '#e5ece2', muted: '#a9b5a7', line: '#414d43', grid: '#829180', accent: '#a5c997', onAccent: '#202b20', string: '#b0d7a1', keyword: '#d4b8ec', number: '#e4b682', danger: '#ffa795', highlight: '#a5c997', onHighlight: '#202b20' },
    },
    gruvbox: {
        light: { canvas: '#f2e5bc', paper: '#fbf1c7', editor: '#fdf4d0', ink: '#3c3836', muted: '#665c54', line: '#d5c4a1', grid: '#928374', accent: '#6b6d06', onAccent: '#fbf1c7', string: '#65720d', keyword: '#8f3f71', number: '#af3a03', danger: '#9d0006', highlight: '#d79921', onHighlight: '#282828' },
        dark: { canvas: '#282828', paper: '#32302f', editor: '#242322', ink: '#ebdbb2', muted: '#bdae93', line: '#504945', grid: '#928374', accent: '#b8bb26', onAccent: '#282828', string: '#b8bb26', keyword: '#d3869b', number: '#fe8019', danger: '#fb817a', highlight: '#fabd2f', onHighlight: '#282828' },
    },
    cyberpunk: {
        light: { canvas: '#eee9fa', paper: '#faf6ff', editor: '#fffaff', ink: '#241a3e', muted: '#625479', line: '#cfc0e9', grid: '#927ab9', accent: '#7236c4', onAccent: '#ffffff', string: '#007267', keyword: '#a41273', number: '#a64017', danger: '#a7175b', highlight: '#ebadff', onHighlight: '#311846' },
        dark: { canvas: '#100d22', paper: '#1b1534', editor: '#140f28', ink: '#f3eaff', muted: '#bcaed7', line: '#41335f', grid: '#8a72b6', accent: '#6bf6e6', onAccent: '#182331', string: '#6bf6e6', keyword: '#ff8ae2', number: '#ffe275', danger: '#ff8bb3', highlight: '#ff91e4', onHighlight: '#2c1234' },
    },
    catppuccin: {
        light: { canvas: '#e6e9ef', paper: '#eff1f5', editor: '#f7f8fb', ink: '#4c4f69', muted: '#5c5f77', line: '#ccd0da', grid: '#8c8fa1', accent: '#8839ef', onAccent: '#ffffff', string: '#397817', keyword: '#8839ef', number: '#a45211', danger: '#b31840', highlight: '#d8b8fb', onHighlight: '#35254a' },
        dark: { canvas: '#1e1e2e', paper: '#242438', editor: '#181825', ink: '#cdd6f4', muted: '#a6adc8', line: '#45475a', grid: '#7f849c', accent: '#cba6f7', onAccent: '#1e1e2e', string: '#a6e3a1', keyword: '#cba6f7', number: '#fab387', danger: '#f38ba8', highlight: '#cba6f7', onHighlight: '#1e1e2e' },
    },
};
const storageKey = 'superstrudel.appearance';
export let palette = themes.studio.light;
export let appearance: { theme: ThemeName; mode: ColorMode } = { theme: 'studio', mode: 'light' };
export const isTheme = (name: string): name is ThemeName => Object.hasOwn(themeNames, name);

export function setAppearance(theme: ThemeName, mode: ColorMode) {
    appearance = { theme, mode };
    palette = themes[theme][mode];
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.mode = mode;
    root.style.colorScheme = mode;
    for (const [name, value] of Object.entries(palette)) {
        root.style.setProperty(`--${name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}`, value);
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.canvas);
    try { localStorage.setItem(storageKey, JSON.stringify(appearance)); } catch { /* Appearance still works for this session. */ }
}

export function restoreAppearance() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (saved && isTheme(saved.theme) && (saved.mode === 'light' || saved.mode === 'dark')) {
            setAppearance(saved.theme, saved.mode);
            return;
        }
    } catch { /* Use the default palette. */ }
    setAppearance('studio', 'light');
}

export function partTint(color: string) {
    if (appearance.mode === 'light') return color;
    // Keep saved part colors distinct while bringing their display colors into range on dark surfaces.
    return `#${[1, 3, 5].map(i => {
        const original = parseInt(color.slice(i, i + 2), 16);
        const ink = parseInt(palette.ink.slice(i, i + 2), 16);
        return Math.round(original * .35 + ink * .65).toString(16).padStart(2, '0');
    }).join('')}`;
}
