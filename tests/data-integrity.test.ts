import assert from 'node:assert/strict'
import test from 'node:test'
import {
  findMissingLegacyQuestionReferences,
  getLegacyQuestionUsage
} from '../src/main/services/data-integrity'
import type { ExamPaper, QuestionSnapshot } from '../src/main/storage/store'

const snapshot: QuestionSnapshot = {
  type: 'single_choice',
  subject: '数学',
  chapter: '',
  difficulty: 3,
  content: '快照题目',
  contentImages: [],
  options: [],
  correctAnswer: 'A',
  blankAnswers: [],
  explanation: '',
  tags: [],
  score: 2
}

const exam: ExamPaper = {
  id: 'exam-1',
  title: '兼容性试卷',
  subject: '数学',
  duration: 60,
  totalScore: 4,
  sections: [
    {
      id: 'section-1',
      title: '选择题',
      description: '',
      sortOrder: 1,
      questions: [
        { questionId: 'legacy-question', displayOrder: 1, points: 2 },
        { questionId: 'snapshot-question', displayOrder: 2, points: 2, snapshot }
      ]
    }
  ],
  pageConfig: {
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 20, right: 20, bottom: 20, left: 20 },
    showAnswerKey: true,
    showScoreBox: true,
    headerFontSize: 20
  },
  subtitle: '',
  schoolName: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z'
}

test('只有旧版无快照题目会阻止从题库删除', () => {
  const usage = getLegacyQuestionUsage([exam], new Set(['legacy-question', 'snapshot-question']))

  assert.equal(usage.get('legacy-question'), 1)
  assert.equal(usage.has('snapshot-question'), false)
})

test('导入校验只要求补齐旧版无快照引用', () => {
  assert.deepEqual(findMissingLegacyQuestionReferences([exam], new Set()), ['legacy-question'])
  assert.deepEqual(findMissingLegacyQuestionReferences([exam], new Set(['legacy-question'])), [])
})
