// Tests for in-game feedback: nothing personal leaves the game, and the GitHub link is filled in correctly.
import { describe, expect, it } from 'vitest';
import { cleanText, deviceKind, feedbackText, feedbackUrl, gatePassed, makeGate, MAX_TEXT, numberWords, REPO, type Feedback } from '../src/game/feedback';

const fb = (text: string): Feedback => ({
  kind: 'bug',
  text,
  mission: 'ch2-m2-big-cheese (Big Cheese\'s Robot)',
  difficulty: 'Medium',
  where: 'checkpoint 4 of 7, during the boss fight',
  device: 'phone',
  screen: '844x390',
  version: 'abc1234',
});

describe('feedback', () => {
  it('removes emails, phone numbers, links and names', () => {
    const t = cleanText('My name is Alex, mail me at alex.k@example.com or call 555-123-4567, see https://x.y/z');
    expect(t).not.toMatch(/Alex|example\.com|555|https/);
    expect(t).toContain('[email removed]');
    expect(t).toContain('[number removed]');
    expect(t).toContain('[link removed]');
    expect(t).toContain('[name removed]');
  });

  it('keeps normal game words and short numbers, and stays short', () => {
    expect(cleanText('the robot hit me 3 times in mission 5')).toBe('the robot hit me 3 times in mission 5');
    expect(cleanText('a'.repeat(5000)).length).toBe(MAX_TEXT);
  });

  it('builds a GitHub new-issue link with the feedback form filled in', () => {
    const u = new URL(feedbackUrl(fb('I could not jump over the rings')));
    expect(u.origin + u.pathname).toBe(`https://github.com/${REPO}/issues/new`);
    expect(u.searchParams.get('template')).toBe('feedback.yml');
    expect(u.searchParams.get('labels')).toBe('feedback');
    expect(u.searchParams.get('title')).toContain('I could not jump over the rings');
    expect(u.searchParams.get('what')).toBe('I could not jump over the rings');
    const details = u.searchParams.get('details')!;
    expect(details).toContain('ch2-m2-big-cheese');
    expect(details).toContain('Medium');
    expect(details).toContain('844x390');
    expect(details).toContain('abc1234');
  });

  it('never puts the raw personal text into the link or the copied text', () => {
    const f = fb('hi I am at kid@school.org');
    expect(decodeURIComponent(feedbackUrl(f))).not.toContain('kid@school.org');
    expect(feedbackText(f)).not.toContain('kid@school.org');
  });

  it('asks a grown-up to type a number written in words', () => {
    expect(numberWords(73)).toBe('seventy-three');
    expect(numberWords(40)).toBe('forty');
    const g = makeGate(() => 0.5);
    expect(g.question).toContain(numberWords(Number(g.answer)).toUpperCase());
    expect(gatePassed(g, ` ${g.answer} `)).toBe(true);
    expect(gatePassed(g, numberWords(Number(g.answer)))).toBe(false);
    for (let i = 0; i < 50; i++) {
      const n = Number(makeGate().answer);
      expect(n).toBeGreaterThanOrEqual(21);
      expect(n).toBeLessThanOrEqual(99);
    }
  });

  it('says what kind of device, without any device id', () => {
    expect(deviceKind(1280, 720, false)).toBe('computer');
    expect(deviceKind(844, 390, true)).toBe('phone');
    expect(deviceKind(1024, 768, true)).toBe('tablet');
  });
});
