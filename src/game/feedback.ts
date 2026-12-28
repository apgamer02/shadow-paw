// Player feedback, kid-safe. No graphics code here, so tests can run it.
// The game never sends anything by itself. A kid writes the feedback, a grown-up passes a simple check,
// and then the grown-up's browser opens a ready-made GitHub issue they can read and submit (or copy the text).
// Names, emails, phone numbers and links are removed before anything leaves the game.

export const REPO = 'apgamer02/shadow-paw';
export const FEEDBACK_LABEL = 'feedback';
export const MAX_TEXT = 800;

export type FeedbackKind = 'bug' | 'too-hard' | 'too-easy' | 'idea' | 'love';

export const KINDS: { kind: FeedbackKind; label: string }[] = [
  { kind: 'bug', label: '🐞 Something broke' },
  { kind: 'too-hard', label: '😣 Too hard' },
  { kind: 'too-easy', label: '😴 Too easy' },
  { kind: 'idea', label: '💡 I have an idea' },
  { kind: 'love', label: '❤️ I love it' },
];

export interface Feedback {
  kind: FeedbackKind;
  text: string;
  /** Mission id and title, e.g. "ch2-m2-big-cheese (Big Cheese's Robot)". */
  mission: string;
  difficulty?: string;
  /** Where in the mission: the last checkpoint reached, and whether a boss fight was on. */
  where?: string;
  device: 'phone' | 'tablet' | 'computer';
  /** Screen size in CSS pixels, e.g. "844x390". */
  screen: string;
  /** Which build of the game. */
  version: string;
}

/** Take out anything personal: emails, phone numbers, web links, and "my name is ..." phrases. Shorten to MAX_TEXT. */
export function cleanText(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email removed]')
    .replace(/(https?:\/\/|www\.)\S+/gi, '[link removed]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[number removed]')
    .replace(/\b(my name is|i am called|i'm called|call me)\s+\S+/gi, '$1 [name removed]')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, MAX_TEXT);
}

const kindLabel = (k: FeedbackKind) => KINDS.find((x) => x.kind === k)?.label ?? k;

export function feedbackTitle(f: Feedback): string {
  const short = cleanText(f.text).replace(/\s+/g, ' ').slice(0, 60);
  return `[Feedback] ${kindLabel(f.kind)}: ${short || f.mission}`;
}

/** The game details, for whoever fixes it. Nothing here identifies the player. */
export function feedbackDetails(f: Feedback): string {
  return [
    `Kind: ${f.kind}`,
    `Mission: ${f.mission}`,
    f.difficulty ? `Difficulty: ${f.difficulty}` : '',
    f.where ? `Where: ${f.where}` : '',
    `Device: ${f.device}, screen ${f.screen}`,
    `Game version: ${f.version}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Plain text to copy, for grown-ups who do not use GitHub. */
export function feedbackText(f: Feedback): string {
  return `${feedbackTitle(f)}\n\n${cleanText(f.text) || '(no words)'}\n\n${feedbackDetails(f)}`;
}

/** A link that opens a new GitHub issue with the feedback form already filled in. Nothing is sent until the grown-up submits it. */
export function feedbackUrl(f: Feedback): string {
  const q = new URLSearchParams({
    template: 'feedback.yml',
    labels: FEEDBACK_LABEL,
    title: feedbackTitle(f),
    what: cleanText(f.text) || '(no words)',
    details: feedbackDetails(f),
  });
  return `https://github.com/${REPO}/issues/new?${q.toString()}`;
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A two-digit number written in words, e.g. 73 -> "seventy-three". */
export function numberWords(n: number): string {
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

/** A simple "ask a grown-up" check: type a number written in words as digits. */
export function makeGate(random: () => number = Math.random): { question: string; answer: string } {
  const n = 21 + Math.floor(random() * 79);
  return { question: `Grown-ups: type ${numberWords(n).toUpperCase()} as a number`, answer: String(n) };
}

export const gatePassed = (gate: { answer: string }, typed: string): boolean => typed.trim() === gate.answer;

export function deviceKind(width: number, height: number, touch: boolean): Feedback['device'] {
  if (!touch) return 'computer';
  return Math.min(width, height) < 500 ? 'phone' : 'tablet';
}
