export type SessionKind = 'intervals' | 'easy' | 'long' | 'test' | 'race'
export type TrainingPhase = 'Reprise' | 'Base' | 'Construction' | 'Allégée' | 'Spécifique' | 'Test' | 'Affûtage' | 'Course'

export interface TrainingSession {
  id: string
  week: number
  date: string
  kind: SessionKind
  title: string
  details: string
  pace: string
  distanceKm: number
  recovery?: string
}
export interface TrainingWeek {
  number: number
  phase: TrainingPhase
  startDate: string
  sessions: TrainingSession[]
  totalKm: number
  note: string
}

export const RACE_DATE = '2027-04-04'
export const GOAL_PACE = '4:44/km'
export const GOAL_TIME = '1h39:59'
export const FALLBACK_PACE = '4:58/km'

// Matches the 16-week Namur plan, including recovery weeks, final test and taper.
// Distances for interval sessions include estimated warm-up, recovery jogs and cool-down.
const WEEK_DATA: Array<{
  phase: TrainingPhase
  intervals: string
  intervalPace: string
  intervalKm: number
  recovery: string
  easyKm: number
  longKm: number
  longDescription: string
  note: string
}> = [
  { phase: 'Reprise', intervals: '5 × 800 m', intervalPace: '4:45–4:50/km', intervalKm: 8.5, recovery: '2:00 trot', easyKm: 7, longKm: 12, longDescription: '12 km en endurance facile.', note: 'Mercredi : 5 × 800 m réguliers et contrôlés. Si les jambes restent fatiguées du 10 km, réduire à 4 répétitions.' },
  { phase: 'Base', intervals: '4 × 1 000 m', intervalPace: '4:50–4:55/km', intervalKm: 8.5, recovery: '2:00 trot', easyKm: 8, longKm: 13, longDescription: '13 km en endurance facile.', note: 'Allonger progressivement les fractions après les 800 m de la semaine 1, sans augmenter brutalement la vitesse.' },
  { phase: 'Base', intervals: '3 × 1 500 m', intervalPace: '4:55–5:00/km', intervalKm: 8.7, recovery: '2:30 trot', easyKm: 8, longKm: 14, longDescription: '14 km faciles. Les 2 derniers km vers 5:20/km seulement si très à l’aise.', note: 'Premiers blocs d’endurance soutenue.' },
  { phase: 'Allégée', intervals: '6 × 400 m souples', intervalPace: '4:35–4:45/km', intervalKm: 6.9, recovery: '1:15 trot', easyKm: 7, longKm: 11, longDescription: '11 km faciles, sans accélération.', note: 'Semaine allégée : priorité à la récupération.' },
  { phase: 'Construction', intervals: '4 × 1 200 m', intervalPace: '4:40–4:45/km', intervalKm: 9.3, recovery: '2:00 trot', easyKm: 9, longKm: 15, longDescription: '15 km en endurance facile.', note: 'Remonter progressivement le volume.' },
  { phase: 'Construction', intervals: '3 × 2 000 m', intervalPace: '4:55–5:00/km', intervalKm: 10.3, recovery: '2:30 trot', easyKm: 8, longKm: 16, longDescription: '16 km dont les 3 derniers vers 5:15–5:25/km si tu es à l’aise.', note: 'Développer l’endurance à allure soutenue.' },
  { phase: 'Construction', intervals: '6 × 1 000 m', intervalPace: '4:35–4:45/km', intervalKm: 10.8, recovery: '1:45 trot', easyKm: 9, longKm: 17, longDescription: '17 km faciles.', note: 'Ne pas finir les répétitions à bloc.' },
  { phase: 'Allégée', intervals: '2 × 2 000 m contrôlés', intervalPace: '4:50–4:55/km', intervalKm: 7.9, recovery: '2:30 trot', easyKm: 8, longKm: 13, longDescription: '13 km faciles.', note: 'Assimiler avant le bloc spécifique.' },
  { phase: 'Spécifique', intervals: '3 × 2 000 m', intervalPace: '4:48–4:53/km', intervalKm: 10.3, recovery: '2:00 trot', easyKm: 9, longKm: 18, longDescription: '18 km. Derniers 4 km vers 5:10–5:20/km si tu es bien.', note: 'Allonger le temps passé près de l’allure semi.' },
  { phase: 'Spécifique', intervals: '5 × 1 200 m', intervalPace: '4:35–4:40/km', intervalKm: 10.5, recovery: '1:45 trot', easyKm: 9, longKm: 18, longDescription: '18 km avec 2 × 3 km à 4:58–5:03/km, séparés par 1 km facile.', note: 'Apprendre à relancer en fin de sortie longue.' },
  { phase: 'Spécifique', intervals: '2 × 4 000 m', intervalPace: '4:47–4:52/km', intervalKm: 12, recovery: '3:00 trot', easyKm: 9, longKm: 19, longDescription: '19 km faciles. Tester eau et ravitaillement.', note: 'Longs blocs contrôlés, jamais à l’échec.' },
  { phase: 'Allégée', intervals: '8 × 400 m fluides', intervalPace: '4:25–4:35/km', intervalKm: 8.1, recovery: '1:15 trot', easyKm: 8, longKm: 15, longDescription: '15 km faciles.', note: 'Baisser la charge, garder de la fraîcheur.' },
  { phase: 'Spécifique', intervals: '3 × 3 000 m', intervalPace: '4:44–4:48/km', intervalKm: 13.3, recovery: '3:00 trot', easyKm: 9, longKm: 19, longDescription: '19 km faciles. Les 3 derniers km vers 5:10/km si frais.', note: 'Séance clé pour tester la faisabilité du sub 1h40.' },
  { phase: 'Test', intervals: '5 × 800 m contrôlés', intervalPace: '4:40–4:45/km', intervalKm: 8.5, recovery: '2:00 trot', easyKm: 8, longKm: 14, longDescription: 'Test 10 km (viser ~45:00–45:30 si prêt), plus échauffement et retour au calme. Sinon 14 km progressifs.', note: 'Réévaluer l’allure cible après le test.' },
  { phase: 'Affûtage', intervals: '2 × 3 000 m allure semi', intervalPace: '4:44–4:48/km', intervalKm: 9.9, recovery: '3:00 trot', easyKm: 8, longKm: 13, longDescription: '13 km faciles ; 3 derniers vers 4:50–4:55/km seulement si frais.', note: 'Réduire le volume pour arriver reposé.' },
  { phase: 'Course', intervals: '3 × 800 m allure semi', intervalPace: '4:44/km', intervalKm: 6.4, recovery: '2:00 trot', easyKm: 5, longKm: 21.0975, longDescription: 'SEMI DE NAMUR. Départ autour de 4:48/km sur 5 km, puis 4:44/km si les sensations sont bonnes.', note: 'L’objectif A est 1h40 ; viser 1h45 si les tests le recommandent.' },
]

function isoDate(week: number, dayOffset: number) {
  const date = new Date(Date.UTC(2026, 11, 14 + (week - 1) * 7 + dayOffset))
  return date.toISOString().slice(0, 10)
}

export const TRAINING_WEEKS: TrainingWeek[] = WEEK_DATA.map((w, index) => {
  const week = index + 1
  const raceWeek = week === 16
  const testWeek = week === 14
  // Week 1: the easy run was completed on Monday, so intervals shift to Wednesday.
  const intervalDayOffset = week === 1 ? 2 : 1
  const easyDayOffset = week === 1 ? 0 : 3
  const intervals: TrainingSession = {
    id: 'w' + week + '-intervals',
    week,
    date: isoDate(week, intervalDayOffset),
    kind: 'intervals',
    title: w.intervals,
    details: (week === 1 ? '15–20 min d’échauffement progressif et gammes, puis ' : '2 km d’échauffement et gammes, puis ') + w.intervals + ' à ' + w.intervalPace + ' avec ' + w.recovery + ' de récupération. Terminer par ~1,5 km faciles. Distance totale indicative.',
    pace: w.intervalPace,
    distanceKm: w.intervalKm,
    recovery: w.recovery,
  }
  const easy: TrainingSession = {
    id: 'w' + week + '-easy',
    week,
    date: isoDate(week, easyDayOffset),
    kind: 'easy',
    title: 'Footing facile',
    details: w.easyKm + ' km à une allure permettant de parler sans être essoufflé. Ralentis si nécessaire.',
    pace: '5:50–6:35/km',
    distanceKm: w.easyKm,
  }
  const long: TrainingSession = {
    id: 'w' + week + '-long',
    week,
    date: isoDate(week, 6),
    kind: raceWeek ? 'race' : testWeek ? 'test' : 'long',
    title: raceWeek ? 'Semi-marathon de Namur' : testWeek ? 'Test 10 km' : 'Sortie longue',
    details: w.longDescription,
    pace: raceWeek ? '4:44/km (A) · 4:58/km (B)' : testWeek ? 'Objectif test ~4:30–4:33/km' : '5:45–6:25/km hors blocs',
    distanceKm: w.longKm,
  }
  const sessions = [intervals, easy, long].sort((a, b) => a.date.localeCompare(b.date))
  return { number: week, phase: w.phase, startDate: isoDate(week, 0), sessions, totalKm: sessions.reduce((sum, s) => sum + s.distanceKm, 0), note: w.note }
})

export const TRAINING_SESSIONS = TRAINING_WEEKS.flatMap(week => week.sessions)

export function currentTrainingWeek(today: string) {
  const start = Date.UTC(2026, 11, 14)
  const now = new Date(today + 'T12:00:00Z').getTime()
  if (!Number.isFinite(now)) return 1
  return Math.max(1, Math.min(16, Math.floor((now - start) / (7 * 86400000)) + 1))
}

export function remainingDays(today: string) {
  const diff = (Date.UTC(2027, 3, 4) - new Date(today + 'T12:00:00Z').getTime()) / 86400000
  return Math.max(0, Math.ceil(diff))
}
