// Poses, ciclos y expresiones del personaje articulado (scripts/lib/motor2d/personaje.mjs).
// Unidades: un adulto mide ~187 u (cadera a 96 u del suelo). Ángulos en grados, vistos con el personaje mirando a la
// derecha (+x); si mira a la izquierda, el dibujo se refleja entero.
//   giro      0 = de frente … 1 = de perfil (los rasgos de la cara y el ancho del cuerpo se acomodan)
//   torso     inclinación del tronco (+ hacia delante) · cabeza: inclinación de la cabeza (+ hacia delante/abajo)
//   bN / bF   brazo cercano / lejano: [hombro, codo] en grados (0 = colgando, + hacia delante)
//             o { ik: [x, y] } = dónde va la mano, en unidades respecto del cuello y del tronco (y < 0 hacia arriba)
//   pN / pF   pierna cercana / lejana: [cadera, rodilla] (cadera + hacia delante; rodilla + dobla la pierna hacia atrás)
//   manoN / manoF: 'abierta' | 'puño' | 'señala' | 'agarra'
//   objeto    lo que tiene en la mano cercana: 'linterna' | 'telefono' | 'carta' | 'vela' | 'taza' | 'llave' (o el guion lo pone)
//   salto     unidades que sube el cuerpo (saltos, sobresaltos)
// Un ciclo es una función de la fase (0–1 por paso doble) que devuelve una pose; «ritmo» = ciclos por segundo.

const P = (o) => ({ giro: 0.25, torso: 0, cabeza: 0, bN: [6, 8], bF: [-4, 10], pN: [2, 2], pF: [-3, 3], manoN: 'abierta', manoF: 'abierta', salto: 0, ...o });

export const POSES = {
  de_pie: P({}),
  de_perfil: P({ giro: 0.8, bN: [4, 10], bF: [-4, 12] }),
  brazos_cruzados: P({ bN: { ik: [-4, 30] }, bF: { ik: [6, 27] }, manoN: 'puño', manoF: 'puño', cabeza: -2 }),
  abrazarse: P({ torso: 4, cabeza: 6, bN: { ik: [-9, 22] }, bF: { ik: [9, 20] }, manoN: 'agarra', manoF: 'agarra', pN: [3, 4], pF: [-1, 4] }),
  manos_bolsillos: P({ bN: { ik: [9, 52] }, bF: { ik: [-7, 52] }, manoN: 'puño', manoF: 'puño' }),
  señalar: P({ giro: 0.55, torso: 3, bN: [92, 4], manoN: 'señala', bF: [-6, 14], pN: [10, 4], pF: [-8, 2] }),
  señalar_arriba: P({ giro: 0.45, cabeza: -14, bN: [150, 6], manoN: 'señala', bF: [-4, 12] }),
  manos_cara: P({ giro: 0.15, torso: 6, cabeza: 8, bN: { ik: [7, -13] }, bF: { ik: [-4, -13] }, pN: [4, 6], pF: [-2, 6] }),
  boca_tapada: P({ giro: 0.3, torso: -3, cabeza: -3, bN: { ik: [8, -9] }, bF: [-8, 18], manoN: 'abierta' }),
  asustado: P({ giro: 0.35, torso: -10, cabeza: -6, bN: { ik: [30, -6] }, bF: { ik: [22, 4] }, pN: [18, 8], pF: [-14, 4], salto: 0 }),
  retroceder: P({ giro: 0.45, torso: -14, cabeza: -8, bN: { ik: [34, 2] }, bF: { ik: [18, 12] }, pN: [24, 4], pF: [-20, 16] }),
  encogido: P({ giro: 0.3, torso: 14, cabeza: 14, bN: { ik: [4, -10] }, bF: { ik: [-2, -10] }, pN: [34, 70], pF: [26, 72], manoN: 'puño', manoF: 'puño' }),
  pensar: P({ giro: 0.3, cabeza: 5, bN: { ik: [2, 28] }, bF: { ik: [5, -4] }, manoN: 'agarra', manoF: 'puño' }),
  telefono: P({ giro: 0.55, cabeza: 4, bN: { ik: [-7, -16] }, manoN: 'agarra', objeto: 'telefono', bF: [-4, 20] }),
  telefono_miedo: P({ giro: 0.45, torso: -4, cabeza: -2, bN: { ik: [-7, -16] }, manoN: 'agarra', objeto: 'telefono', bF: { ik: [10, 26] }, manoF: 'puño' }),
  bajar_telefono: P({ giro: 0.4, torso: -6, cabeza: -4, bN: { ik: [20, 14] }, manoN: 'agarra', objeto: 'telefono', bF: { ik: [12, 30] } }),
  laptop: P({ giro: 0.4, torso: 10, cabeza: 10, bN: { ik: [30, 34] }, bF: { ik: [26, 36] }, manoN: 'abierta', manoF: 'abierta' }),
  instalar: P({ giro: 0.75, cabeza: -10, bN: { ik: [26, -18] }, bF: { ik: [20, -14] }, manoN: 'agarra', manoF: 'agarra' }),
  abrir_cajon: P({ giro: 0.75, torso: 22, cabeza: 14, bN: { ik: [30, 44] }, manoN: 'agarra', bF: [-6, 16], pN: [6, 6], pF: [-6, 4] }),
  mirar_telefono: P({ giro: 0.35, cabeza: 16, bN: { ik: [20, 10] }, bF: { ik: [12, 24] }, manoN: 'agarra', objeto: 'telefono' }),
  leer: P({ giro: 0.3, cabeza: 16, bN: { ik: [24, 18] }, bF: { ik: [18, 22] }, manoN: 'agarra', manoF: 'agarra', objeto: 'carta' }),
  linterna: P({ giro: 0.7, torso: 4, bN: { ik: [25, 15] }, manoN: 'agarra', objeto: 'linterna', bF: [-10, 30], pN: [6, 4], pF: [-6, 4] }),
  linterna_arriba: P({ giro: 0.6, cabeza: -10, bN: { ik: [24, -2] }, manoN: 'agarra', objeto: 'linterna', bF: [-8, 24] }),
  tocar_puerta: P({ giro: 0.85, torso: 2, bN: [70, 70], manoN: 'puño', bF: [-4, 14] }),
  abrir_puerta: P({ giro: 0.8, torso: 6, bN: [72, 10], manoN: 'agarra', bF: [-8, 16], pN: [12, 6], pF: [-8, 2] }),
  mirar_ventana: P({ giro: 0.9, cabeza: -4, bN: [96, 40], manoN: 'abierta', bF: [-6, 16] }),
  escuchar: P({ giro: 0.7, torso: 8, cabeza: 10, bN: { ik: [-4, -20] }, bF: [-8, 14], pN: [8, 8], pF: [-6, 4] }),
  alcanzar: P({ giro: 0.65, torso: 2, cabeza: -10, bN: [140, 8], manoN: 'abierta', bF: [-6, 10] }),
  agacharse: P({ giro: 0.6, torso: 28, cabeza: 0, bN: [40, 30], bF: [20, 40], pN: [80, 120], pF: [50, 110] }),
  de_rodillas: P({ giro: 0.4, torso: 6, cabeza: 12, bN: { ik: [6, -12] }, bF: { ik: [-2, -12] }, pN: [8, 96], pF: [0, 92] }),
  sentado: P({ giro: 0.55, bN: [30, 40], bF: [24, 44], pN: [86, 86], pF: [82, 82] }),
  sentado_brazos: P({ giro: 0.5, torso: -4, bN: { ik: [14, 40] }, bF: { ik: [10, 40] }, pN: [86, 86], pF: [82, 82] }),
  sentado_miedo: P({ giro: 0.4, torso: -8, cabeza: -6, bN: { ik: [24, -4] }, bF: { ik: [18, 6] }, pN: [70, 80], pF: [86, 90] }),
  acostado_despierta: P({ giro: 0.5, torso: -2, cabeza: -4, bN: { ik: [10, 12] }, bF: { ik: [4, 16] }, pN: [86, 86], pF: [82, 82] }),
  esconderse: P({ giro: 0.75, torso: 22, cabeza: 8, bN: { ik: [16, 4] }, bF: { ik: [10, 8] }, pN: [70, 110], pF: [50, 100] }),
  grito: P({ giro: 0.2, torso: -8, cabeza: -12, bN: { ik: [11, -20] }, bF: { ik: [-8, -20] }, manoN: 'abierta', manoF: 'abierta' }),
  caer: P({ giro: 0.5, torso: -30, cabeza: -18, bN: [150, 10], bF: [120, 20], pN: [40, 10], pF: [10, 30] }),
  sostener: P({ giro: 0.35, bN: { ik: [26, 20] }, bF: { ik: [22, 24] }, manoN: 'agarra', manoF: 'agarra' }),
  saludar: P({ giro: 0.3, bN: [150, 30], manoN: 'abierta' }),
  encoger_hombros: P({ giro: 0.2, cabeza: 4, bN: { ik: [22, 18] }, bF: { ik: [-14, 20] }, manoN: 'abierta', manoF: 'abierta' }),
  escribir_vidrio: P({ giro: 0.6, torso: 4, cabeza: -2, bN: { ik: [30, -10] }, manoN: 'señala', bF: [-4, 14] }),
  tocar_vidrio: P({ giro: 0.5, torso: 2, bN: { ik: [30, -4] }, manoN: 'abierta', bF: { ik: [24, 0] }, manoF: 'abierta' }),
  cargar: P({ giro: 0.55, torso: -6, cabeza: -2, bN: { ik: [24, 26] }, bF: { ik: [20, 18] }, manoN: 'agarra', manoF: 'agarra', pN: [8, 6], pF: [-6, 4] }),
  abrazar: P({ giro: 0.55, torso: 6, cabeza: 8, bN: { ik: [28, 12] }, bF: { ik: [24, 16] }, manoN: 'agarra', manoF: 'agarra' }),
  sujetar: P({ giro: 0.75, torso: 16, cabeza: 4, bN: { ik: [34, 16] }, bF: { ik: [30, 26] }, manoN: 'agarra', manoF: 'agarra', pN: [22, 10], pF: [-18, 8] }),
  subir: P({ giro: 0.5, torso: -4, cabeza: -18, bN: { ik: [10, -42] }, bF: { ik: [4, -36] }, manoN: 'agarra', manoF: 'agarra', pN: [30, 40], pF: [-4, 6] }),
  echar: P({ giro: 0.7, torso: 26, cabeza: 16, bN: { ik: [30, 36] }, bF: { ik: [24, 30] }, manoN: 'agarra', manoF: 'agarra', pN: [8, 8], pF: [-8, 6] }),
  girar_perilla: P({ giro: 0.7, torso: 8, cabeza: 6, bN: { ik: [30, 8] }, manoN: 'agarra', bF: [-6, 14] }),
  de_espaldas: P({ giro: 0.05, bN: [4, 8], bF: [-4, 8] }),
  // Comedia (tipo «sketch»): gestos anchos que se leen en el celular
  manos_cintura: P({ giro: 0.15, torso: -3, cabeza: -2, bN: { ik: [13, 44], codo: -1 }, bF: { ik: [-13, 44], codo: 1 }, manoN: 'puño', manoF: 'puño', pN: [8, 2], pF: [-8, 2] }),
  brazos_abiertos: P({ giro: 0.12, torso: -5, cabeza: -5, bN: { ik: [40, 14] }, bF: { ik: [-38, 14] }, pN: [8, 2], pF: [-8, 2] }),
  a_mi_que: P({ giro: 0.1, cabeza: 9, bN: { ik: [33, 5] }, bF: { ik: [-32, 5] }, pN: [4, 2], pF: [-4, 2] }),
  rogar: P({ giro: 0.4, torso: 10, cabeza: -5, bN: { ik: [19, 14] }, bF: { ik: [16, 15] }, manoN: 'agarra', manoF: 'agarra', pN: [12, 18], pF: [-6, 16] }),
  palma_frente: P({ giro: 0.2, torso: 6, cabeza: 14, bN: { ik: [9, -26] }, bF: { ik: [-10, 40] }, manoN: 'abierta', manoF: 'puño' }),
  rascarse: P({ giro: 0.2, cabeza: 8, bN: { ik: [18, -31] }, bF: [-4, 12], manoN: 'agarra' }),
  al_oido: P({ giro: 0.12, cabeza: 3, bN: { ik: [22, -13] }, manoN: 'agarra', objeto: 'telefono', bF: [-6, 14] }),
  al_oido_reclamo: P({ giro: 0.12, torso: -4, cabeza: -3, bN: { ik: [22, -13] }, manoN: 'agarra', objeto: 'telefono', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño', pN: [8, 2], pF: [-8, 2] }),
  mostrar: P({ giro: 0.3, torso: -2, cabeza: -2, bN: { ik: [30, 8] }, manoN: 'agarra', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño' }),
  revisar: P({ giro: 0.3, cabeza: 12, bN: { ik: [18, 24] }, manoN: 'agarra', bF: { ik: [8, 28] }, manoF: 'señala' }),
  dedo_arriba: P({ giro: 0.2, torso: -3, cabeza: -4, bN: { ik: [25, -16] }, manoN: 'señala', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño' }),
  puntillas: P({ giro: 0.8, torso: 12, cabeza: -8, bN: { ik: [18, 6] }, bF: { ik: [10, 8] }, manoN: 'abierta', manoF: 'abierta', pN: [34, 52], pF: [-6, 14] }),
  pecho: P({ giro: 0.15, torso: -4, cabeza: -5, bN: { ik: [2, 16] }, manoN: 'abierta', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño' }),
  secreto: P({ giro: 0.1, torso: 7, cabeza: 6, bN: { ik: [18, -4] }, manoN: 'abierta', bF: [-6, 16] }),
  de_la_barra: P({ giro: 0.3, bN: [165, 12], manoN: 'agarra', bF: [-4, 14], pN: [8, 2], pF: [-8, 2] }),
  de_la_barra_grito: P({ giro: 0.15, torso: -4, cabeza: -5, bN: [165, 12], manoN: 'agarra', bF: { ik: [-13, -4] }, manoF: 'abierta', pN: [8, 2], pF: [-8, 2] }),
  apretado: P({ giro: 0.1, torso: 3, cabeza: 6, bN: { ik: [9, 26] }, bF: { ik: [-9, 26] }, manoN: 'puño', manoF: 'puño' }),
  desmayo: P({ giro: 0.3, torso: -62, cabeza: -14, bN: [120, 14], bF: [70, 14], pN: [58, 40], pF: [44, 40] }),
  // Recostado en la cama, con las rodillas arriba (el actor lleva «y» = la altura del colchón)
  recostado: P({ giro: 0.3, torso: -56, cabeza: 44, bN: { ik: [18, 32] }, bF: { ik: [4, 30] }, pN: [112, 94], pF: [106, 92] }),
  recostado_telefono: P({ giro: 0.12, torso: -56, cabeza: 45, bN: { ik: [35, 3] }, manoN: 'agarra', objeto: 'telefono', bF: { ik: [4, 30] }, pN: [112, 94], pF: [106, 92] }),
  recostado_ronca: P({ giro: 0.2, torso: -64, cabeza: 26, bN: { ik: [16, 34] }, bF: { ik: [-8, 20] }, pN: [112, 94], pF: [106, 92] }),
  recostado_brinco: P({ giro: 0.15, torso: -34, cabeza: 26, bN: { ik: [32, 2] }, bF: { ik: [-22, -14] }, pN: [112, 94], pF: [106, 92] }),
  recostado_cobija: P({ giro: 0.1, torso: -52, cabeza: 42, bN: { ik: [20, 2] }, bF: { ik: [2, 8] }, manoN: 'agarra', manoF: 'agarra', pN: [112, 94], pF: [106, 92] })
};

// Cualquier pose se puede hacer sentado (el actor o la acción llevan «sentado»: true): se cambian solo las piernas.

// Ciclos (fase 0–1 = dos pasos). Los pies tocan el suelo solos: la cadera se calcula para que el pie más bajo toque.
const sin = (f) => Math.sin(f * Math.PI * 2), cos = (f) => Math.cos(f * Math.PI * 2);
export const CICLOS = {
  caminar: { ritmo: 0.95, pose: (f) => P({ giro: 0.8, torso: 3, cabeza: 1 + 1.5 * sin(f * 2), bN: [-18 * sin(f), 12 + 6 * Math.max(0, -sin(f))], bF: [18 * sin(f), 14 + 6 * Math.max(0, sin(f))],
    pN: [24 * sin(f), 6 + 34 * Math.max(0, cos(f + 0.1))], pF: [-24 * sin(f), 6 + 34 * Math.max(0, -cos(f + 0.1))] }) },
  caminar_lento: { ritmo: 0.6, pose: (f) => P({ giro: 0.8, torso: 6, cabeza: 6, bN: [-8 * sin(f) + 4, 24], bF: [8 * sin(f), 26],
    pN: [18 * sin(f), 6 + 26 * Math.max(0, cos(f + 0.1))], pF: [-18 * sin(f), 6 + 26 * Math.max(0, -cos(f + 0.1))] }) },
  caminar_linterna: { ritmo: 0.6, pose: (f) => P({ giro: 0.8, torso: 6, cabeza: 2, bN: { ik: [25 + sin(f * 2), 15 + sin(f * 2) * 1.5] }, manoN: 'agarra', objeto: 'linterna', bF: [8 * sin(f), 30],
    pN: [18 * sin(f), 6 + 26 * Math.max(0, cos(f + 0.1))], pF: [-18 * sin(f), 6 + 26 * Math.max(0, -cos(f + 0.1))] }) },
  correr: { ritmo: 1.5, pose: (f) => P({ giro: 0.85, torso: 14, cabeza: -4, bN: [-48 * sin(f), 80], bF: [48 * sin(f), 80], manoN: 'puño', manoF: 'puño',
    pN: [44 * sin(f), 20 + 70 * Math.max(0, cos(f + 0.12))], pF: [-44 * sin(f), 20 + 70 * Math.max(0, -cos(f + 0.12))], salto: 6 * Math.abs(sin(f * 2)) }) },
  escribir: { ritmo: 2.2, pose: (f) => P({ giro: 0.5, torso: 12, cabeza: 14, bN: { ik: [34 + 2 * sin(f), 40 - 3 * Math.max(0, sin(f))] }, bF: { ik: [28 - 2 * sin(f), 42 - 3 * Math.max(0, -sin(f))] },
    pN: [86, 86], pF: [82, 82] }) },
  tocar_puerta: { ritmo: 1.6, pose: (f) => P({ giro: 0.85, torso: 2, bN: [70 + 12 * Math.max(0, sin(f)), 70 - 20 * Math.max(0, sin(f))], manoN: 'puño', bF: [-4, 14] }) },
  temblar: { ritmo: 9, pose: (f) => P({ giro: 0.3, torso: 4 + sin(f) * 1.2, cabeza: 6 + cos(f) * 1.5, bN: { ik: [-9 + sin(f) * 0.8, 22] }, bF: { ik: [9, 20 + cos(f)] }, manoN: 'agarra', manoF: 'agarra' }) },
  respirar_agitado: { ritmo: 1.6, pose: (f) => P({ giro: 0.4, torso: 10 + 4 * sin(f), cabeza: 4 + 3 * sin(f), bN: { ik: [16, 44] }, bF: { ik: [10, 46] }, pN: [10, 6], pF: [-8, 6] }) },
  escribir_vidrio: { ritmo: 0.9, pose: (f) => P({ giro: 0.6, torso: 4, cabeza: -2, bN: { ik: [30 + 3 * sin(f), -10 + 5 * cos(f)] }, manoN: 'señala', bF: [-4, 14] }) },
  forcejear: { ritmo: 1.8, pose: (f) => P({ giro: 0.7, torso: 12 + 5 * sin(f), cabeza: 4, bN: { ik: [32 + 4 * sin(f), 14 + 3 * cos(f)] }, bF: { ik: [28 - 4 * sin(f), 22] }, manoN: 'agarra', manoF: 'agarra', pN: [20 + 6 * sin(f), 10], pF: [-16, 8] }) },
  // Comedia
  reclamar: { ritmo: 2.6, pose: (f) => P({ giro: 0.45, torso: 6 + 2 * sin(f), cabeza: 3 + 2 * cos(f), bN: { ik: [31 + 2 * sin(f), 1 - 6 * Math.max(0, sin(f))] }, manoN: 'señala', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño', pN: [10, 2], pF: [-8, 2] }) },
  gesticular: { ritmo: 1.3, pose: (f) => P({ giro: 0.25, torso: 1 + 2 * sin(f), cabeza: 2 * cos(f), bN: { ik: [26 + 5 * sin(f), 16 - 6 * cos(f)] }, bF: { ik: [-22 - 3 * cos(f), 22 - 5 * sin(f)] }, pN: [4, 2], pF: [-5, 2] }) },
  negar: { ritmo: 1.9, pose: (f) => P({ giro: 0.22 + 0.2 * sin(f), cabeza: 2, bN: { ik: [26 + 5 * sin(f), -2] }, manoN: 'señala', bF: { ik: [-13, 44], codo: 1 }, manoF: 'puño' }) },
  llamar_gente: { ritmo: 1.6, pose: (f) => P({ giro: 0.4, torso: 4, cabeza: -4, bN: { ik: [34 - 7 * sin(f), -10 + 9 * cos(f)] }, manoN: 'abierta', bF: { ik: [-12, -6] }, manoF: 'abierta', pN: [8, 2], pF: [-8, 2] }) },
  de_puntillas: { ritmo: 0.85, pose: (f) => P({ giro: 0.85, torso: 14, cabeza: -10, bN: { ik: [20 + 3 * sin(f), 2 - 3 * cos(f)] }, bF: { ik: [12 - 3 * sin(f), 4 + 3 * cos(f)] }, pN: [26 * sin(f) + 8, 14 + 52 * Math.max(0, cos(f + 0.1))], pF: [-26 * sin(f) + 8, 14 + 52 * Math.max(0, -cos(f + 0.1))] }) },
  buscar: { ritmo: 0.25, pose: (f) => P({ giro: 0.45 + 0.4 * sin(f), cabeza: -4 + 6 * cos(f), bN: [10, 20], bF: [-4, 20] }) }
};

export const POSES_TODAS = [...Object.keys(POSES), ...Object.keys(CICLOS)];

// Expresiones: cejas (interior/exterior: + sube), párpado superior (0 normal, 1 cerrado, < 0 muy abierto),
// párpado inferior (+ entrecierra), pupila (tamaño), boca (curva: + sonrisa), abre (boca abierta en reposo), palidez, asim (una ceja arriba)
const E = (o) => ({ cejaIn: 0, cejaOut: 0, parpado: 0.14, inferior: 0, pupila: 1, boca: 0, abre: 0, palidez: 0, asim: 0, ojo: 0, ladeada: 0, dientes: 0, rubor: 0, guino: 0, sudor: false, lagrima: false, ...o });
export const EXPRESIONES = {
  neutral: E({}),
  serio: E({ cejaIn: -0.3, parpado: 0.25, boca: -0.15 }),
  miedo: E({ cejaIn: 0.95, cejaOut: 0.1, parpado: -0.2, inferior: 0.05, pupila: 0.72, boca: -0.45, abre: 0.22, palidez: 0.22 }),
  terror: E({ cejaIn: 1, cejaOut: 0.55, parpado: -0.35, pupila: 0.55, boca: -0.55, abre: 0.75, palidez: 0.38, sudor: true }),
  sorpresa: E({ cejaIn: 0.85, cejaOut: 0.8, parpado: -0.28, pupila: 0.85, abre: 0.5 }),
  triste: E({ cejaIn: 0.75, cejaOut: -0.45, parpado: 0.38, boca: -0.7, palidez: 0.08 }),
  llanto: E({ cejaIn: 0.9, cejaOut: -0.5, parpado: 0.5, inferior: 0.3, boca: -0.85, abre: 0.25, lagrima: true }),
  enojo: E({ cejaIn: -0.95, cejaOut: 0.35, parpado: 0.3, inferior: 0.25, boca: -0.55 }),
  sospecha: E({ cejaIn: -0.45, cejaOut: 0, parpado: 0.48, inferior: 0.32, boca: -0.25, asim: 0.6 }),
  alivio: E({ cejaIn: 0.35, cejaOut: -0.25, parpado: 0.42, boca: 0.4 }),
  sonrisa: E({ cejaIn: 0.15, parpado: 0.2, inferior: 0.28, boca: 0.9 }),
  sonrisa_rara: E({ cejaIn: -0.2, cejaOut: 0.2, parpado: 0.35, inferior: 0.2, boca: 0.7, asim: 0.4, pupila: 0.6 }),
  pensativo: E({ cejaIn: 0.3, cejaOut: -0.1, parpado: 0.32, boca: -0.12, asim: 0.35 }),
  decidido: E({ cejaIn: -0.55, cejaOut: -0.1, parpado: 0.24, boca: -0.18 }),
  cansado: E({ cejaIn: 0.2, cejaOut: -0.3, parpado: 0.55, boca: -0.2 }),
  dormido: E({ parpado: 1, boca: 0 }),
  confundido: E({ cejaIn: 0.55, cejaOut: -0.15, asim: 0.55, parpado: 0.12, boca: -0.12 }),
  angustiado: E({ cejaIn: 1, cejaOut: -0.4, parpado: 0.05, boca: -0.45, abre: 0.15 }),
  inexpresivo: E({ cejaIn: 0, cejaOut: 0, parpado: 0.1, boca: 0 }),
  // Comedia (los campos ojo, ladeada, dientes, rubor y guino solo se ven en la cara cómica)
  culpa: E({ cejaIn: 0.95, cejaOut: 0.1, parpado: 0, pupila: 0.7, boca: 0.15, dientes: 1, ojo: 0.12, sudor: true }),
  descaro: E({ cejaIn: 0.1, cejaOut: 0.35, asim: 0.7, parpado: 0.4, boca: 0.75, ladeada: 0.7 }),
  reclamo: E({ cejaIn: -1, cejaOut: 0.5, parpado: 0.12, boca: -0.7, abre: 0.12, ojo: 0.1, rubor: 0.55 }),
  furia: E({ cejaIn: -1.15, cejaOut: 0.7, parpado: 0.2, inferior: 0.2, pupila: 0.6, boca: -0.8, dientes: 1, rubor: 1 }),
  asombro: E({ cejaIn: 1.1, cejaOut: 1.1, parpado: 0, pupila: 0.45, abre: 0.85, ojo: 0.32 }),
  incredulo: E({ cejaIn: -0.1, cejaOut: -0.1, asim: 0.9, parpado: 0.46, inferior: 0.12, boca: -0.25 }),
  seco: E({ cejaIn: -0.05, cejaOut: -0.05, parpado: 0.5, boca: -0.04 }),
  picaro: E({ cejaIn: 0.2, cejaOut: 0.6, asim: 0.5, parpado: 0.32, inferior: 0.25, boca: 0.95, ladeada: 0.35, rubor: 0.25 }),
  guino: E({ cejaIn: 0.2, cejaOut: 0.4, parpado: 0.1, guino: 1, boca: 0.9, ladeada: 0.5 }),
  inocente: E({ cejaIn: 0.8, cejaOut: 0.5, parpado: 0, boca: 0.5, ojo: 0.15, rubor: 0.4 }),
  susto: E({ cejaIn: 1.1, cejaOut: 0.8, parpado: 0, pupila: 0.4, boca: -0.5, abre: 0.6, ojo: 0.36, sudor: true }),
  orgullo: E({ cejaIn: 0.3, cejaOut: 0.2, parpado: 0.95, boca: 0.8 }),
  pena: E({ cejaIn: 1, cejaOut: -0.6, parpado: 0.2, boca: -0.8, ojo: 0.1, rubor: 0.3 }),
  carcajada: E({ cejaIn: 0.6, cejaOut: 0.5, parpado: 0.96, boca: 1, abre: 0.85, rubor: 0.4 }),
  // Párpados cerrados del todo («dormido» deja una rendija): para quien contesta cerrando los ojos
  ojos_cerrados: E({ parpado: 1, inferior: 0.68, cejaIn: 0.15, boca: -0.1 })
};

export const HABLA_VISEMAS = ['A', 'E', 'I', 'O', 'U', 'M', 'F', 'reposo'];
