export const FPS = 30;
export const MAX_FRAMES = 900;

const seconds = (s: number) => Math.round(s * FPS);

export const SCENES = {
  introduction: seconds(5),
  arrival: seconds(5),
  message: seconds(10),
  departure: seconds(5),
  final: seconds(5),
};

/** Première image de chaque scène. */
export const STARTS = {
  introduction: 0,
  arrival: SCENES.introduction,
  message: SCENES.introduction + SCENES.arrival,
  departure: SCENES.introduction + SCENES.arrival + SCENES.message,
  final:
    SCENES.introduction + SCENES.arrival + SCENES.message + SCENES.departure,
};

export const TOTAL_FRAMES = STARTS.final + SCENES.final;

if (TOTAL_FRAMES > MAX_FRAMES) {
  throw new Error(`Vidéo trop longue : ${TOTAL_FRAMES} > ${MAX_FRAMES} images`);
}

/** Fondu enchaîné : la scène suivante démarre un peu avant la coupe. */
export const CROSSFADE = 12;

/** Départ des voix, en images depuis le début du film. */
export const HOHOHO_AT = seconds(7);
export const MESSAGE_AT = seconds(10.3);
export const TAKEOFF_AT = STARTS.departure + 72;
