export type Language = 'en' | 'es';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type TrainingLocation = 'home' | 'gym' | 'outdoors';

export type EquipmentId =
  | 'bodyweight'
  | 'dumbbells'
  | 'barbell'
  | 'kettlebells'
  | 'bands'
  | 'machines';

export type WeightUnit = 'kg' | 'lbs';

export interface TraineeProfile {
  id: string;
  name: string;
  email: string;
  language: Language;
  yearsExperience: number;
  experienceLevel: ExperienceLevel;
  location: TrainingLocation;
  equipment: EquipmentId[];
  weightUnit: WeightUnit;
  activeProgramId: string;
  assignedDayId?: string;
  coachNote?: string;
  onboardingCompleted: boolean;
  avatarUrl: string;
}

export interface VideoAsset {
  id: string;
  title: { en: string; es: string };
  movementCue: { en: string; es: string };
  durationSec: number;
  thumbnailUrl: string;
  videoUrl?: string; // Object URL or hosted video for coach-uploaded MP4/WebM
  embedUrl?: string; // Safe YouTube / Vimeo embed URL
  sourceUrl?: string; // Original external video link
  sourceType?: 'upload' | 'youtube' | 'vimeo' | 'direct';
  muscleGroup: { en: string; es: string };
  uploadedAt: string;
}

export interface Exercise {
  id: string;
  name: { en: string; es: string };
  instructions: { en: string; es: string };
  videoId: string;
  sets: number;
  shortSets: number; // Sets used in short-time version
  reps: string;
  restSeconds: number;
  shortRestSeconds: number;
  includeInShortVersion: boolean;
}

export interface RoutineDay {
  id: string;
  dayNumber: number;
  title: { en: string; es: string };
  focus: { en: string; es: string };
  estimatedMinutes: number;
  shortMinutes: number;
  exercises: Exercise[];
}

export interface Program {
  id: string;
  title: { en: string; es: string };
  description: { en: string; es: string };
  experienceLevel: ExperienceLevel;
  location: TrainingLocation;
  requiredEquipment: EquipmentId[];
  weeks: number;
  daysPerWeek: number;
  published: boolean;
  days: RoutineDay[];
}

export interface SetLog {
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface ExerciseSessionLog {
  exerciseId: string;
  exerciseName: { en: string; es: string };
  sets: SetLog[];
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  programId: string;
  dayId: string;
  dayTitle: { en: string; es: string };
  wasShortVersion: boolean;
  durationMinutes: number;
  exercises: ExerciseSessionLog[];
}

export interface SkippedSessionState {
  dayId: string;
  programId: string;
  dayTitle: { en: string; es: string };
  skippedDate: string;
  resumeExerciseIndex: number;
  completedExercisesCount: number;
  totalExercisesCount: number;
  partialSets?: Record<string, SetLog[]>;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  imageUrl: string;
  weight?: number;
  note: string;
  isPrivate: true;
}

export interface Testimony {
  id: string;
  traineeName: string;
  traineeAvatarUrl: string;
  createdAt: string;
  comment: string;
  photoUrls: string[];
  shareName: boolean;
  shareProfilePicture: boolean;
  adPermissionGranted: boolean;
  permissionRevokedAt?: string;
}

export interface MembershipState {
  planId: 'starter' | 'plus';
  status: 'active' | 'paused' | 'cancelled' | 'inactive';
  monthlyPrice: number;
  nextBillingDate: string;
  cardLast4: string;
  unlockedBlocks: number;
  billingHistory: {
    id: string;
    date: string;
    amount: number;
    description: { en: string; es: string };
    status: 'paid' | 'refunded';
  }[];
}

export type TraineeTab = 'today' | 'followup' | 'photos' | 'testimonies' | 'membership';
export type UserRole = 'trainee' | 'coach';
export type AppMode = 'trainee' | 'coach';
