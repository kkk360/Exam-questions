import type { ExamPaper } from '../storage/store'

export function getLegacyQuestionUsage(
  exams: ExamPaper[],
  questionIds: Set<string>
): Map<string, number> {
  const usage = new Map<string, number>()
  for (const exam of exams) {
    for (const section of exam.sections) {
      for (const question of section.questions) {
        if (questionIds.has(question.questionId) && !question.snapshot) {
          usage.set(question.questionId, (usage.get(question.questionId) || 0) + 1)
        }
      }
    }
  }
  return usage
}

export function findMissingLegacyQuestionReferences(
  exams: ExamPaper[],
  availableQuestionIds: Set<string>
): string[] {
  return exams.flatMap((exam) =>
    exam.sections.flatMap((section) =>
      section.questions
        .filter((question) => !question.snapshot && !availableQuestionIds.has(question.questionId))
        .map((question) => question.questionId)
    )
  )
}
