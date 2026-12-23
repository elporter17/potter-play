// Adivina la marca: pistas dibujadas con formas básicas (colores de la marca y una forma muy simple, nunca el logo real
// ni imágenes). Niveles: pista completa (fáciles, luego menos famosas), solo los colores en franjas, la forma en
// silueta negra y, en el GOD, la pista tapada en un 60 %. Opciones: la buena y 2 del mismo rubro (trampa).
import { Path2D } from '@napi-rs/canvas';
import { porAntiguedad } from '../memoria.mjs';

export const id = 'logos';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Adivina la marca',
  corto: 'MARCAS',
  tema: 'tecnologia',
  n: 8,
  lineas: [{ texto: 'ADIVINA', size: 140, color: 'acento' }, { texto: 'LA MARCA', size: 120 }, { texto: 'Solo con colores y formas 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🍔', '📱', '🚗', '👟', '🥤'],
  descripcion: '🏷️ Adivina la marca solo con sus colores y una forma simple. Primero fácil… al final, solo la silueta o tapada.',
  tags: ['retos', 'adivinalamarca', 'marcas', 'logos', 'quiz', 'trivia'],
  cta: '¿Cuántas sacaste? 👀'
};

// ---------- banco de marcas ----------
// Cada pista se dibuja en un cuadro de -100 a 100. Figuras:
//  c x y r col · e x y rx ry giro col · ar x y r grosor col [a0 a1] (aro) · ad x y r grosor col [trazo hueco] (aro punteado)
//  ea x y rx ry giro grosor col (aro ovalado) · r x y w h radio col · rr x y w h radio grosor col (borde)
//  rg x y w h radio [colores] (degradado) · p 'svg' col · pb 'svg' relleno grosor borde · l 'svg' grosor col (línea)
//  t texto x y tamaño col [giro] · st x y r puntas col [interior] (estrella) · sec x y r a0 a1 col (gajo)
//  lente x1 y1 x2 y2 r col (cruce de dos círculos) · rayas 'svg' n col1 col2 · ajedrez x y w h n col1 col2
//  g giro x y [figuras] (grupo girado)
// col: colores de la marca para el modo «solo colores» ([color, peso]). sil: false si la silueta no se entiende.
// sinColores: true si los colores solos no dicen nada (autos plateados, marcas negras). f: 1 muy famosa, 2 conocida.
const R = '#e4002b', Y = '#ffc72c', AZ = '#0a4fbf', CE = '#1da1f2', V = '#1aa64a', VO = '#00704a', N = '#111111', B = '#ffffff';
const NA = '#ff7a00', MO = '#7a3cf0', RS = '#ff3d8b', GR = '#9aa1a8', DO = '#d4a72c', PAN = '#f2a33a', NV = '#0b2265';
const FONDO = (c) => ['r', -100, -100, 200, 200, 36, c], CIRC = (c) => ['c', 0, 0, 96, c];
const BORDE = (c = '#c9ced6') => ['rr', -100, -100, 200, 200, 36, 4, c];

export const MARCAS = [
  // --- comida ---
  { id: 'mcdonalds', nombre: "McDonald's", rubro: 'comida', f: 1, col: [[R, 2], [Y, 1]], d: [FONDO(R), ['l', 'M-62 62 C-62 -84 -8 -84 0 26 C8 -84 62 -84 62 62', 26, Y]] },
  { id: 'burgerking', nombre: 'Burger King', rubro: 'comida', f: 1, sil: false, col: [[PAN, 2], [R, 1], [AZ, 1]], d: [['e', 0, 0, 98, 76, 0, AZ], ['p', 'M-82 -4 C-82 -72 82 -72 82 -4 Z', PAN], ['p', 'M-78 26 L78 26 C78 58 -78 58 -78 26 Z', PAN], ['r', -84, 0, 168, 22, 8, R]] },
  { id: 'kfc', nombre: 'KFC', rubro: 'comida', f: 1, col: [[R, 1], [B, 1]], d: [['rayas', 'M-72 -52 L72 -52 L54 88 L-54 88 Z', 7, R, B], ['l', 'M-72 -52 L72 -52 L54 88 L-54 88 Z', 4, '#9b001c'], ['r', -84, -78, 168, 28, 8, R]] },
  { id: 'subway', nombre: 'Subway', rubro: 'comida', f: 1, col: [[V, 2], [Y, 1], [B, 1]], d: [['r', -100, -50, 200, 100, 24, V], ['p', 'M-92 0 L-58 -34 L-58 -12 L-30 -12 L-30 12 L-58 12 L-58 34 Z', Y], ['p', 'M92 0 L58 -34 L58 -12 L30 -12 L30 12 L58 12 L58 34 Z', Y], ['r', -22, -8, 44, 16, 6, B]] },
  { id: 'pizzahut', nombre: 'Pizza Hut', rubro: 'comida', f: 2, col: [[R, 2], [N, 1]], d: [['p', 'M-96 30 L-44 -50 Q0 -72 44 -50 L96 30 L64 30 L30 -18 Q0 -32 -30 -18 L-64 30 Z', R], ['r', -64, 42, 128, 34, 10, N]] },
  { id: 'dominos', nombre: "Domino's", rubro: 'comida', f: 1, col: [[R, 1], [AZ, 1], [B, 1]], d: [['g', -35, 0, 0, [['r', -46, -92, 92, 90, 16, R], ['r', -46, 2, 92, 90, 16, AZ], ['c', 0, -47, 14, B], ['c', -20, 28, 13, B], ['c', 20, 66, 13, B]]]] },
  { id: 'tacobell', nombre: 'Taco Bell', rubro: 'comida', f: 2, col: [[MO, 2], [RS, 1]], d: [['p', 'M-58 56 C-58 -16 -44 -76 0 -76 C44 -76 58 -16 58 56 Z', MO], ['r', -78, 50, 156, 20, 10, MO], ['c', 0, 84, 15, RS]] },
  { id: 'dunkin', nombre: "Dunkin'", rubro: 'comida', f: 2, col: [[RS, 1], [NA, 1]], d: [['t', 'D', -38, 0, 150, RS], ['t', 'D', 38, 0, 150, NA]] },
  { id: 'oreo', nombre: 'Oreo', rubro: 'comida', f: 1, col: [[AZ, 1], [N, 2]], sil: false, d: [FONDO(AZ), ['c', 0, 0, 80, '#1c1c1c'], ['ad', 0, 0, 68, 10, '#4a4a4a', [6, 8]], ['ar', 0, 0, 44, 5, '#4a4a4a'], ['c', 0, 0, 20, '#4a4a4a']] },
  { id: 'doritos', nombre: 'Doritos', rubro: 'comida', f: 1, sil: false, col: [[N, 2], [NA, 1], [R, 1]], d: [FONDO(N), ['p', 'M0 -84 L86 70 L-86 70 Z', NA], ['p', 'M0 -40 L44 44 L-44 44 Z', R]] },
  { id: 'pringles', nombre: 'Pringles', rubro: 'comida', f: 1, col: [[R, 2], [B, 1], [N, 1]], d: [FONDO(R), ['c', 0, -4, 56, '#f6d7b0'], ['p', 'M-56 -18 C-56 -80 56 -80 56 -18 C30 -44 -30 -44 -56 -18 Z', N], ['c', -20, -8, 7, N], ['c', 20, -8, 7, N], ['p', 'M-46 26 C-30 4 -6 14 0 22 C6 14 30 4 46 26 C30 20 10 36 0 30 C-10 36 -30 20 -46 26 Z', N], ['p', 'M-26 74 L0 64 L26 74 L26 52 L0 64 L-26 52 Z', B]] },
  { id: 'lays', nombre: "Lay's", rubro: 'comida', f: 1, col: [[Y, 2], [R, 1]], d: [['c', 0, 0, 82, Y], ['p', 'M-100 -10 Q0 -44 100 -10 L100 30 Q0 -4 -100 30 Z', R]] },
  { id: 'kitkat', nombre: 'Kit Kat', rubro: 'comida', f: 1, col: [[R, 2], [B, 1]], d: [FONDO(R), ['e', 0, 0, 86, 54, -12, B], ['t', 'KK', 0, 4, 64, R, -12]] },
  { id: 'mms', nombre: "M&M's", rubro: 'comida', f: 1, col: [['#6b3e1f', 1], [R, 1], [Y, 1], [V, 1], [AZ, 1]], d: [['e', -44, -36, 36, 29, 0, '#6b3e1f'], ['e', 40, -40, 36, 29, 0, R], ['e', -40, 40, 36, 29, 0, Y], ['e', 44, 36, 36, 29, 0, V], ['e', 0, 0, 36, 29, 0, AZ], ['t', 'm', -44, -40, 40, B], ['t', 'm', 40, -44, 40, B], ['t', 'm', -40, 36, 40, B], ['t', 'm', 44, 32, 40, B], ['t', 'm', 0, -4, 40, B]] },
  { id: 'chupachups', nombre: 'Chupa Chups', rubro: 'comida', f: 2, col: [[Y, 2], [R, 1]], d: [['g', 0, 0, 0, [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ['g', a, 0, 0, [['e', 0, -56, 30, 40, 0, Y]]])], ['ar', 0, 0, 52, 6, R], ['c', 0, 0, 46, Y], ['c', 0, 0, 14, R]] },
  { id: 'bimbo', nombre: 'Bimbo', rubro: 'comida', f: 1, col: [[AZ, 2], [B, 1], [R, 1]], d: [CIRC(AZ), ['c', -48, -42, 22, B], ['c', 48, -42, 22, B], ['c', 0, 8, 60, B], ['c', -20, -4, 7, N], ['c', 20, -4, 7, N], ['e', 0, 20, 14, 10, 0, R], ['l', 'M-16 40 Q0 50 16 40', 5, N]] },
  // --- bebidas ---
  { id: 'cocacola', nombre: 'Coca-Cola', rubro: 'bebidas', f: 1, col: [[R, 2], [B, 1]], d: [FONDO(R), ['p', 'M-100 22 C-50 -34 0 54 100 -12 L100 14 C0 80 -50 -6 -100 48 Z', B]] },
  { id: 'pepsi', nombre: 'Pepsi', rubro: 'bebidas', f: 1, col: [[R, 1], [B, 1], [AZ, 1]], d: [['c', 0, 0, 92, B], ['p', 'M-90 -4 A90 90 0 0 1 90 -4 C46 -30 -22 26 -90 -4 Z', R], ['p', 'M-90 18 C-20 52 48 -12 90 18 A90 90 0 0 1 -90 18 Z', AZ], ['ar', 0, 0, 92, 5, AZ]] },
  { id: 'sprite', nombre: 'Sprite', rubro: 'bebidas', f: 1, col: [[V, 2], ['#c6e83a', 1]], d: [FONDO(V), ['p', 'M-100 60 L60 -100 L100 -100 L100 -60 L-60 100 L-100 100 Z', '#c6e83a'], ['c', -44, -40, 14, B], ['c', -60, -2, 9, B], ['c', 46, 40, 16, B], ['c', 20, 64, 9, B]] },
  { id: 'fanta', nombre: 'Fanta', rubro: 'bebidas', f: 1, sil: false, col: [[NA, 2], [AZ, 1], [V, 1]], d: [['c', 0, 0, 86, NA], ['p', 'M22 -92 C64 -92 84 -60 72 -28 C52 -50 30 -60 22 -92 Z', V], ['p', 'M-84 40 Q0 2 84 30 L80 48 Q0 18 -78 58 Z', AZ]] },
  { id: 'redbull', nombre: 'Red Bull', rubro: 'bebidas', f: 1, sil: false, col: [[NV, 2], [Y, 1], [R, 1]], d: [FONDO(NV), ['c', 0, -6, 36, Y], ['p', 'M-96 40 L-74 -12 L-48 -24 L-18 -10 L-34 2 L-26 40 Z', R], ['p', 'M96 40 L74 -12 L48 -24 L18 -10 L34 2 L26 40 Z', R], ['r', -90, 56, 180, 14, 6, '#c0c8d2']] },
  { id: 'monster', nombre: 'Monster', rubro: 'bebidas', f: 1, sil: false, col: [[N, 2], ['#7ac142', 1]], d: [FONDO(N), ...[-46, 0, 46].map((x) => ['l', `M${x - 4} -82 L${x - 14} -30 L${x + 2} -18 L${x - 10} 32 L${x + 2} 42 L${x - 6} 86`, 12, '#7ac142'])] },
  { id: 'heineken', nombre: 'Heineken', rubro: 'bebidas', f: 2, sil: false, col: [['#0b6b2f', 2], [R, 1], [B, 1]], d: [FONDO('#0b6b2f'), ['st', 0, -18, 56, 5, R, 0.42], ['e', 0, 58, 80, 22, 0, B]] },
  { id: 'corona', nombre: 'Corona', rubro: 'bebidas', f: 2, col: [[Y, 2], [AZ, 1]], d: [['p', 'M-70 30 L-82 -42 L-40 -6 L0 -62 L40 -6 L82 -42 L70 30 Z', Y], ['c', 0, -66, 10, Y], ['c', -84, -46, 9, Y], ['c', 84, -46, 9, Y], ['r', -72, 30, 144, 22, 6, Y], ['r', -92, 64, 184, 30, 10, AZ]] },
  { id: 'gatorade', nombre: 'Gatorade', rubro: 'bebidas', f: 1, sil: false, col: [[N, 2], [NA, 1]], d: [FONDO(N), ['p', 'M18 -90 L-46 10 L-6 10 L-22 90 L46 -14 L6 -14 Z', NA]] },
  { id: 'sevenup', nombre: '7 Up', rubro: 'bebidas', f: 2, col: [[V, 2], [R, 1], [B, 1]], d: [FONDO(V), ['t', '7', -24, -10, 150, B], ['c', 36, 36, 32, R]] },
  { id: 'starbucks', nombre: 'Starbucks', rubro: 'bebidas', f: 1, col: [[VO, 2], [B, 1]], d: [CIRC(VO), ['ar', 0, 0, 70, 10, B], ['st', 0, 0, 44, 5, B, 0.42]] },
  { id: 'nescafe', nombre: 'Nescafé', rubro: 'bebidas', f: 2, col: [[R, 2], [B, 1]], d: [['l', 'M-30 -58 C-42 -74 -18 -84 -30 -100 M0 -58 C-12 -74 12 -84 0 -100', 6, GR], ['ar', 46, 8, 28, 14, R], ['r', -62, -44, 108, 112, 18, R], ['r', -46, -10, 76, 14, 6, B]] },
  // --- tecnología ---
  { id: 'apple', nombre: 'Apple', rubro: 'tecnologia', f: 1, sinColores: true, col: [[GR, 1], [B, 1]], d: [['p', 'M0 -40 C-26 -58 -80 -55 -80 6 C-80 56 -45 92 -22 88 C-8 85 8 85 22 88 C42 92 62 66 74 38 C50 28 44 -8 64 -26 C52 -44 28 -56 0 -40 Z', '#8e9399'], ['p', 'M2 -50 C0 -76 20 -96 42 -96 C42 -72 26 -52 2 -50 Z', '#8e9399']] },
  { id: 'samsung', nombre: 'Samsung', rubro: 'tecnologia', f: 1, col: [['#1428a0', 2], [B, 1]], d: [['e', 0, 0, 98, 50, -12, '#1428a0'], ['r', -60, -6, 120, 12, 6, B]] },
  { id: 'microsoft', nombre: 'Microsoft', rubro: 'tecnologia', f: 1, sil: false, col: [['#f25022', 1], ['#7fba00', 1], ['#00a4ef', 1], ['#ffb900', 1]], d: [['r', -86, -86, 82, 82, 0, '#f25022'], ['r', 4, -86, 82, 82, 0, '#7fba00'], ['r', -86, 4, 82, 82, 0, '#00a4ef'], ['r', 4, 4, 82, 82, 0, '#ffb900']] },
  { id: 'google', nombre: 'Google', rubro: 'tecnologia', f: 1, sil: false, col: [['#4285f4', 1], ['#ea4335', 1], ['#fbbc05', 1], ['#34a853', 1]], d: [['ar', 0, 0, 66, 30, '#ea4335', 200, 318], ['ar', 0, 0, 66, 30, '#fbbc05', 150, 202], ['ar', 0, 0, 66, 30, '#34a853', 40, 152], ['ar', 0, 0, 66, 30, '#4285f4', 0, 42], ['r', 0, -15, 81, 30, 0, '#4285f4']] },
  { id: 'android', nombre: 'Android', rubro: 'tecnologia', f: 1, col: [['#3ddc84', 2], [B, 1]], d: [['l', 'M-40 -40 L-58 -70 M40 -40 L58 -70', 7, '#3ddc84'], ['p', 'M-74 10 A74 74 0 0 1 74 10 Z', '#3ddc84'], ['c', -30, -22, 9, B], ['c', 30, -22, 9, B], ['r', -74, 22, 148, 64, 16, '#3ddc84']] },
  { id: 'nintendo', nombre: 'Nintendo', rubro: 'tecnologia', f: 1, col: [['#e60012', 1], [N, 1], ['#00b4e6', 1]], d: [['p', 'M-50 -70 L-50 70 L-70 70 C-90 70 -96 56 -96 40 L-96 -40 C-96 -56 -90 -70 -70 -70 Z', '#e60012'], ['p', 'M50 -70 L50 70 L70 70 C90 70 96 56 96 40 L96 -40 C96 -56 90 -70 70 -70 Z', '#00b4e6'], ['r', -46, -70, 92, 140, 4, '#2b2b2b'], ['r', -38, -58, 76, 116, 2, '#5a6470'], ['c', -73, -36, 10, N], ['c', 73, 30, 10, N]] },
  { id: 'playstation', nombre: 'PlayStation', rubro: 'tecnologia', f: 1, col: [['#003791', 2], [B, 1]], d: [['l', 'M-46 -76 L-16 -26 L-76 -26 Z', 9, '#1ec8a5'], ['ar', 46, -46, 28, 9, '#ff4f6d'], ['l', 'M-72 22 L-24 70 M-24 22 L-72 70', 9, '#6ba4ff'], ['rr', 20, 20, 52, 52, 3, 9, '#f39ad9']] },
  { id: 'xbox', nombre: 'Xbox', rubro: 'tecnologia', f: 1, col: [['#107c10', 2], [B, 1]], d: [['c', 0, 0, 88, '#107c10'], ['l', 'M-52 -58 C-12 -22 12 22 52 58 M52 -58 C12 -22 -12 22 -52 58', 18, B]] },
  { id: 'huawei', nombre: 'Huawei', rubro: 'tecnologia', f: 2, sinColores: true, col: [['#cf0a2c', 1]], d: [[-80, -58, -36, -14, 14, 36, 58, 80].map((a) => ['g', a, 0, 60, [['e', 0, -64, 15, 56, 0, '#cf0a2c']]])].flat() },
  { id: 'xiaomi', nombre: 'Xiaomi', rubro: 'tecnologia', f: 2, col: [['#ff6900', 2], [B, 1]], d: [['r', -84, -84, 168, 168, 48, '#ff6900'], ['t', 'mi', 0, 4, 100, B]] },
  { id: 'lg', nombre: 'LG', rubro: 'tecnologia', f: 2, col: [['#a50034', 2], [B, 1]], d: [['c', 0, 0, 88, '#a50034'], ['c', -26, -30, 11, B], ['l', 'M-10 -60 L-10 30 L24 30', 10, B], ['l', 'M54 0 A54 54 0 1 1 20 -50', 10, B]] },
  { id: 'hp', nombre: 'HP', rubro: 'tecnologia', f: 2, col: [['#0096d6', 2], [B, 1]], d: [['c', 0, 0, 88, '#0096d6'], ['t', 'hp', 0, 4, 96, B, -8]] },
  // --- apps ---
  { id: 'whatsapp', nombre: 'WhatsApp', rubro: 'apps', f: 1, col: [['#25d366', 2], [B, 1]], d: [FONDO('#25d366'), ['ar', 0, -6, 60, 11, B], ['p', 'M-48 30 L-64 74 L-18 56 Z', B], ['l', 'M-22 -30 C-30 4 -6 30 26 22', 15, B]] },
  { id: 'facebook', nombre: 'Facebook', rubro: 'apps', f: 1, col: [['#1877f2', 2], [B, 1]], d: [FONDO('#1877f2'), ['t', 'f', 16, 26, 200, B]] },
  { id: 'instagram', nombre: 'Instagram', rubro: 'apps', f: 1, sil: false, col: [['#feda75', 1], ['#fa7e1e', 1], ['#d62976', 1], ['#962fbf', 1]], d: [['rg', -100, -100, 200, 200, 52, ['#feda75', '#fa7e1e', '#d62976', '#962fbf', '#4f5bd5']], ['rr', -62, -62, 124, 124, 36, 12, B], ['ar', 0, 0, 30, 12, B], ['c', 38, -38, 8, B]] },
  { id: 'youtube', nombre: 'YouTube', rubro: 'apps', f: 1, col: [['#ff0000', 2], [B, 1]], d: [['r', -96, -66, 192, 132, 40, '#ff0000'], ['p', 'M-24 -36 L42 0 L-24 36 Z', B]] },
  { id: 'tiktok', nombre: 'TikTok', rubro: 'apps', f: 1, col: [[N, 2], ['#25f4ee', 1], ['#fe2c55', 1]], d: [FONDO(N), ['l', 'M24 -66 L24 26 A30 30 0 1 1 -6 -4 M24 -66 C30 -40 48 -30 66 -30', 20, '#25f4ee'], ['g', 0, 8, 6, [['l', 'M24 -66 L24 26 A30 30 0 1 1 -6 -4 M24 -66 C30 -40 48 -30 66 -30', 20, '#fe2c55']]], ['g', 0, 4, 3, [['l', 'M24 -66 L24 26 A30 30 0 1 1 -6 -4 M24 -66 C30 -40 48 -30 66 -30', 18, B]]]] },
  { id: 'x', nombre: 'X (Twitter)', rubro: 'apps', f: 1, sinColores: true, col: [[N, 1], [B, 1]], d: [FONDO(N), ['l', 'M-56 -62 L56 62', 22, B], ['l', 'M56 -62 L-56 62', 10, B]] },
  { id: 'spotify', nombre: 'Spotify', rubro: 'apps', f: 1, sil: false, col: [['#1db954', 2], [N, 1]], d: [['c', 0, 0, 90, '#1db954'], ['l', 'M-56 -26 Q0 -52 56 -16', 16, N], ['l', 'M-46 8 Q0 -14 46 14', 13, N], ['l', 'M-36 38 Q0 22 36 42', 10, N]] },
  { id: 'netflix', nombre: 'Netflix', rubro: 'apps', f: 1, sil: false, col: [[N, 2], ['#e50914', 1]], d: [FONDO(N), ['p', 'M-42 -78 L-14 -78 L14 28 L14 -78 L42 -78 L42 78 L14 78 L-14 -28 L-14 78 L-42 78 Z', '#e50914']] },
  { id: 'snapchat', nombre: 'Snapchat', rubro: 'apps', f: 1, col: [['#fffc00', 2], [B, 1], [N, 1]], d: [FONDO('#fffc00'), ['pb', 'M0 -66 C36 -66 46 -40 46 -14 L46 4 L62 8 L46 24 C52 44 72 50 72 56 C52 62 40 66 30 76 C14 70 -14 70 -30 76 C-40 66 -52 62 -72 56 C-72 50 -52 44 -46 24 L-62 8 L-46 4 L-46 -14 C-46 -40 -36 -66 0 -66 Z', B, 6, N]] },
  { id: 'telegram', nombre: 'Telegram', rubro: 'apps', f: 2, col: [['#29a9eb', 2], [B, 1]], d: [['c', 0, 0, 90, '#29a9eb'], ['p', 'M-58 2 L52 -44 L32 50 L6 28 L-12 46 L-14 16 L36 -26 L-24 10 Z', B]] },
  { id: 'pinterest', nombre: 'Pinterest', rubro: 'apps', f: 2, col: [['#e60023', 2], [B, 1]], d: [['c', 0, 0, 90, '#e60023'], ['t', 'P', 6, 8, 150, B]] },
  { id: 'amazon', nombre: 'Amazon', rubro: 'apps', f: 1, col: [['#232f3e', 2], ['#ff9900', 1], [B, 1]], d: [FONDO('#232f3e'), ['t', 'a', 0, -18, 120, B], ['l', 'M-64 34 Q0 70 62 34', 12, '#ff9900'], ['p', 'M50 22 L78 30 L60 52 Z', '#ff9900']] },
  { id: 'mercadolibre', nombre: 'Mercado Libre', rubro: 'apps', f: 1, col: [['#ffe600', 2], ['#2d3277', 1], [B, 1]], d: [FONDO('#ffe600'), ['pb', 'M-82 0 C-82 -50 82 -50 82 0 C82 50 -82 50 -82 0 Z', B, 8, '#2d3277'], ['l', 'M-54 4 C-34 -22 -14 12 0 0 C14 -12 34 22 54 -4', 8, '#2d3277']] },
  { id: 'gmail', nombre: 'Gmail', rubro: 'apps', f: 1, col: [['#ea4335', 1], ['#4285f4', 1], ['#34a853', 1], ['#fbbc05', 1]], d: [['r', -84, -60, 168, 120, 14, B], BORDE(), ['l', 'M-74 50 L-74 -40', 20, '#4285f4'], ['l', 'M74 50 L74 -40', 20, '#34a853'], ['l', 'M-74 -40 L0 16 L74 -40', 20, '#ea4335'], ['c', 74, -44, 11, '#fbbc05']] },
  { id: 'chrome', nombre: 'Chrome', rubro: 'apps', f: 1, sil: false, col: [['#db4437', 1], ['#f4c20d', 1], ['#0f9d58', 1], ['#4285f4', 1]], d: [['sec', 0, 0, 90, 210, 330, '#db4437'], ['sec', 0, 0, 90, -30, 90, '#f4c20d'], ['sec', 0, 0, 90, 90, 210, '#0f9d58'], ['c', 0, 0, 42, B], ['c', 0, 0, 33, '#4285f4']] },
  { id: 'zoom', nombre: 'Zoom', rubro: 'apps', f: 2, col: [['#2d8cff', 2], [B, 1]], d: [FONDO('#2d8cff'), ['r', -62, -32, 84, 64, 14, B], ['p', 'M28 -10 L64 -32 L64 32 L28 10 Z', B]] },
  { id: 'waze', nombre: 'Waze', rubro: 'apps', f: 2, col: [['#33ccff', 2], [B, 1], [N, 1]], d: [FONDO('#33ccff'), ['pb', 'M-62 34 C-80 30 -76 6 -66 0 C-66 -44 -30 -66 6 -66 C46 -66 72 -36 72 -2 C72 30 50 48 24 50 L-30 50 C-44 50 -54 44 -62 34 Z', B, 7, N], ['c', -16, -16, 7, N], ['c', 24, -16, 7, N], ['l', 'M-20 8 Q4 26 28 8', 6, N], ['c', -30, 62, 13, N], ['c', 36, 62, 13, N]] },
  { id: 'discord', nombre: 'Discord', rubro: 'apps', f: 2, col: [['#5865f2', 2], [B, 1]], d: [FONDO('#5865f2'), ['p', 'M-60 -40 C-30 -56 30 -56 60 -40 C76 0 70 34 56 50 C40 46 30 40 24 34 C10 40 -10 40 -24 34 C-30 40 -40 46 -56 50 C-70 34 -76 0 -60 -40 Z', B], ['e', -24, 0, 12, 15, 0, '#5865f2'], ['e', 24, 0, 12, 15, 0, '#5865f2']] },
  { id: 'twitch', nombre: 'Twitch', rubro: 'apps', f: 2, col: [['#9146ff', 2], [B, 1]], d: [['p', 'M-66 -82 L72 -82 L72 24 L30 66 L2 66 L-24 92 L-24 66 L-66 66 Z', '#9146ff'], ['r', -44, -60, 96, 100, 0, B], ['r', -10, -40, 14, 44, 0, '#9146ff'], ['r', 24, -40, 14, 44, 0, '#9146ff']] },
  { id: 'duolingo', nombre: 'Duolingo', rubro: 'apps', f: 1, col: [['#58cc02', 2], [B, 1], ['#ffc800', 1]], d: [['p', 'M-62 -38 L-48 -86 L-24 -56 Z', '#58cc02'], ['p', 'M62 -38 L48 -86 L24 -56 Z', '#58cc02'], ['c', 0, 10, 76, '#58cc02'], ['c', -28, -6, 26, B], ['c', 28, -6, 26, B], ['c', -24, -6, 11, N], ['c', 24, -6, 11, N], ['p', 'M-12 22 L12 22 L0 40 Z', '#ffc800']] },
  // --- autos ---
  { id: 'toyota', nombre: 'Toyota', rubro: 'autos', f: 1, col: [['#eb0a1e', 1], [B, 1]], d: [['ea', 0, 0, 92, 62, 0, 12, '#eb0a1e'], ['ea', 0, -8, 28, 52, 0, 10, '#eb0a1e'], ['ea', 0, -30, 62, 22, 0, 10, '#eb0a1e']] },
  { id: 'honda', nombre: 'Honda', rubro: 'autos', f: 1, col: [[R, 1], [B, 1]], d: [['rr', -90, -80, 180, 160, 30, 8, R], ['p', 'M-60 -56 L-38 -56 L-32 -12 L32 -12 L38 -56 L60 -56 L50 56 L32 56 L36 12 L-36 12 L-32 56 L-50 56 Z', R]] },
  { id: 'nissan', nombre: 'Nissan', rubro: 'autos', f: 1, sinColores: true, col: [[GR, 1], [B, 1]], d: [['ar', 0, 0, 76, 12, '#6b7178'], ['r', -100, -22, 200, 44, 6, '#6b7178'], ['r', -84, -10, 168, 20, 4, B]] },
  { id: 'mercedes', nombre: 'Mercedes-Benz', rubro: 'autos', f: 1, sinColores: true, col: [[GR, 1], [B, 1]], d: [['ar', 0, 0, 86, 10, '#6b7178'], ['p', 'M0 -82 L11 -6 L71 41 L0 13 L-71 41 L-11 -6 Z', '#6b7178']] },
  { id: 'bmw', nombre: 'BMW', rubro: 'autos', f: 1, col: [[N, 1], ['#1c69d4', 1], [B, 1]], d: [['c', 0, 0, 94, N], ['c', 0, 0, 62, B], ['sec', 0, 0, 62, -90, 0, '#1c69d4'], ['sec', 0, 0, 62, 90, 180, '#1c69d4'], ['ar', 0, 0, 62, 4, GR]] },
  { id: 'audi', nombre: 'Audi', rubro: 'autos', f: 1, sinColores: true, col: [[GR, 1], [B, 1]], d: [-69, -23, 23, 69].map((x) => ['ar', x, 0, 32, 9, '#6b7178']) },
  { id: 'volkswagen', nombre: 'Volkswagen', rubro: 'autos', f: 1, col: [['#001e50', 2], [B, 1]], d: [['c', 0, 0, 94, '#001e50'], ['ar', 0, 0, 80, 8, B], ['l', 'M-34 -64 L0 2 L34 -64', 9, B], ['l', 'M-72 -26 L-40 62 L0 -4 L40 62 L72 -26', 9, B]] },
  { id: 'chevrolet', nombre: 'Chevrolet', rubro: 'autos', f: 1, col: [[DO, 2], [GR, 1]], d: [['pb', 'M-96 -20 L-34 -20 L-28 -42 L36 -42 L30 -20 L96 -20 L80 20 L30 20 L24 42 L-36 42 L-30 20 L-90 20 Z', DO, 6, '#8a8f96']] },
  { id: 'ford', nombre: 'Ford', rubro: 'autos', f: 1, col: [['#003478', 2], [B, 1]], d: [['e', 0, 0, 98, 58, 0, '#003478'], ['ea', 0, 0, 88, 48, 0, 4, B], ['l', 'M-44 18 C-40 -20 0 -30 20 -24 M-30 0 L14 -4', 8, B]] },
  { id: 'mitsubishi', nombre: 'Mitsubishi', rubro: 'autos', f: 2, col: [[R, 1], [B, 1]], d: [0, 120, 240].map((a) => ['g', a, 0, 8, [['p', 'M0 0 L-25 -42 L0 -84 L25 -42 Z', R]]]) },
  { id: 'hyundai', nombre: 'Hyundai', rubro: 'autos', f: 2, col: [['#002c5f', 1], [B, 1]], d: [['ea', 0, 0, 94, 60, 0, 10, '#002c5f'], ['g', 14, 0, 0, [['p', 'M-46 -40 L-26 -40 L-26 -9 L26 -9 L26 -40 L46 -40 L46 40 L26 40 L26 9 L-26 9 L-26 40 L-46 40 Z', '#002c5f']]]] },
  { id: 'mazda', nombre: 'Mazda', rubro: 'autos', f: 2, sinColores: true, col: [[GR, 1], [B, 1]], d: [['ea', 0, 0, 92, 72, 0, 10, '#6b7178'], ['l', 'M-62 36 C-44 -40 -12 -40 0 22 C12 -40 44 -40 62 36', 10, '#6b7178']] },
  { id: 'ferrari', nombre: 'Ferrari', rubro: 'autos', f: 1, col: [[Y, 2], [N, 1], ['#009246', 1], [R, 1]], d: [['p', 'M-70 -80 L70 -80 L70 20 C70 60 30 80 0 96 C-30 80 -70 60 -70 20 Z', Y], ['r', -70, -80, 47, 18, 0, '#009246'], ['r', -23, -80, 46, 18, 0, B], ['r', 23, -80, 47, 18, 0, R], ['p', 'M-22 66 L-16 22 L-34 4 L-28 -18 L-8 -34 L-2 -54 L10 -44 L14 -20 L28 -6 L22 20 L10 14 L6 40 L12 66 Z', N]] },
  { id: 'subaru', nombre: 'Subaru', rubro: 'autos', f: 2, col: [['#013c74', 2], [B, 1]], d: [['e', 0, 0, 98, 62, 0, '#013c74'], ['st', -40, 8, 24, 4, B, 0.38], ['st', 6, -26, 12, 4, B, 0.38], ['st', 34, -6, 12, 4, B, 0.38], ['st', 62, 12, 12, 4, B, 0.38], ['st', 10, 26, 12, 4, B, 0.38], ['st', 38, 36, 12, 4, B, 0.38]] },
  { id: 'tesla', nombre: 'Tesla', rubro: 'autos', f: 1, col: [['#cc0000', 1], [B, 1]], d: [['p', 'M-76 -70 C-26 -86 26 -86 76 -70 L70 -54 C40 -62 22 -62 12 -60 L12 82 L-12 82 L-12 -60 C-22 -62 -40 -62 -70 -54 Z', '#cc0000']] },
  // --- ropa y tenis ---
  { id: 'nike', nombre: 'Nike', rubro: 'ropa', f: 1, sinColores: true, col: [[N, 1], [B, 1]], d: [['p', 'M-92 18 C-104 56 -62 62 -22 46 L96 -26 L-30 28 C-62 40 -84 40 -92 18 Z', N]] },
  { id: 'adidas', nombre: 'Adidas', rubro: 'ropa', f: 1, sinColores: true, col: [[N, 1], [B, 1]], d: [['p', 'M-100 70 L-80 20 L-48 20 L-66 70 Z', N], ['p', 'M-50 70 L-12 -25 L20 -25 L-16 70 Z', N], ['p', 'M0 70 L56 -70 L88 -70 L34 70 Z', N]] },
  { id: 'puma', nombre: 'Puma', rubro: 'ropa', f: 1, sinColores: true, col: [[N, 1], [B, 1]], d: [['p', 'M-92 44 C-72 32 -52 12 -30 0 C-8 -12 10 -30 30 -42 C44 -52 60 -62 74 -56 L84 -68 L88 -50 C96 -46 96 -34 84 -32 C70 -30 60 -24 50 -14 C40 2 46 22 60 36 L72 62 L58 64 L40 32 C30 22 18 16 0 16 C-20 20 -40 36 -54 52 L-60 72 L-72 70 L-62 46 C-76 46 -86 48 -92 44 Z', N], ['l', 'M-62 46 C-86 54 -98 30 -88 0', 8, N]] },
  { id: 'converse', nombre: 'Converse', rubro: 'ropa', f: 1, col: [[NV, 1], [R, 1], [B, 1]], d: [['c', 0, 0, 92, B], ['ar', 0, 0, 88, 10, NV], ['st', 0, 0, 56, 5, NV, 0.42], ['r', -88, 64, 176, 12, 4, R]] },
  { id: 'levis', nombre: "Levi's", rubro: 'ropa', f: 2, col: [['#c41230', 1], [B, 1]], d: [['p', 'M-92 -50 L92 -50 L82 6 C50 12 22 18 0 36 C-22 18 -50 12 -82 6 Z', '#c41230']] },
  { id: 'vans', nombre: 'Vans', rubro: 'ropa', f: 1, col: [[N, 1], [B, 1], [R, 1]], d: [['ajedrez', -90, -90, 180, 180, 6, N, B], ['r', -100, -24, 200, 48, 8, R]] },
  { id: 'newbalance', nombre: 'New Balance', rubro: 'ropa', f: 2, col: [[R, 1], [B, 1]], d: [['t', 'NB', 0, 4, 130, R, -10], ...[-30, -10, 10, 30].map((y) => ['r', -100, y - 3, 200, 6, 0, B])] },
  { id: 'fila', nombre: 'Fila', rubro: 'ropa', f: 2, col: [[NV, 1], [R, 1], [B, 1]], d: [['r', -84, -84, 168, 168, 8, NV], ['r', -84, -84, 168, 44, 8, R], ['p', 'M-40 66 L-24 -18 L40 -18 L36 2 L-6 2 L-10 22 L28 22 L24 42 L-14 42 L-18 66 Z', B]] },
  // --- tiendas y servicios ---
  { id: 'walmart', nombre: 'Walmart', rubro: 'tiendas', f: 1, col: [['#0071ce', 2], [Y, 1]], d: [FONDO('#0071ce'), ...[0, 60, 120, 180, 240, 300].map((a) => ['g', a, 0, 0, [['e', 0, -44, 12, 30, 0, Y]]])] },
  { id: 'oxxo', nombre: 'OXXO', rubro: 'tiendas', f: 1, col: [[R, 2], [Y, 1], [B, 1]], d: [FONDO(R), ['r', -100, -84, 200, 26, 0, Y], ['r', -100, 58, 200, 26, 0, Y], ['r', -80, -34, 160, 68, 12, B]] },
  { id: 'ikea', nombre: 'IKEA', rubro: 'tiendas', f: 2, sil: false, col: [['#0058a3', 2], ['#ffdb00', 1]], d: [FONDO('#0058a3'), ['e', 0, 0, 86, 46, 0, '#ffdb00']] },
  { id: 'seveneleven', nombre: '7-Eleven', rubro: 'tiendas', f: 2, col: [[NA, 1], ['#008061', 1], [R, 1]], d: [['r', -90, -62, 180, 34, 0, NA], ['r', -90, -17, 180, 34, 0, '#008061'], ['r', -90, 28, 180, 34, 0, R], ['t', '7', 0, 0, 170, B]] },
  { id: 'shell', nombre: 'Shell', rubro: 'tiendas', f: 1, col: [[Y, 2], [R, 1]], d: [['pb', 'M0 80 L-70 30 C-96 -10 -76 -72 0 -82 C76 -72 96 -10 70 30 Z', Y, 9, R], ['l', 'M0 70 L-54 -26 M0 70 L-26 -62 M0 70 L0 -74 M0 70 L26 -62 M0 70 L54 -26', 6, R]] },
  { id: 'mastercard', nombre: 'Mastercard', rubro: 'tiendas', f: 1, sil: false, col: [['#eb001b', 1], ['#ff5f00', 1], ['#f79e1b', 1]], d: [['c', -36, 0, 62, '#eb001b'], ['c', 36, 0, 62, '#f79e1b'], ['lente', -36, 0, 36, 0, 62, '#ff5f00']] },
  { id: 'visa', nombre: 'Visa', rubro: 'tiendas', f: 1, col: [['#1a1f71', 1], [B, 1], ['#f7b600', 1]], d: [['r', -96, -64, 192, 128, 14, B], BORDE(), ['r', -96, -64, 192, 36, 14, '#1a1f71'], ['r', -96, 28, 192, 36, 14, '#f7b600'], ['l', 'M-30 -18 L-6 18 L30 -18', 10, '#1a1f71']] },
  { id: 'paypal', nombre: 'PayPal', rubro: 'tiendas', f: 2, sil: false, col: [['#003087', 1], ['#009cde', 1]], d: [['t', 'P', -12, -4, 180, '#003087', -10], ['t', 'P', 12, 12, 180, '#009cde', -10]] },
  { id: 'dhl', nombre: 'DHL', rubro: 'tiendas', f: 2, col: [['#ffcc00', 2], ['#d40511', 1]], d: [FONDO('#ffcc00'), ...[-36, -12, 12, 36].map((y, i) => ['r', -90 + i * 8, y - 6, 120, 12, 6, '#d40511'])] },
  { id: 'texaco', nombre: 'Texaco', rubro: 'tiendas', f: 2, col: [[R, 2], [B, 1], [V, 1]], d: [['c', 0, 0, 92, R], ['c', 0, 0, 66, B], ['st', 0, 0, 60, 5, R, 0.42], ['t', 'T', 0, 6, 54, V]] }
];

// ---------- colores: dos marcas «se confunden» si cada color de una tiene uno muy parecido en la otra ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const luz = (h) => { const [r, g, b] = rgb(h); return 0.299 * r + 0.587 * g + 0.114 * b; };
const dist = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
const cubre = (a, b) => a.col.every(([c]) => b.col.some(([o]) => dist(c, o) < 0.36));
const parecidos = (a, b) => cubre(a, b) && cubre(b, a);

// ---------- reto ----------
const MODOS = ['completa', 'completa', 'colores', 'silueta', 'tapada'];
const PREGUNTA = { completa: '¿Qué marca es?', colores: '¿Qué marca usa estos colores?', silueta: '¿De qué marca es esta silueta?', tapada: '¿Qué marca se esconde aquí?' };
const NOTA = { completa: '', colores: ' (sus colores)', silueta: ' (silueta)', tapada: ' (tapada)' };

export function crear(nivel, usados, h) {
  const nv = Math.min(4, Math.max(0, nivel)), modo = MODOS[nv];
  const vale = (m) => (modo === 'colores' ? !m.sinColores && m.col.length >= 2 : modo === 'silueta' ? m.sil !== false : true)
    && (nv === 0 ? m.f === 1 : nv === 1 ? m.f === 2 : true)
    && MARCAS.filter((o) => o.rubro === m.rubro && o.id !== m.id && (modo !== 'colores' || !parecidos(o, m))).length >= 2;
  const [m] = porAntiguedad(MARCAS.filter(vale), usados); // si todas las del nivel ya salieron, la más vieja
  // Trampas del mismo rubro; en «solo colores», con colores distintos para que la respuesta sea única
  const trampas = h.mezclar(MARCAS.filter((o) => o.rubro === m.rubro && o.id !== m.id && (modo !== 'colores' || !parecidos(o, m)))).slice(0, 2);
  const opciones = h.mezclar([m, ...trampas]);
  // Tapada: 15 de 25 cuadritos (60 %) tapados, nunca todos los del centro
  let tapa = [];
  if (modo === 'tapada') {
    do { tapa = h.mezclar([...Array(25).keys()]).slice(0, 15).sort((a, b) => a - b); }
    while ([6, 7, 8, 11, 12, 13, 16, 17, 18].every((i) => tapa.includes(i)) || [6, 7, 8, 11, 12, 13, 16, 17, 18].filter((i) => !tapa.includes(i)).length > 5);
  }
  return {
    id: m.id, piensa: [5, 5, 5.5, 6, 6.5][nv],
    pregunta: PREGUNTA[modo], opciones: opciones.map((o) => o.nombre), respuesta: opciones.indexOf(m),
    resp: `${m.nombre}${NOTA[modo]}`,
    datos: { marca: m.id, modo, tapa }
  };
}

// ---------- dibujo ----------
const CACHE = new Map();
const ruta = (d) => { if (!CACHE.has(d)) CACHE.set(d, new Path2D(d)); return CACHE.get(d); };
const rad = (g) => (g * Math.PI) / 180;
function estrella(ctx, x, y, r, n, ri) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * ri : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
// Dibuja una figura; tinta(c) cambia el color (silueta: todo negro menos el blanco)
function figura(ctx, f, tinta, A) {
  const [t, ...a] = f;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
  if (t === 'c') { ctx.beginPath(); ctx.arc(a[0], a[1], a[2], 0, Math.PI * 2); ctx.fillStyle = tinta(a[3]); ctx.fill(); }
  else if (t === 'e') { ctx.beginPath(); ctx.ellipse(a[0], a[1], a[2], a[3], rad(a[4]), 0, Math.PI * 2); ctx.fillStyle = tinta(a[5]); ctx.fill(); }
  else if (t === 'ar' || t === 'ad') {
    ctx.beginPath(); ctx.arc(a[0], a[1], a[2], t === 'ar' && a[5] != null ? rad(a[5]) : 0, t === 'ar' && a[6] != null ? rad(a[6]) : Math.PI * 2);
    ctx.lineWidth = a[3]; ctx.strokeStyle = tinta(a[4]); ctx.lineCap = 'butt'; if (t === 'ad') ctx.setLineDash(a[5]); ctx.stroke(); ctx.setLineDash([]);
  } else if (t === 'ea') { ctx.beginPath(); ctx.ellipse(a[0], a[1], a[2], a[3], rad(a[4]), 0, Math.PI * 2); ctx.lineWidth = a[5]; ctx.strokeStyle = tinta(a[6]); ctx.stroke(); }
  else if (t === 'r') { ctx.beginPath(); ctx.roundRect(a[0], a[1], a[2], a[3], a[4]); ctx.fillStyle = tinta(a[5]); ctx.fill(); }
  else if (t === 'rr') { ctx.beginPath(); ctx.roundRect(a[0], a[1], a[2], a[3], a[4]); ctx.lineWidth = a[5]; ctx.strokeStyle = tinta(a[6]); ctx.stroke(); }
  else if (t === 'rg') {
    const g = ctx.createLinearGradient(a[0], a[1] + a[3], a[0] + a[2], a[1]);
    a[5].forEach((c, i) => g.addColorStop(i / (a[5].length - 1), tinta(c)));
    ctx.beginPath(); ctx.roundRect(a[0], a[1], a[2], a[3], a[4]); ctx.fillStyle = g; ctx.fill();
  } else if (t === 'p') { ctx.fillStyle = tinta(a[1]); ctx.fill(ruta(a[0])); }
  else if (t === 'pb') { ctx.fillStyle = tinta(a[1]); ctx.fill(ruta(a[0])); ctx.lineWidth = a[2]; ctx.strokeStyle = tinta(a[3]); ctx.stroke(ruta(a[0])); }
  else if (t === 'l') { ctx.lineWidth = a[1]; ctx.strokeStyle = tinta(a[2]); ctx.stroke(ruta(a[0])); }
  else if (t === 't') {
    ctx.save(); ctx.translate(a[1], a[2]); ctx.rotate(rad(a[5] || 0));
    ctx.font = A.font(400, a[3], A.BLACK); ctx.fillStyle = tinta(a[4]); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(a[0], 0, a[3] * 0.06);
    ctx.restore();
  } else if (t === 'st') { estrella(ctx, a[0], a[1], a[2], a[3], a[5] ?? 0.45); ctx.fillStyle = tinta(a[4]); ctx.fill(); }
  else if (t === 'sec') { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.arc(a[0], a[1], a[2], rad(a[3]), rad(a[4])); ctx.closePath(); ctx.fillStyle = tinta(a[5]); ctx.fill(); }
  else if (t === 'lente') {
    ctx.save(); ctx.beginPath(); ctx.arc(a[0], a[1], a[4], 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.arc(a[2], a[3], a[4], 0, Math.PI * 2); ctx.fillStyle = tinta(a[5]); ctx.fill(); ctx.restore();
  } else if (t === 'rayas') {
    ctx.save(); ctx.clip(ruta(a[0])); const w = 200 / a[1];
    for (let i = 0; i < a[1]; i++) { ctx.fillStyle = tinta(i % 2 ? a[3] : a[2]); ctx.fillRect(-100 + i * w, -100, w + 0.5, 200); }
    ctx.restore();
  } else if (t === 'ajedrez') {
    const w = a[2] / a[4], h = a[3] / a[4];
    for (let i = 0; i < a[4]; i++) for (let j = 0; j < a[4]; j++) { ctx.fillStyle = tinta((i + j) % 2 ? a[6] : a[5]); ctx.fillRect(a[0] + i * w, a[1] + j * h, w + 0.5, h + 0.5); }
  } else if (t === 'g') {
    ctx.save(); ctx.translate(a[1], a[2]); ctx.rotate(rad(a[0])); for (const g of a[3]) figura(ctx, g, tinta, A); ctx.restore();
  }
}

const CX = 540, CY = 690, LADO = 440;   // la tarjeta de la pista
export function pista(ctx, m, modo, A, { cx = CX, cy = CY, lado = LADO } = {}) {
  const x0 = cx - lado / 2, y0 = cy - lado / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  A.caja(ctx, x0, y0, lado, lado, 44, modo === 'silueta' ? '#d5d9e0' : '#ffffff', null);
  ctx.restore();
  if (modo === 'colores') {
    // Franjas verticales con los colores de la marca (proporcionales al peso)
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0 + 18, y0 + 18, lado - 36, lado - 36, 30); ctx.clip();
    const tot = m.col.reduce((s, [, w]) => s + w, 0); let x = x0 + 18;
    for (const [c, w] of m.col) { const ancho = ((lado - 36) * w) / tot; ctx.fillStyle = c; ctx.fillRect(x, y0, ancho + 1, lado); x += ancho; }
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(x0 + 18, y0 + 18, lado - 36, lado - 36, 30); ctx.lineWidth = 3; ctx.strokeStyle = '#c9ced6'; ctx.stroke();
    return;
  }
  const tinta = modo === 'silueta' ? (c) => (luz(c) > 0.7 ? '#ffffff' : '#111111') : (c) => c;
  ctx.save(); ctx.translate(cx, cy); const k = (lado - 50) / 200; ctx.scale(k, k);
  for (const f of m.d) figura(ctx, f, tinta, A);
  ctx.restore();
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, back, ease, alfa, escala, fit, bloque } = A, d = e.datos, m = MARCAS.find((x) => x.id === d.marca);
  const revela = lt >= e.piensa && !e.ocultar, rt = lt - e.piensa;
  alfa(ctx, ease(lt / 0.3));
  bloque(ctx, fit(ctx, e.pregunta, W - 140, 90, { from: 56, to: 40, peso: 700 }), W / 2, 380, 90);
  alfa(ctx, 1);
  const s = back((lt - 0.05) / 0.4);
  if (s > 0.01) escala(ctx, s, CX, CY, () => {
    // Al revelar (modo normal), la pista completa aparece encima de la de colores o de la silueta
    if (revela && d.modo !== 'completa' && d.modo !== 'tapada') {
      const f = ease(rt / 0.35);
      pista(ctx, m, d.modo, A); alfa(ctx, f); pista(ctx, m, 'completa', A); alfa(ctx, 1);
    } else pista(ctx, m, d.modo === 'tapada' ? 'completa' : d.modo, A);
    if (d.modo === 'tapada') {
      // Cuadritos que tapan el 60 %; al revelar se van uno tras otro
      const lado = LADO - 36, c = lado / 5, x0 = CX - lado / 2, y0 = CY - lado / 2;
      ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, lado, lado, 30); ctx.clip();
      d.tapa.forEach((i, k) => {
        const q = revela ? 1 - ease((rt - k * 0.03) / 0.25) : 1; if (q <= 0.01) return;
        const x = x0 + (i % 5) * c, y = y0 + Math.floor(i / 5) * c;
        escala(ctx, q, x + c / 2, y + c / 2, () => {
          A.caja(ctx, x + 2, y + 2, c - 4, c - 4, 10, e.tema.b, 'rgba(255,255,255,0.18)', 3);
          ctx.font = font(400, c * 0.42, A.BLACK); ctx.fillStyle = e.tema.acento; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x + c / 2, y + c / 2 + 3);
        });
      });
      ctx.restore();
    }
  });
  A.botones(ctx, e, lt, 950, { alto: 100, sep: 107 });
}
