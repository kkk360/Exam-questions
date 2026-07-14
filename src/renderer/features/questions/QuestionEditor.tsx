import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Card,
  Form,
  Input,
  Select,
  Radio,
  InputNumber,
  Button,
  Space,
  Rate,
  App,
  Divider,
  Row,
  Col
} from 'antd'
import { PlusOutlined, MinusCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useQuestionStore } from '../../stores/questionStore'
import { QUESTION_TYPE_LABELS, type AppConfig } from '../../types'
import FormulaEditor from '../../components/FormulaEditor/FormulaEditor'

const defaultOptionLabels = ['A', 'B', 'C', 'D']
const subjects = ['数学', '物理', '化学', '生物', '语文', '英语', '历史', '地理', '政治']

const QuestionEditor: React.FC = () => {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { message } = App.useApp()
  const { createQuestion, updateQuestion } = useQuestionStore()
  const [form] = Form.useForm()
  const [questionType, setQuestionType] = useState<string>('single_choice')
  const [saving, setSaving] = useState(false)
  const [config, setConfig] = useState<AppConfig | null>(null)
  const isEdit = Boolean(id)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const appConfig = await window.electron.system.getConfig()
      if (cancelled) return
      setConfig(appConfig)

      if (id) {
        const q = await window.electron.questions.getById(id)
        if (cancelled) return
        if (q) {
          form.setFieldsValue({
            type: q.type,
            subject: q.subject,
            difficulty: q.difficulty,
            content: q.content,
            options: q.options || [],
            correctAnswer: q.correctAnswer,
            blankAnswers: q.blankAnswers || [''],
            explanation: q.explanation,
            tags: q.tags,
            score: q.score,
            chapter: q.chapter
          })
          setQuestionType(q.type)
        }
      } else {
        form.setFieldsValue({
          type: 'single_choice',
          subject: appConfig.preferences.defaultSubject || undefined,
          difficulty: appConfig.preferences.defaultDifficulty || 3,
          score: 5,
          options: defaultOptionLabels.map((label) => ({ label, content: '' })),
          blankAnswers: ['']
        })
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [form, id])

  const handleTypeChange = (type: string) => {
    setQuestionType(type)
    if (type === 'single_choice' || type === 'multiple_choice') {
      const currentOptions = form.getFieldValue('options')
      if (!currentOptions || currentOptions.length === 0) {
        form.setFieldValue(
          'options',
          defaultOptionLabels.map((label) => ({ label, content: '' }))
        )
      }
    }
  }

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)

      const isChoice = values.type === 'single_choice' || values.type === 'multiple_choice'
      const options = isChoice
        ? (values.options || []).map((option: { content: string }, index: number) => ({
            ...option,
            label: String.fromCharCode(65 + index)
          }))
        : []

      const data = {
        type: values.type,
        subject: values.subject || '',
        chapter: values.chapter || '',
        difficulty: values.difficulty ?? 3,
        content: values.content || '',
        contentImages: [],
        options,
        correctAnswer: isChoice
          ? values.correctAnswer || (values.type === 'multiple_choice' ? [] : '')
          : '',
        blankAnswers: values.type === 'fill_blank' ? values.blankAnswers || [] : [],
        explanation: values.explanation || '',
        tags: values.tags || [],
        score: values.score ?? 0
      }

      if (isEdit && id) {
        await updateQuestion(id, data)
        message.success('题目已更新')
      } else {
        await createQuestion(data)
        message.success('题目已创建')
      }

      if (config) {
        const recentSubjects = values.subject
          ? [
              values.subject,
              ...config.preferences.recentSubjects.filter((item) => item !== values.subject)
            ].slice(0, 10)
          : config.preferences.recentSubjects
        const newTags = (values.tags || []) as string[]
        const recentTags = [...new Set([...newTags, ...config.preferences.recentTags])].slice(0, 20)
        const updated = await window.electron.system.updateConfig({
          preferences: { ...config.preferences, recentSubjects, recentTags }
        })
        setConfig(updated)
      }
      navigate('/questions')
    } catch (e: any) {
      if (e.errorFields) return
      message.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/questions')}>
            返回
          </Button>
          <div>
            <h2>{isEdit ? '编辑题目' : '新建题目'}</h2>
          </div>
        </Space>
        <Space>
          <Button onClick={() => navigate('/questions')}>取消</Button>
          <Button type="primary" loading={saving} onClick={handleSave}>
            保存题目
          </Button>
        </Space>
      </div>

      <Form form={form} layout="vertical">
        <Row gutter={20}>
          <Col span={16}>
            <Card title="题目内容" style={{ marginBottom: 16 }}>
              <Form.Item
                name="content"
                label="题干"
                rules={[{ required: true, message: '请输入题干' }]}
                extra="支持 LaTeX 公式：$行内公式$ 或 $$块级公式$$"
              >
                <FormulaEditor
                  rows={5}
                  placeholder="输入题干内容，支持 LaTeX 公式，如：计算 $\int_0^1 x^2 dx$ 的值"
                  showPreview={config?.preferences.latexPreviewEnabled ?? true}
                />
              </Form.Item>

              {(questionType === 'single_choice' || questionType === 'multiple_choice') && (
                <>
                  <Divider
                    titlePlacement="left"
                    plain
                    style={{
                      borderColor: 'var(--border-color)',
                      fontSize: 13,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    选项设置
                  </Divider>
                  <Form.List name="options">
                    {(fields, { add, remove }) => (
                      <>
                        {fields.map((field, index) => (
                          <Space
                            key={field.key}
                            align="baseline"
                            style={{ display: 'flex', marginBottom: 8 }}
                          >
                            <span
                              style={{
                                fontWeight: 600,
                                width: 28,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'var(--fill-tertiary, #f3f4f6)',
                                borderRadius: 6,
                                fontSize: 12
                              }}
                            >
                              {String.fromCharCode(65 + index)}
                            </span>
                            <Form.Item
                              {...field}
                              name={[field.name, 'content']}
                              rules={[{ required: true, message: '请输入选项内容' }]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input
                                placeholder={`选项 ${String.fromCharCode(65 + index)}`}
                                style={{ width: 460 }}
                              />
                            </Form.Item>
                            <Form.Item
                              {...field}
                              name={[field.name, 'label']}
                              initialValue={String.fromCharCode(65 + index)}
                              hidden
                            >
                              <Input />
                            </Form.Item>
                            {fields.length > 2 && (
                              <MinusCircleOutlined
                                onClick={() => remove(field.name)}
                                style={{ color: 'var(--text-tertiary)' }}
                              />
                            )}
                          </Space>
                        ))}
                        <Button
                          type="dashed"
                          onClick={() =>
                            add({ label: String.fromCharCode(65 + fields.length), content: '' })
                          }
                          icon={<PlusOutlined />}
                          style={{ width: '100%', marginTop: 4 }}
                          disabled={fields.length >= 8}
                        >
                          添加选项
                        </Button>
                      </>
                    )}
                  </Form.List>

                  <Form.Item
                    name="correctAnswer"
                    label="正确答案"
                    rules={[{ required: true, message: '请选择正确答案' }]}
                    style={{ marginTop: 16 }}
                  >
                    {questionType === 'single_choice' ? (
                      <Radio.Group>
                        <Form.List name="options">
                          {(fields) =>
                            fields.map((field, index) => (
                              <Radio key={field.key} value={String.fromCharCode(65 + index)}>
                                {String.fromCharCode(65 + index)}
                              </Radio>
                            ))
                          }
                        </Form.List>
                      </Radio.Group>
                    ) : (
                      <Select
                        mode="multiple"
                        placeholder="选择正确答案（可多选）"
                        style={{ width: 300 }}
                        options={Array.from({ length: 8 }, (_, i) => ({
                          label: String.fromCharCode(65 + i),
                          value: String.fromCharCode(65 + i)
                        })).slice(0, form.getFieldValue('options')?.length || 4)}
                      />
                    )}
                  </Form.Item>
                </>
              )}

              {questionType === 'fill_blank' && (
                <>
                  <Divider
                    titlePlacement="left"
                    plain
                    style={{
                      borderColor: 'var(--border-color)',
                      fontSize: 13,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    填空答案
                  </Divider>
                  <Form.List name="blankAnswers">
                    {(fields, { add, remove }) => (
                      <>
                        {fields.map((field) => (
                          <Space
                            key={field.key}
                            align="baseline"
                            style={{ display: 'flex', marginBottom: 8 }}
                          >
                            <Form.Item
                              {...field}
                              rules={[{ required: true, message: '请输入答案' }]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input
                                placeholder="填空答案（支持多个可接受答案）"
                                style={{ width: 500 }}
                              />
                            </Form.Item>
                            {fields.length > 1 && (
                              <MinusCircleOutlined
                                onClick={() => remove(field.name)}
                                style={{ color: 'var(--text-tertiary)' }}
                              />
                            )}
                          </Space>
                        ))}
                        <Button
                          type="dashed"
                          onClick={() => add('')}
                          icon={<PlusOutlined />}
                          style={{ width: '100%', marginTop: 4 }}
                        >
                          添加可接受答案
                        </Button>
                      </>
                    )}
                  </Form.List>
                </>
              )}

              <Divider
                titlePlacement="left"
                plain
                style={{
                  borderColor: 'var(--border-color)',
                  fontSize: 13,
                  color: 'var(--text-secondary)'
                }}
              >
                解析
              </Divider>

              <Form.Item name="explanation" label="解析说明">
                <FormulaEditor
                  rows={4}
                  placeholder="输入题目解析（可选）"
                  showPreview={config?.preferences.latexPreviewEnabled ?? true}
                />
              </Form.Item>
            </Card>
          </Col>

          <Col span={8}>
            <Card title="题目属性" style={{ marginBottom: 16 }}>
              <Form.Item
                name="type"
                label="题型"
                rules={[{ required: true, message: '请选择题型' }]}
              >
                <Radio.Group onChange={(e) => handleTypeChange(e.target.value)}>
                  <Space direction="vertical" size={8}>
                    {Object.entries(QUESTION_TYPE_LABELS).map(([key, label]) => (
                      <Radio key={key} value={key} style={{ fontSize: 13 }}>
                        {label}
                      </Radio>
                    ))}
                  </Space>
                </Radio.Group>
              </Form.Item>

              <Form.Item name="subject" label="学科">
                <Select
                  placeholder="选择学科"
                  allowClear
                  showSearch
                  options={[
                    ...new Set([...subjects, ...(config?.preferences.recentSubjects || [])])
                  ].map((value) => ({ value }))}
                />
              </Form.Item>

              <Form.Item name="difficulty" label="难度等级">
                <Rate count={5} />
              </Form.Item>

              <Form.Item name="score" label="默认分值">
                <InputNumber min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>

              <Form.Item name="chapter" label="章节/知识点">
                <Input placeholder="如：第三章 函数与方程" />
              </Form.Item>

              <Form.Item name="tags" label="标签">
                <Select
                  mode="tags"
                  placeholder="输入标签后按回车"
                  style={{ width: '100%' }}
                  tokenSeparators={[',']}
                  options={(config?.preferences.recentTags || []).map((value) => ({ value }))}
                />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>
    </div>
  )
}

export default QuestionEditor
