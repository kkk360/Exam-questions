import assert from 'node:assert/strict'
import test from 'node:test'
import { createPaperQuestion, createSectionQuestion } from '../src/renderer/features/exam/examData'
import type { Question } from '../src/renderer/types'

const sourceQuestion: Question = {
  id: 'question-1',
  type: 'multiple_choice',
  subject: '数学',
  chapter: '集合',
  difficulty: 4,
  content: '选择正确的集合',
  contentImages: ['image.png'],
  options: [
    { label: 'A', content: '选项 A' },
    { label: 'B', content: '选项 B' }
  ],
  correctAnswer: ['A'],
  blankAnswers: [],
  explanation: '解析',
  tags: ['期中'],
  score: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z'
}

test('试卷题目保存完整快照并与题库对象隔离', () => {
  const paperQuestion = createPaperQuestion(sourceQuestion.id, 8, sourceQuestion, '语文')
  const sectionQuestion = createSectionQuestion(paperQuestion, 2, '语文')

  assert.equal(sectionQuestion.questionId, sourceQuestion.id)
  assert.equal(sectionQuestion.points, 8)
  assert.equal(sectionQuestion.displayOrder, 2)
  assert.deepEqual(sectionQuestion.snapshot, {
    type: 'multiple_choice',
    subject: '数学',
    chapter: '集合',
    difficulty: 4,
    content: '选择正确的集合',
    contentImages: ['image.png'],
    options: [
      { label: 'A', content: '选项 A' },
      { label: 'B', content: '选项 B' }
    ],
    correctAnswer: ['A'],
    blankAnswers: [],
    explanation: '解析',
    tags: ['期中'],
    score: 8
  })

  paperQuestion.options[0].content = '试卷内修改'
  paperQuestion.tags.push('试卷标签')
  assert.equal(sourceQuestion.options[0].content, '选项 A')
  assert.deepEqual(sourceQuestion.tags, ['期中'])
  assert.equal(sectionQuestion.snapshot?.options[0].content, '选项 A')
  assert.deepEqual(sectionQuestion.snapshot?.tags, ['期中'])
})

test('找不到题库记录时仍可为旧版引用生成可编辑占位题目', () => {
  const question = createPaperQuestion('missing-question', 3, undefined, '物理')

  assert.equal(question.id, 'missing-question')
  assert.equal(question.subject, '物理')
  assert.equal(question.score, 3)
  assert.equal(question.content, '')
})
