import {
  MembershipState,
  Program,
  ProgressPhoto,
  SkippedSessionState,
  Testimony,
  TraineeProfile,
  VideoAsset,
  WorkoutSessionLog,
} from '../types';

export const COACH_AVATAR_URL = '/src/assets/images/coach_enrique_portrait_1797014369124.jpg';
export const SQUAT_DEMO_URL = '/src/assets/images/exercise_squat_demo_1797014370285.jpg';
export const PUSH_DEMO_URL = '/src/assets/images/exercise_push_demo_1797014369730.jpg';
export const ROW_DEMO_URL = '/src/assets/images/exercise_row_demo_1797014370021.jpg';
export const BEFORE_SAMPLE_URL = '/src/assets/images/progress_before_sample_1797014370409.jpg';
export const AFTER_SAMPLE_URL = '/src/assets/images/progress_after_sample_1797014370013.jpg';

export const INITIAL_VIDEOS: VideoAsset[] = [
  {
    id: 'vid-squat',
    title: {
      en: 'Controlled Back Squat',
      es: 'Sentadilla Trasera Controlada',
    },
    movementCue: {
      en: '3s descent · 1s pause at bottom · drive knees out',
      es: '3s bajada · 1s pausa abajo · empuja rodillas afuera',
    },
    durationSec: 42,
    thumbnailUrl: SQUAT_DEMO_URL,
    muscleGroup: { en: 'Quads & Glutes', es: 'Cuádriceps y Glúteos' },
    uploadedAt: '2026-10-12',
  },
  {
    id: 'vid-incline-press',
    title: {
      en: 'Incline Dumbbell Press',
      es: 'Press Inclinado con Mancuernas',
    },
    movementCue: {
      en: '45° elbow tuck · control lowering · lock shoulder blades',
      es: 'Codos a 45° · bajada controlada · retrae escápulas',
    },
    durationSec: 36,
    thumbnailUrl: PUSH_DEMO_URL,
    muscleGroup: { en: 'Upper Chest & Triceps', es: 'Pecho Superior y Tríceps' },
    uploadedAt: '2026-10-14',
  },
  {
    id: 'vid-db-row',
    title: {
      en: 'Single-Arm Dumbbell Row',
      es: 'Remo a Una Mano con Mancuerna',
    },
    movementCue: {
      en: 'Pull toward hip pocket · keep spine neutral · 1s squeeze',
      es: 'Jala hacia la cadera · espalda neutra · 1s contracción',
    },
    durationSec: 34,
    thumbnailUrl: ROW_DEMO_URL,
    muscleGroup: { en: 'Lats & Mid Back', es: 'Dorsales y Espalda Media' },
    uploadedAt: '2026-10-18',
  },
];

export const INITIAL_PROGRAMS: Program[] = [
  {
    id: 'prog-gym-hypertrophy',
    title: {
      en: 'Full Gym Strength & Hypertrophy',
      es: 'Fuerza e Hipertrofia en Gimnasio',
    },
    description: {
      en: 'Progressive compound lifts paired with controlled dumbbell accessories for intermediate trainees in a full gym.',
      es: 'Levantamientos compuestos progresivos combinados con accesorios controlados para nivel intermedio en gimnasio.',
    },
    experienceLevel: 'intermediate',
    location: 'gym',
    requiredEquipment: ['barbell', 'dumbbells', 'machines'],
    weeks: 8,
    daysPerWeek: 4,
    published: true,
    days: [
      {
        id: 'day-1-full',
        dayNumber: 1,
        title: {
          en: 'Day 1 · Lower & Upper Push',
          es: 'Día 1 · Pierna y Empuje Superior',
        },
        focus: {
          en: 'Squat strength, chest hypertrophy & back stability',
          es: 'Fuerza en sentadilla, hipertrofia de pecho y estabilidad dorsal',
        },
        estimatedMinutes: 48,
        shortMinutes: 24,
        exercises: [
          {
            id: 'ex-back-squat',
            name: {
              en: 'Barbell Back Squat',
              es: 'Sentadilla Trasera con Barra',
            },
            instructions: {
              en: 'Brace your core before descending. Lower for 3 full seconds until hips pass parallel, pause briefly without losing tension, and drive smoothly through mid-foot.',
              es: 'Activa el abdomen antes de bajar. Desciende en 3 segundos completos hasta romper el paralelo, haz una pausa breve sin perder tensión y sube empujando con todo el pie.',
            },
            videoId: 'vid-squat',
            sets: 4,
            shortSets: 2,
            reps: '8–10',
            restSeconds: 90,
            shortRestSeconds: 60,
            includeInShortVersion: true,
          },
          {
            id: 'ex-incline-db-press',
            name: {
              en: 'Incline Dumbbell Chest Press',
              es: 'Press Inclinado con Mancuernas',
            },
            instructions: {
              en: 'Set bench to 30 degrees. Plant feet firmly, bring dumbbells down near upper chest with elbows angled at 45 degrees, and press without shrugging shoulders.',
              es: 'Coloca el banco a 30 grados. Apoya bien los pies, baja las mancuernas hacia la parte alta del pecho con codos a 45 grados y empuja sin encoger los hombros.',
            },
            videoId: 'vid-incline-press',
            sets: 4,
            shortSets: 3,
            reps: '10–12',
            restSeconds: 75,
            shortRestSeconds: 50,
            includeInShortVersion: true,
          },
          {
            id: 'ex-single-arm-row',
            name: {
              en: 'Bench-Supported Single-Arm Row',
              es: 'Remo a Una Mano en Banco',
            },
            instructions: {
              en: 'Square hips to the floor. Initiate the pull by driving your elbow back toward your hip rather than curling with the bicep.',
              es: 'Mantén la cadera alineada al suelo. Inicia el jalón llevando el codo hacia tu cadera en lugar de doblar demasiado el bíceps.',
            },
            videoId: 'vid-db-row',
            sets: 3,
            shortSets: 2,
            reps: '10–12 / side',
            restSeconds: 60,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          },
        ],
      },
      {
        id: 'day-2-pull',
        dayNumber: 2,
        title: {
          en: 'Day 2 · Upper Pull & Posterior Chain',
          es: 'Día 2 · Tracción Superior y Cadena Posterior',
        },
        focus: {
          en: 'Upper back thickness, unilateral balance & core bracing',
          es: 'Espesor dorsal, equilibrio unilateral y control de zona media',
        },
        estimatedMinutes: 42,
        shortMinutes: 22,
        exercises: [
          {
            id: 'ex-single-arm-row-d2',
            name: {
              en: 'Heavy Single-Arm Dumbbell Row',
              es: 'Remo Pesado a Una Mano',
            },
            instructions: {
              en: 'Use straps if grip fatigues. Pause 1 second at peak contraction and lower under 2-second control.',
              es: 'Pausa 1 segundo en la contracción máxima y baja controlando en 2 segundos.',
            },
            videoId: 'vid-db-row',
            sets: 4,
            shortSets: 2,
            reps: '8–10 / side',
            restSeconds: 75,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          },
          {
            id: 'ex-goblet-tempo',
            name: {
              en: 'Tempo Squat Hold',
              es: 'Sentadilla con Pausa de Ritmo',
            },
            instructions: {
              en: 'Hold the bottom position for 2 seconds each rep to reinforce hip mobility and upright torso.',
              es: 'Sostén la posición baja durante 2 segundos por repetición para reforzar movilidad y postura.',
            },
            videoId: 'vid-squat',
            sets: 3,
            shortSets: 2,
            reps: '12',
            restSeconds: 60,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          },
        ],
      },
    ],
  },
  {
    id: 'prog-home-dumbbells',
    title: {
      en: 'Lean Home Dumbbell Block',
      es: 'Bloque en Casa con Mancuernas',
    },
    description: {
      en: 'Space-efficient strength sessions designed for home setups using dumbbells and bodyweight.',
      es: 'Sesiones eficientes para entrenar en casa usando únicamente mancuernas y peso corporal.',
    },
    experienceLevel: 'beginner',
    location: 'home',
    requiredEquipment: ['dumbbells', 'bodyweight'],
    weeks: 6,
    daysPerWeek: 3,
    published: true,
    days: [
      {
        id: 'day-home-1',
        dayNumber: 1,
        title: {
          en: 'Day 1 · Full Body Essentials',
          es: 'Día 1 · Cuerpo Completo Esencial',
        },
        focus: {
          en: 'Foundational push, pull and squat mechanics at home',
          es: 'Mecánica base de empuje, tracción y sentadilla en casa',
        },
        estimatedMinutes: 36,
        shortMinutes: 20,
        exercises: [
          {
            id: 'ex-home-squat',
            name: {
              en: 'Dumbbell Tempo Squat',
              es: 'Sentadilla con Mancuernas y Pausa',
            },
            instructions: {
              en: 'Keep chest tall, feet shoulder-width apart, and lower slowly to a comfortable depth.',
              es: 'Mantén el pecho erguido, pies al ancho de hombros y baja despacio hasta una profundidad cómoda.',
            },
            videoId: 'vid-squat',
            sets: 3,
            shortSets: 2,
            reps: '12',
            restSeconds: 60,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          },
          {
            id: 'ex-home-press',
            name: {
              en: 'Floor / Incline Dumbbell Press',
              es: 'Press de Pecho con Mancuernas',
            },
            instructions: {
              en: 'Control each rep down for 2 seconds and press evenly.',
              es: 'Controla cada bajada en 2 segundos y empuja de forma simétrica.',
            },
            videoId: 'vid-incline-press',
            sets: 3,
            shortSets: 2,
            reps: '10–12',
            restSeconds: 60,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          },
        ],
      },
    ],
  },
  {
    id: 'prog-outdoor-athletic',
    title: {
      en: 'Outdoor Athletic Conditioning',
      es: 'Acondicionamiento Atlético al Aire Libre',
    },
    description: {
      en: 'High-energy bodyweight, band, and kettlebell sessions built for parks and outdoor spaces.',
      es: 'Sesiones dinámicas con peso corporal, bandas y kettlebells diseñadas para parques y exteriores.',
    },
    experienceLevel: 'intermediate',
    location: 'outdoors',
    requiredEquipment: ['bodyweight', 'bands', 'kettlebells'],
    weeks: 6,
    daysPerWeek: 4,
    published: true,
    days: [
      {
        id: 'day-out-1',
        dayNumber: 1,
        title: {
          en: 'Day 1 · Explosive Legs & Pull',
          es: 'Día 1 · Pierna Explosiva y Tracción',
        },
        focus: {
          en: 'Power output and endurance in open spaces',
          es: 'Potencia y resistencia en espacios abiertos',
        },
        estimatedMinutes: 40,
        shortMinutes: 22,
        exercises: [
          {
            id: 'ex-out-squat',
            name: {
              en: 'Tempo Athletic Squat',
              es: 'Sentadilla Atlética Controlada',
            },
            instructions: {
              en: 'Control the descent and explode upward smoothly.',
              es: 'Controla el descenso y sube con potencia fluida.',
            },
            videoId: 'vid-squat',
            sets: 4,
            shortSets: 2,
            reps: '15',
            restSeconds: 60,
            shortRestSeconds: 40,
            includeInShortVersion: true,
          },
          {
            id: 'ex-out-row',
            name: {
              en: 'Unilateral Kettlebell Row',
              es: 'Remo Unilateral con Pesa Rusa',
            },
            instructions: {
              en: 'Stabilize your torso and drive the elbow back cleanly.',
              es: 'Estabiliza el torso y lleva el codo atrás con control.',
            },
            videoId: 'vid-db-row',
            sets: 3,
            shortSets: 2,
            reps: '12 / side',
            restSeconds: 60,
            shortRestSeconds: 40,
            includeInShortVersion: true,
          },
        ],
      },
    ],
  },
];

export const INITIAL_PROFILE: TraineeProfile = {
  id: 'trainee-1',
  name: 'Sofia Mendoza',
  email: 'sofia.mendoza@example.com',
  language: 'en',
  yearsExperience: 2,
  experienceLevel: 'intermediate',
  location: 'gym',
  equipment: ['barbell', 'dumbbells', 'machines'],
  weightUnit: 'kg',
  activeProgramId: 'prog-gym-hypertrophy',
  assignedDayId: 'day-1-full',
  coachNote: 'Focus on a 3-second controlled descent on back squats this week.',
  onboardingCompleted: true,
  avatarUrl: AFTER_SAMPLE_URL,
};

export const INITIAL_TRAINEES: TraineeProfile[] = [
  INITIAL_PROFILE,
  {
    id: 'trainee-2',
    name: 'Carlos Rivera',
    email: 'carlos.rivera@example.com',
    language: 'es',
    yearsExperience: 0.5,
    experienceLevel: 'beginner',
    location: 'home',
    equipment: ['dumbbells', 'bodyweight'],
    weightUnit: 'kg',
    activeProgramId: 'prog-home-dumbbells',
    assignedDayId: 'day-home-1',
    coachNote: 'Prioriza técnica limpia antes de subir peso en casa.',
    onboardingCompleted: true,
    avatarUrl: BEFORE_SAMPLE_URL,
  },
  {
    id: 'trainee-3',
    name: 'Elena Vargas',
    email: 'elena.vargas@example.com',
    language: 'en',
    yearsExperience: 2.5,
    experienceLevel: 'intermediate',
    location: 'outdoors',
    equipment: ['bodyweight', 'bands', 'kettlebells'],
    weightUnit: 'lbs',
    activeProgramId: 'prog-outdoor-athletic',
    assignedDayId: 'day-out-1',
    onboardingCompleted: true,
    avatarUrl: AFTER_SAMPLE_URL,
  },
];

export const INITIAL_LOGS: WorkoutSessionLog[] = [
  {
    id: 'log-1',
    date: '2026-11-18',
    programId: 'prog-gym-hypertrophy',
    dayId: 'day-1-full',
    dayTitle: { en: 'Day 1 · Lower & Upper Push', es: 'Día 1 · Pierna y Empuje Superior' },
    wasShortVersion: false,
    durationMinutes: 48,
    exercises: [
      {
        exerciseId: 'ex-back-squat',
        exerciseName: { en: 'Barbell Back Squat', es: 'Sentadilla Trasera con Barra' },
        sets: [
          { setNumber: 1, weight: 55, reps: 8, completed: true },
          { setNumber: 2, weight: 55, reps: 8, completed: true },
          { setNumber: 3, weight: 55, reps: 8, completed: true },
        ],
      },
      {
        exerciseId: 'ex-incline-db-press',
        exerciseName: { en: 'Incline Dumbbell Chest Press', es: 'Press Inclinado con Mancuernas' },
        sets: [
          { setNumber: 1, weight: 14, reps: 10, completed: true },
          { setNumber: 2, weight: 14, reps: 10, completed: true },
          { setNumber: 3, weight: 14, reps: 9, completed: true },
        ],
      },
      {
        exerciseId: 'ex-single-arm-row',
        exerciseName: { en: 'Bench-Supported Single-Arm Row', es: 'Remo a Una Mano en Banco' },
        sets: [
          { setNumber: 1, weight: 16, reps: 10, completed: true },
          { setNumber: 2, weight: 16, reps: 10, completed: true },
        ],
      },
    ],
  },
  {
    id: 'log-2',
    date: '2026-11-26',
    programId: 'prog-gym-hypertrophy',
    dayId: 'day-1-full',
    dayTitle: { en: 'Day 1 · Lower & Upper Push', es: 'Día 1 · Pierna y Empuje Superior' },
    wasShortVersion: true,
    durationMinutes: 24,
    exercises: [
      {
        exerciseId: 'ex-back-squat',
        exerciseName: { en: 'Barbell Back Squat', es: 'Sentadilla Trasera con Barra' },
        sets: [
          { setNumber: 1, weight: 60, reps: 9, completed: true },
          { setNumber: 2, weight: 60, reps: 9, completed: true },
        ],
      },
      {
        exerciseId: 'ex-incline-db-press',
        exerciseName: { en: 'Incline Dumbbell Chest Press', es: 'Press Inclinado con Mancuernas' },
        sets: [
          { setNumber: 1, weight: 16, reps: 10, completed: true },
          { setNumber: 2, weight: 16, reps: 10, completed: true },
        ],
      },
      {
        exerciseId: 'ex-single-arm-row',
        exerciseName: { en: 'Bench-Supported Single-Arm Row', es: 'Remo a Una Mano en Banco' },
        sets: [
          { setNumber: 1, weight: 18, reps: 11, completed: true },
          { setNumber: 2, weight: 18, reps: 10, completed: true },
        ],
      },
    ],
  },
  {
    id: 'log-3',
    date: '2026-12-04',
    programId: 'prog-gym-hypertrophy',
    dayId: 'day-1-full',
    dayTitle: { en: 'Day 1 · Lower & Upper Push', es: 'Día 1 · Pierna y Empuje Superior' },
    wasShortVersion: false,
    durationMinutes: 46,
    exercises: [
      {
        exerciseId: 'ex-back-squat',
        exerciseName: { en: 'Barbell Back Squat', es: 'Sentadilla Trasera con Barra' },
        sets: [
          { setNumber: 1, weight: 65, reps: 10, completed: true },
          { setNumber: 2, weight: 65, reps: 9, completed: true },
          { setNumber: 3, weight: 65, reps: 9, completed: true },
          { setNumber: 4, weight: 62.5, reps: 10, completed: true },
        ],
      },
      {
        exerciseId: 'ex-incline-db-press',
        exerciseName: { en: 'Incline Dumbbell Chest Press', es: 'Press Inclinado con Mancuernas' },
        sets: [
          { setNumber: 1, weight: 18, reps: 11, completed: true },
          { setNumber: 2, weight: 18, reps: 10, completed: true },
          { setNumber: 3, weight: 18, reps: 10, completed: true },
        ],
      },
      {
        exerciseId: 'ex-single-arm-row',
        exerciseName: { en: 'Bench-Supported Single-Arm Row', es: 'Remo a Una Mano en Banco' },
        sets: [
          { setNumber: 1, weight: 20, reps: 12, completed: true },
          { setNumber: 2, weight: 20, reps: 11, completed: true },
          { setNumber: 3, weight: 20, reps: 11, completed: true },
        ],
      },
    ],
  },
];

export const INITIAL_SKIPPED: SkippedSessionState | null = {
  dayId: 'day-2-pull',
  programId: 'prog-gym-hypertrophy',
  dayTitle: {
    en: 'Day 2 · Upper Pull & Posterior Chain',
    es: 'Día 2 · Tracción Superior y Cadena Posterior',
  },
  skippedDate: '2026-12-09',
  resumeExerciseIndex: 1,
  completedExercisesCount: 1,
  totalExercisesCount: 2,
};

export const INITIAL_PHOTOS: ProgressPhoto[] = [
  {
    id: 'photo-before-1',
    date: '2026-09-15',
    imageUrl: BEFORE_SAMPLE_URL,
    weight: 66.5,
    note: 'Week 1 starting baseline — before block 1',
    isPrivate: true,
  },
  {
    id: 'photo-after-1',
    date: '2026-12-08',
    imageUrl: AFTER_SAMPLE_URL,
    weight: 62.8,
    note: 'Week 12 check-in — stronger posture and core definition',
    isPrivate: true,
  },
];

export const INITIAL_TESTIMONIES: Testimony[] = [
  {
    id: 'test-1',
    traineeName: 'Sofia Mendoza',
    traineeAvatarUrl: AFTER_SAMPLE_URL,
    createdAt: '2026-12-08',
    comment:
      'Having the 24-minute short routine option kept me consistent during busy work weeks, and seeing my previous squat weights right on screen pushed me from 55 kg to 65 kg.',
    photoUrls: [BEFORE_SAMPLE_URL, AFTER_SAMPLE_URL],
    shareName: true,
    shareProfilePicture: true,
    adPermissionGranted: true,
  },
];

export const INITIAL_MEMBERSHIP: MembershipState = {
  planId: 'starter',
  status: 'active',
  monthlyPrice: 29,
  nextBillingDate: '2027-01-11',
  cardLast4: '4829',
  unlockedBlocks: 3,
  billingHistory: [
    {
      id: 'inv-103',
      date: '2026-12-11',
      amount: 29,
      description: {
        en: 'Starter Monthly Membership — Block 3',
        es: 'Membresía Mensual Inicial — Bloque 3',
      },
      status: 'paid',
    },
    {
      id: 'inv-102',
      date: '2026-11-11',
      amount: 29,
      description: {
        en: 'Starter Monthly Membership — Block 2',
        es: 'Membresía Mensual Inicial — Bloque 2',
      },
      status: 'paid',
    },
    {
      id: 'inv-101',
      date: '2026-10-11',
      amount: 29,
      description: {
        en: 'Starter Monthly Membership — Block 1',
        es: 'Membresía Mensual Inicial — Bloque 1',
      },
      status: 'paid',
    },
  ],
};
