import { EquipmentId, ExperienceLevel, Program, TrainingLocation } from '../types';

export interface ProgramMatch {
  program: Program;
  score: number;
  reasons: { en: string; es: string }[];
}

export function deriveExperienceLevel(years: number): ExperienceLevel {
  if (years < 1) return 'beginner';
  if (years <= 3) return 'intermediate';
  return 'advanced';
}

export function recommendPrograms(
  programs: Program[],
  experienceLevel: ExperienceLevel,
  location: TrainingLocation,
  equipment: EquipmentId[]
): ProgramMatch[] {
  return programs
    .filter((p) => p.published)
    .map((program) => {
      let score = 40;
      const reasons: { en: string; es: string }[] = [];

      if (program.location === location) {
        score += 30;
        reasons.push({
          en: `Built for ${location} training`,
          es: `Diseñado para entrenar en ${
            location === 'home' ? 'casa' : location === 'gym' ? 'gimnasio' : 'aire libre'
          }`,
        });
      }

      if (program.experienceLevel === experienceLevel) {
        score += 18;
        reasons.push({
          en: `Matches your ${experienceLevel} experience`,
          es: `Acorde a tu nivel ${
            experienceLevel === 'beginner'
              ? 'principiante'
              : experienceLevel === 'intermediate'
              ? 'intermedio'
              : 'avanzado'
          }`,
        });
      }

      const eqMatches = program.requiredEquipment.filter((eq) => equipment.includes(eq));
      if (program.requiredEquipment.length > 0) {
        const eqRatio = eqMatches.length / program.requiredEquipment.length;
        score += Math.round(eqRatio * 12);
        if (eqMatches.length > 0) {
          reasons.push({
            en: `Uses your available equipment (${eqMatches.length}/${program.requiredEquipment.length})`,
            es: `Aprovecha tu equipo disponible (${eqMatches.length}/${program.requiredEquipment.length})`,
          });
        }
      }

      return {
        program,
        score: Math.min(99, score),
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}
