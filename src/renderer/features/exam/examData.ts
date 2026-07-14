import type { Question, SectionQuestion } from '../../types'

export interface PaperQuestion {
  id: string
  type: 'single_choice' | 'multiple_choice' | 'fill_blank' | 'essay'
  subject: string
  chapter: string
  difficulty: number
  content: string
  contentImages: string[]
  options: { label: string; content: string }[]
  correctAnswer: string | string[]
  blankAnswers: string[]
  explanation: string
  tags: string[]
  score: number
}

export function createPaperQuestion(
  questionId: string,
  points: number,
  question: Question | undefined,
  fallbackSubject: string
): PaperQuestion {
  return {
    id: questionId,
    type: question?.type || 'single_choice',
    subject: question?.subject || fallbackSubject,
    chapter: question?.chapter || '',
    difficulty: question?.difficulty || 3,
    content: question?.content || '',
    contentImages: [...(question?.contentImages || [])],
    options: (question?.options || []).map((option) => ({ ...option })),
    correctAnswer: Array.isArray(question?.correctAnswer)
      ? [...question.correctAnswer]
      : question?.correctAnswer || '',
    blankAnswers: [...(question?.blankAnswers || [])],
    explanation: question?.explanation || '',
    tags: [...(question?.tags || [])],
    score: points
  }
}

export function createSectionQuestion(
  question: PaperQuestion,
  displayOrder: number,
  fallbackSubject: string
): SectionQuestion {
  return {
    questionId: question.id,
    displayOrder,
    points: question.score,
    snapshot: {
      type: question.type,
      subject: question.subject || fallbackSubject,
      chapter: question.chapter,
      difficulty: question.difficulty,
      content: question.content,
      contentImages: [...question.contentImages],
      options: question.options.map((option) => ({ ...option })),
      correctAnswer: Array.isArray(question.correctAnswer)
        ? [...question.correctAnswer]
        : question.correctAnswer,
      blankAnswers: [...question.blankAnswers],
      explanation: question.explanation,
      tags: [...question.tags],
      score: question.score
    }
  }
}
