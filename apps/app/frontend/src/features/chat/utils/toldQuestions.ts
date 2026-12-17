// QUESTIONS A LEAD ASKS THE PERSON FROM A CONVERSATION THEY ARE NOT IN (the maintainer, 2026-12-13: "when asking
// the user for questions, it should always use askUser instead of plain text"). A Constellations lead's tellPerson,
// or the server on its behalf, writes them after its words as a fenced `questions` block in askUser's own shape
// (ConstellationTellPerson.fenced). The thread draws them as the chat's question card, and the person's picks go
// back to the lead as their next message - askUser itself cannot be used there: nobody is in that conversation to
// answer within its wait.
//
// Plain .ts, so `node --test` reaches it - toldQuestions.test.ts.

// Explicit .ts extension, so `node --test` can load this module.
import { parseQuestions } from './askUser.ts'
import type { AskUserQuestion } from '../types/chat.types'

/** The fence's info string - ConstellationTellPerson.QUESTIONS_FENCE. */
export const QUESTIONS_FENCE = 'questions'

const BLOCK = new RegExp('(?:^|\\n)```' + QUESTIONS_FENCE + '[ \\t]*\\n([\\s\\S]*?)\\n```[ \\t]*(?=\\n|$)')

/** The words of what the lead told the person, and the questions it asked with them - none when it asked nothing. */
export function splitTold(text: string): { words: string; questions: AskUserQuestion[] } {
  const m = BLOCK.exec(text)
  if (!m) return { words: text, questions: [] }
  const words = (text.slice(0, m.index) + text.slice(m.index + m[0].length)).trim()
  return { words, questions: parseQuestions(m[1]) }
}

/**
 * The person's answers as the message the lead reads: each question over its answer - a list for one that took
 * several. Plain text, as anything the person types is shown, and only the question's and the person's own words, so
 * it reads in their language.
 */
export function answerText(questions: AskUserQuestion[], answers: (string | string[] | null)[]): string {
  return questions.map((q, i) => {
    const a = answers[i]
    const said = Array.isArray(a) ? a.map(x => `- ${x}`).join('\n') : a ?? ''
    return `${q.question}\n${said}`
  }).join('\n\n')
}

/** The questions as a quiet list, once answered: what was asked stays readable in the thread. */
export function askedList(questions: AskUserQuestion[]): string {
  return questions.map(q => `- ${q.question}`).join('\n')
}
