// 画面からAPIを呼ぶファイル。
// 自動保存もここでやる（少し待ってからまとめて送り、失敗したら送り直す）

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export class ApiError extends Error {
  status = 0
}

// 順番が入れ替わらないように、1つ終わってから次を送る
let last: Promise<unknown> = Promise.resolve()

export function request<T>(method: Method, path: string, data?: object): Promise<T> {
  const result = last.then(() => send<T>(method, path, data))
  last = result.catch(() => {})
  return result
}

async function send<T>(method: Method, path: string, data?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  }).catch(() => {
    // npm run dev が止まっていて、つながらないとき
    const error = new ApiError('つながりません。ターミナルで npm run dev が動いているか確認してください')
    error.status = 503
    throw error
  })
  const json = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new ApiError(json.message ?? 'サーバーにつながりません')
    error.status = response.status
    throw error
  }
  return json as T
}

// ---------- 自動保存 ----------

type Job = {
  method: 'PUT' | 'DELETE'
  data: object
  timer: ReturnType<typeof setTimeout>
}

const jobs = new Map<string, Job>() // まだ送っていないもの
const failed = new Set<string>() // 送れなかったもの

let onStatus: (hasFailed: boolean) => void = () => {}
let onReject: (message: string) => void = () => {}

export function watchSaving(status: typeof onStatus, reject: typeof onReject) {
  onStatus = status
  onReject = reject
}

// wait ミリ秒後に保存する。待っている間に同じ相手への変更が来たら、1つにまとめる
export function saveLater(path: string, data: object, wait: number, method: Job['method'] = 'PUT') {
  const before = jobs.get(path)
  if (before) clearTimeout(before.timer)
  jobs.set(path, {
    method,
    data: { ...before?.data, ...data },
    timer: setTimeout(() => void run(path), wait),
  })
}

async function run(path: string) {
  const job = jobs.get(path)
  if (!job) return
  clearTimeout(job.timer)
  jobs.delete(path)

  try {
    await request(job.method, path, job.method === 'PUT' ? job.data : undefined)
    failed.delete(path)
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      // 内容が正しくないとき。送り直しても同じなので、知らせて終わる
      failed.delete(path)
      onReject(error.message)
    } else {
      // サーバーが止まっているとき。5秒後にもう一度送る
      failed.add(path)
      const newer = jobs.get(path)
      saveLater(path, { ...job.data, ...newer?.data }, 5000, newer?.method ?? job.method)
    }
  }
  onStatus(failed.size > 0)
}

// 待っているものを、今すぐ全部送る。全部送れたら true
export async function flush(): Promise<boolean> {
  await Promise.all([...jobs.keys()].map(run))
  return failed.size === 0
}

// ページを閉じるとき用。閉じたあとも送り終わるまで続けてもらう
export function flushOnClose() {
  for (const [path, job] of jobs) {
    void fetch(`/api${path}`, {
      method: job.method,
      headers: { 'Content-Type': 'application/json' },
      body: job.method === 'PUT' ? JSON.stringify(job.data) : undefined,
      keepalive: true,
    })
  }
}
