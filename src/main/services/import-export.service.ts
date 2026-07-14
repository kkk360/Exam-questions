import { dialog } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import {
  getAnswerKeys,
  getExams,
  getQuestions,
  saveAnswerKeys,
  saveExams,
  saveQuestions,
  type AnswerKey,
  type ExamPaper,
  type Question
} from '../storage/store'
import { findMissingLegacyQuestionReferences } from './data-integrity'

interface ImportResult {
  success: number
  skipped: number
  errors: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isQuestion(value: unknown): value is Question {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.type === 'string' &&
    typeof value.content === 'string' &&
    Array.isArray(value.options) &&
    Array.isArray(value.blankAnswers) &&
    Array.isArray(value.tags)
  )
}

function isExam(value: unknown): value is ExamPaper {
  if (!isRecord(value) || typeof value.id !== 'string' || !Array.isArray(value.sections)) {
    return false
  }
  return value.sections.every(
    (section) =>
      isRecord(section) &&
      typeof section.id === 'string' &&
      Array.isArray(section.questions) &&
      section.questions.every(
        (question) => isRecord(question) && typeof question.questionId === 'string'
      )
  )
}

function isAnswerKey(value: unknown): value is AnswerKey {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.examId === 'string' &&
    Array.isArray(value.sections)
  )
}

function mergeById<T extends { id: string }>(current: T[], imported: T[]): T[] {
  const merged = [...current]
  const ids = new Set(current.map((item) => item.id))
  for (const item of imported) {
    if (!ids.has(item.id)) {
      ids.add(item.id)
      merged.push(item)
    }
  }
  return merged
}

export function importQuestions(filePath: string): ImportResult {
  try {
    const raw = readFileSync(filePath, 'utf-8')
    const data = JSON.parse(raw)

    if (!isRecord(data) || !Array.isArray(data.questions)) {
      return { success: 0, skipped: 0, errors: ['Invalid format: missing questions array'] }
    }

    if (!data.questions.every(isQuestion)) {
      return { success: 0, skipped: 0, errors: ['题库文件包含无效题目，未导入任何数据'] }
    }

    const store = getQuestions()
    const existingIds = new Set(store.questions.map((q) => q.id))
    let success = 0
    let skipped = 0

    for (const q of data.questions) {
      if (existingIds.has(q.id)) {
        skipped++
      } else {
        store.questions.push(q)
        success++
      }
    }

    if (success > 0) saveQuestions(store)
    return { success, skipped, errors: [] }
  } catch (e: any) {
    return { success: 0, skipped: 0, errors: [e.message] }
  }
}

export function exportQuestions(filePath: string, ids?: string[]): void {
  const { questions } = getQuestions()
  let toExport = questions
  if (ids && ids.length > 0) {
    const idSet = new Set(ids)
    toExport = questions.filter((q) => idSet.has(q.id))
  }
  const data = JSON.stringify({ version: 2, questions: toExport }, null, 2)
  writeFileSync(filePath, data, 'utf-8')
}

export function importExams(filePath: string, overwrite?: boolean): ImportResult {
  try {
    const raw = readFileSync(filePath, 'utf-8')
    const data = JSON.parse(raw)

    if (!isRecord(data) || !Array.isArray(data.exams)) {
      return { success: 0, skipped: 0, errors: ['Invalid format: missing exams array'] }
    }

    if (!data.exams.every(isExam)) {
      return { success: 0, skipped: 0, errors: ['备份文件包含无效试卷，未导入任何数据'] }
    }

    const importedQuestions = Array.isArray(data.questions) ? data.questions : []
    const importedAnswerKeys = Array.isArray(data.answerKeys) ? data.answerKeys : []
    if (!importedQuestions.every(isQuestion) || !importedAnswerKeys.every(isAnswerKey)) {
      return { success: 0, skipped: 0, errors: ['备份文件包含无效关联数据，未导入任何数据'] }
    }

    const isFullBackup = data.kind === 'smart-exam-backup' && data.scope === 'all'
    const currentQuestions = getQuestions()
    const availableQuestionIds = new Set(
      (overwrite && isFullBackup
        ? importedQuestions
        : [...currentQuestions.questions, ...importedQuestions]
      ).map((question) => question.id)
    )
    const missingReferences = findMissingLegacyQuestionReferences(data.exams, availableQuestionIds)
    if (missingReferences.length > 0) {
      const examples = [...new Set(missingReferences)].slice(0, 5).join('、')
      return {
        success: 0,
        skipped: 0,
        errors: [`备份缺少试卷所需题目（${examples}），未导入任何数据`]
      }
    }

    const store = getExams()
    const answerKeyStore = getAnswerKeys()
    let success = 0
    let skipped = 0

    if (overwrite && isFullBackup) {
      store.exams = data.exams
      currentQuestions.questions = importedQuestions
      answerKeyStore.answerKeys = importedAnswerKeys
      success = data.exams.length
      saveQuestions(currentQuestions)
      saveAnswerKeys(answerKeyStore)
    } else if (overwrite) {
      store.exams = data.exams
      currentQuestions.questions = mergeById(currentQuestions.questions, importedQuestions)
      answerKeyStore.answerKeys = mergeById(answerKeyStore.answerKeys, importedAnswerKeys)
      success = data.exams.length
      saveQuestions(currentQuestions)
      saveAnswerKeys(answerKeyStore)
    } else {
      const existingIds = new Set(store.exams.map((e) => e.id))
      for (const exam of data.exams) {
        if (existingIds.has(exam.id)) {
          skipped++
        } else {
          store.exams.push(exam)
          success++
        }
      }
      currentQuestions.questions = mergeById(currentQuestions.questions, importedQuestions)
      answerKeyStore.answerKeys = mergeById(answerKeyStore.answerKeys, importedAnswerKeys)
      saveQuestions(currentQuestions)
      saveAnswerKeys(answerKeyStore)
    }

    if (overwrite || success > 0) saveExams(store)
    return { success, skipped, errors: [] }
  } catch (e: any) {
    return { success: 0, skipped: 0, errors: [e.message] }
  }
}

export function exportExams(filePath: string, ids?: string[]): void {
  const { exams } = getExams()
  let toExport = exams
  if (ids && ids.length > 0) {
    const idSet = new Set(ids)
    toExport = exams.filter((e) => idSet.has(e.id))
  }
  const scope = ids && ids.length > 0 ? 'selected' : 'all'
  const examIds = new Set(toExport.map((exam) => exam.id))
  const referencedQuestionIds = new Set(
    toExport.flatMap((exam) =>
      exam.sections.flatMap((section) => section.questions.map((question) => question.questionId))
    )
  )
  const questions =
    scope === 'all'
      ? getQuestions().questions
      : getQuestions().questions.filter((question) => referencedQuestionIds.has(question.id))
  const answerKeys = getAnswerKeys().answerKeys.filter((key) => examIds.has(key.examId))
  const data = JSON.stringify(
    {
      kind: 'smart-exam-backup',
      version: 2,
      scope,
      exportedAt: new Date().toISOString(),
      exams: toExport,
      questions,
      answerKeys
    },
    null,
    2
  )
  writeFileSync(filePath, data, 'utf-8')
}

export async function showSaveDialog(
  defaultName: string,
  filters: { name: string; extensions: string[] }[]
): Promise<string | null> {
  const result = await dialog.showSaveDialog({
    defaultPath: defaultName,
    filters
  })
  return result.canceled ? null : result.filePath || null
}

export async function showOpenDialog(
  filters: { name: string; extensions: string[] }[]
): Promise<string | null> {
  const result = await dialog.showOpenDialog({
    filters,
    properties: ['openFile']
  })
  return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0]
}
