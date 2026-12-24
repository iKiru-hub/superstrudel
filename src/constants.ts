
// ----------------------------------------

export const UFSQUARE_LITERAL: string = '▫';
export const FSQUARE_LITERAL: string = '▪';
export const CIRC_LITERAL: string = '∘';
export const LCIRC_LITERAL: string = '◯';

// ----------------------------------------
// COLORS
export const WHITE: number = 0xffffff;
export const BLACK: number = 0x000000;
export const RED: number = 0xff0000;
export const GREEN: number = 0x00ff00;
export const BLUE: number = 0x0000ff;
export const ORANGE: number = 0xe38809;

export const GRAB_COLOR: number = 0xe888a9;


// ----------------------------------------
// GENERAL
export const POINTER_SIZE: number = 1;
export const CURSOR_GRID_DIAMETER_RATIO: number = 0.2; // 20% of one grid cell
export const CAMERA_ROTATION_STEP: number = Math.PI / 12; // 15 degrees
// Initial visible half-height in world units, at zoom 1.
export const CAMERA2D_THICKNESS = 35;
export const CAMERA2D_INIT = 80;
// For perspective, measured on the plane through the initial orbit target.
export const CAMERA3D_INIT = 50;
export const CAMERA3D_THICKNESS = 100;

// ----------------------------------------
// GRIDS

// Gaussian sigma in world units: smaller means faster fading.
export const GRID_FADE_WIDTH: number = 200;
export const GRID_FADE_WIDTH_3D: number = 50;
export const GRID_MIN_OPACITY: number = 0.001;
export const GRID_OPACITY: number = 0.8; // Overall opacity, from 0 to 1
export const GRID_SIZE: number = 400;
// World-space diameters: scale with zoom and distance, like the cursor.
export const GRID_POINT_SIZE: number = 0.5;
export const GRID_POINT_SIZE_3D: number = 0.2;
export const GRID_SPACING: number = 20;
export const GRID_SPACING_LARGE: number = 40;

export const KEY_REPEAT_MS: number = 250;
export const KEY_REPEAT_CODE_MS: number = 250;
export const KEYSTROKEHIST: number = 32;

// Number of recent strokes shown in the browser overlay (including latest).
export const KEYSTROKE_DISPLAY_LIMIT: number = 10;

// ----------------------------------------
// GRAPH
export const DEFAULT_NODE_COLOR: number = 0x222222;
export const DEFAULT_NODE_SIZE: number[] = [1, 16, 16];
export const NODE_NAME_FONT_SIZE: number = 5.5; // Name sprite height in world units
export const NODE_2D_FADE_SIGMA: number = 10; // Depth falloff from the working plane, in world units
export const NOTE_BORDER_COLOR = '#222022';
export const NOTE_BORDER_WIDTH = 2; // Canvas pixels
export const NOTE_BORDER_RADIUS = 12; // Canvas pixels; 0 gives square corners
export const FUNCTION_NOTE_BORDER_RADIUS = 48; // Canvas pixels
export const NOTE_PADDING = 32; // Canvas pixels between the inner border and text area
export const NOTE_HOVER_COLOR = '#2222c4'; // Canvas pixels between the inner border and text area
export const NOTE_BASE_COLOR = '#000000'; // Canvas pixels between the inner border and text area
export const NOTE_SELECT_COLOR = '#c1b0a1'; // Canvas pixels between the inner border and text area

// media
// export const NOTE_MEDIA_SIZE: number =


// ----------------------------------------

// Submit node/note widgets; Enter remains available for note newlines.
export const WIDGET_ACCEPT_KEY: string = 'ì';

// Maximum note texture dimensions, including border and padding (canvas pixels).
export const NOTE_MAX_WIDTH: number = 520;
export const NOTE_MAX_HEIGHT: number = 520;
export const NOTE_FONT_SIZE: number = 42;

// Edges: world-space dimensions, like node geometry.
export const EDGE_COLOR: number = 0x555555;
export const EDGE_SELECT_COLOR: number = 0xa533a5;
export const EDGE_RADIUS: number = 0.08;
export const EDGE_ARROW_LENGTH: number = 2.3;
export const EDGE_ARROW_RADIUS: number = 1.3;

export const EDGE_TEXT_GAP: number = 0.2; // World-space gap outside note/name bounds

// Padding around member node centers, in world units; smaller means tighter.
export const CONTAINER_TIGHTNESS: number = 5;
export const CONTAINER_COLOR: number = 0x777777;

// Image cards fit inside this world-space box while preserving aspect ratio.
export const MEDIA_DEFAULT_WIDTH = 30;
export const MEDIA_DEFAULT_HEIGHT = 30;
