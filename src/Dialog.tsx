// 画面の上に重ねて出す窓。入力用（FormDialog）と確認用（ConfirmDialog）
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type FrameProps = {
  title: string
  children: ReactNode
  onClose: () => void
}

function Frame({ title, children, onClose }: FrameProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-96 max-w-[90vw] rounded bg-white p-6 text-ink backdrop:bg-black/50"
    >
      <h2 className="mb-4 font-title text-2xl">{title}</h2>
      {children}
    </dialog>
  )
}

export type Field = {
  key: string
  label: string
  value: string
  hint?: string
  required?: boolean
  options?: { value: string; label: string }[]
}

type FormProps = {
  title: string
  fields: Field[]
  onSubmit: (values: Record<string, string>) => Promise<void>
  onClose: () => void
}

export function FormDialog({ title, fields, onSubmit, onClose }: FormProps) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.value])))
  const [error, setError] = useState('')
  const [isSending, setIsSending] = useState(false)

  async function submit() {
    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
    const missing = fields.find((f) => f.required && trimmed[f.key] === '')
    if (missing) return setError(`「${missing.label}」を入れてください`)

    setIsSending(true)
    try {
      await onSubmit(trimmed)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存できませんでした')
      setIsSending(false)
    }
  }

  const inputClass = 'mt-1 w-full rounded border border-stone-400 bg-white px-3 py-2 font-normal'

  return (
    <Frame title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        {fields.map((f) => (
          <label key={f.key} className="block text-sm font-bold">
            {f.label}
            {f.options ? (
              <select
                className={inputClass}
                value={values[f.key]}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              >
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={inputClass}
                value={values[f.key]}
                placeholder={f.hint}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              />
            )}
          </label>
        ))}

        {error && (
          <p role="alert" className="text-sm font-bold text-accent">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="rounded border border-stone-400 px-4 py-2" onClick={onClose}>
            やめる
          </button>
          <button className="rounded bg-ink px-4 py-2 font-bold text-white disabled:opacity-50" disabled={isSending}>
            保存
          </button>
        </div>
      </form>
    </Frame>
  )
}

type ConfirmProps = {
  message: string
  onOk: () => Promise<void>
  onClose: () => void
}

export function ConfirmDialog({ message, onOk, onClose }: ConfirmProps) {
  const [error, setError] = useState('')
  const [isSending, setIsSending] = useState(false)

  async function ok() {
    setIsSending(true)
    try {
      await onOk()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '削除できませんでした')
      setIsSending(false)
    }
  }

  return (
    <Frame title="本当に消しますか？" onClose={onClose}>
      <p>{message}</p>
      <p className="mt-1 text-sm text-stone-600">消すと元に戻せません。</p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-accent">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button autoFocus className="rounded border border-stone-400 px-4 py-2" onClick={onClose}>
          やめる
        </button>
        <button
          className="rounded bg-accent px-4 py-2 font-bold text-white disabled:opacity-50"
          disabled={isSending}
          onClick={() => void ok()}
        >
          消す
        </button>
      </div>
    </Frame>
  )
}
