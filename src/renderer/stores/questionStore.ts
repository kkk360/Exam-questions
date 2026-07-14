import { create } from 'zustand'
import type { Question, QuestionFilters } from '../types'

interface QuestionStore {
  questions: Question[]
  filters: QuestionFilters
  loading: boolean
  setQuestions: (questions: Question[]) => void
  setFilters: (filters: QuestionFilters) => void
  setLoading: (loading: boolean) => void
  fetchQuestions: (filters?: QuestionFilters) => Promise<void>
  createQuestion: (data: any) => Promise<Question>
  updateQuestion: (id: string, data: any) => Promise<void>
  deleteQuestion: (id: string) => Promise<void>
  batchDelete: (ids: string[]) => Promise<{ deleted: number; blocked: number }>
}

export const useQuestionStore = create<QuestionStore>((set, get) => ({
  questions: [],
  filters: {},
  loading: false,

  setQuestions: (questions) => set({ questions }),
  setFilters: (filters) => set({ filters }),
  setLoading: (loading) => set({ loading }),

  fetchQuestions: async (filters) => {
    set({ loading: true })
    try {
      const questions = await window.electron.questions.list(filters || get().filters)
      set({ questions })
    } finally {
      set({ loading: false })
    }
  },

  createQuestion: async (data) => {
    const question = await window.electron.questions.create(data)
    set({ questions: [...get().questions, question] })
    return question
  },

  updateQuestion: async (id, data) => {
    const updated = await window.electron.questions.update(id, data)
    if (updated) {
      set({
        questions: get().questions.map((q) => (q.id === id ? updated : q))
      })
    }
  },

  deleteQuestion: async (id) => {
    const result = await window.electron.questions.delete(id)
    if (!result.deleted) {
      if (result.usedBy > 0) {
        throw new Error(`该题目仍被 ${result.usedBy} 处旧版试卷引用，请先打开并保存相关试卷`)
      }
      throw new Error('题目不存在或已被删除')
    }
    set({ questions: get().questions.filter((q) => q.id !== id) })
  },

  batchDelete: async (ids) => {
    const result = await window.electron.questions.batchDelete(ids)
    const idSet = new Set(result.deletedIds)
    set({ questions: get().questions.filter((q) => !idSet.has(q.id)) })
    return { deleted: result.deletedIds.length, blocked: result.blockedIds.length }
  }
}))
