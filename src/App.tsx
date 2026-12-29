// 画面全体。データはここで持ち、左・真ん中・右の部品に渡す
import { useEffect, useRef, useState } from 'react'
import { flush, flushOnClose, request, saveLater, watchSaving } from './api'
import Board from './Board'
import ChestPanel from './ChestPanel'
import { copyText } from './clipboard'
import { ConfirmDialog, FormDialog } from './Dialog'
import type { Field } from './Dialog'
import { makeExportText } from './exportText'
import SettingsPanel from './SettingsPanel'
import Sidebar from './Sidebar'
import type { Block, Cell, ChestItem, Page, Score, Tag, World } from './types'

// 開いている窓
type OpenDialog =
  | { kind: 'form'; title: string; fields: Field[]; onSubmit: (values: Record<string, string>) => Promise<void> }
  | { kind: 'confirm'; message: string; onOk: () => Promise<void> }

// 一覧の中の、同じidのものを差し替える
function replace<T extends { id: number }>(list: T[], next: T): T[] {
  return list.map((one) => (one.id === next.id ? next : one))
}

function without<T extends { id: number }>(list: T[], id: number): T[] {
  return list.filter((one) => one.id !== id)
}

// 前に開いていたページを覚えておく（使えない環境でも動くように try で囲む）
function rememberPage(id: number) {
  try {
    localStorage.setItem('pageId', String(id))
  } catch {
    // 覚えられなくても問題ない
  }
}

function rememberedPage(): number {
  try {
    return Number(localStorage.getItem('pageId'))
  } catch {
    return 0
  }
}

function App() {
  // ---------- データ ----------
  const [worlds, setWorlds] = useState<World[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [scores, setScores] = useState<Score[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [items, setItems] = useState<ChestItem[]>([])

  // ---------- 画面の状態 ----------
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [worldId, setWorldId] = useState<number | null>(null)
  const [pageId, setPageId] = useState<number | null>(null)
  const [loadedPageId, setLoadedPageId] = useState<number | null>(null)
  const [cell, setCell] = useState<Cell | null>(null)
  const [warning, setWarning] = useState('')
  const [toast, setToast] = useState('')
  const [hasUnsaved, setHasUnsaved] = useState(false)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const world = worlds.find((w) => w.id === worldId)
  const page = pages.find((p) => p.id === pageId)
  const block = cell ? blocks.find((b) => b.x === cell.x && b.z === cell.z) : undefined

  function showToast(message: string) {
    clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = setTimeout(() => setToast(''), 2500)
  }

  // ---------- 読み込み ----------

  // サイトを開いたとき
  useEffect(() => {
    let isAlive = true
    request<{ worlds: World[]; pages: Page[] }>('GET', '/worlds')
      .then((data) => {
        if (!isAlive) return
        setWorlds(data.worlds)
        setPages(data.pages)
        const first = data.pages.find((p) => p.id === rememberedPage()) ?? data.pages[0]
        setWorldId(first?.worldId ?? data.worlds[0]?.id ?? null)
        setPageId(first?.id ?? null)
        setStatus('ready')
      })
      .catch(() => isAlive && setStatus('error'))

    watchSaving(setHasUnsaved, showToast)
    window.addEventListener('pagehide', flushOnClose)
    return () => {
      isAlive = false
      window.removeEventListener('pagehide', flushOnClose)
    }
  }, [])

  // フォルダが変わったとき
  useEffect(() => {
    if (worldId === null) return
    let isAlive = true
    request<{ scores: Score[]; tags: Tag[] }>('GET', `/worlds/${worldId}`)
      .then((data) => {
        if (!isAlive) return
        setScores(data.scores)
        setTags(data.tags)
      })
      .catch(() => isAlive && setStatus('error'))
    return () => {
      isAlive = false
    }
  }, [worldId])

  // ページが変わったとき
  useEffect(() => {
    if (pageId === null) return
    let isAlive = true
    rememberPage(pageId)
    request<{ blocks: Block[]; items: ChestItem[] }>('GET', `/pages/${pageId}`)
      .then((data) => {
        if (!isAlive) return
        setBlocks(data.blocks)
        setItems(data.items)
        setLoadedPageId(pageId)
      })
      .catch(() => isAlive && setStatus('error'))
    return () => {
      isAlive = false
    }
  }, [pageId])

  // ---------- 開く・選ぶ ----------

  // 切り替える前に、待っている保存を送る。送れなければ切り替えない
  async function openPage(nextWorldId: number | null, nextPageId: number | null) {
    if (!(await flush())) return showToast('まだ保存できていないので、切り替えられません')
    if (nextWorldId !== worldId) {
      setScores([])
      setTags([])
    }
    if (nextPageId !== pageId) {
      setBlocks([])
      setItems([])
      setLoadedPageId(null)
    }
    setWorldId(nextWorldId)
    setPageId(nextPageId)
    setCell(null)
    setWarning('')
  }

  function firstPageOf(id: number, list = pages) {
    return list.find((p) => p.worldId === id)?.id ?? null
  }

  function selectCell(next: Cell) {
    void flush()
    setCell(next)
    setWarning('')
  }

  // ---------- ブロック ----------

  async function addBlock() {
    if (!cell || pageId === null) return
    try {
      const added = await request<Block>('POST', '/blocks', { pageId, ...cell })
      setBlocks((list) => [...list, added])
    } catch (e) {
      showToast(e instanceof Error ? e.message : '追加できませんでした')
    }
  }

  // 画面をすぐ変えて、保存は wait ミリ秒後にする
  function changeBlock(changes: Partial<Block>, wait: number) {
    if (!block) return
    setBlocks((list) => list.map((b) => (b.id === block.id ? { ...b, ...changes } : b)))
    saveLater(`/blocks/${block.id}`, changes, wait)
  }

  async function moveBlock(target: Block, to: Cell) {
    if (target.x === to.x && target.z === to.z) return
    if (!(await flush())) return showToast('まだ保存できていないので、動かせません')
    try {
      const moved = await request<Block[]>('PUT', `/blocks/${target.id}/move`, to)
      setBlocks((list) => list.map((b) => moved.find((m) => m.id === b.id) ?? b))
      setCell(to)
      const names = moved.filter((b) => b.command.includes('~')).map((b) => `「${b.name || '名前なし'}」`)
      setWarning(
        names.length > 0 ? `${names.join('と')}のコマンドに ~ が入っています。指す場所がずれていないか確認してください。` : '',
      )
    } catch (e) {
      showToast(e instanceof Error ? e.message : '動かせませんでした')
    }
  }

  function deleteBlock() {
    if (!block) return
    confirm(`「${block.name || '名前なし'}」${block.hasChest ? 'と、上のチェスト' : ''}が消えます。`, async () => {
      await request('DELETE', `/blocks/${block.id}`)
      setBlocks((list) => without(list, block.id))
      setItems((list) => list.filter((item) => item.blockId !== block.id))
      setWarning('')
    })
  }

  // ---------- チェスト ----------

  function changeItem(next: ChestItem) {
    setItems((list) => [...list.filter((item) => item.blockId !== next.blockId || item.slot !== next.slot), next])
    // アイテムの欄を空にしたら、その枠を消す
    saveLater(`/blocks/${next.blockId}/items/${next.slot}`, next, 1000, next.item === '' ? 'DELETE' : 'PUT')
  }

  function removeChest() {
    if (!block) return
    const inside = items.filter((item) => item.blockId === block.id)
    confirm(`上のチェストと、中のアイテム${inside.filter((item) => item.item !== '').length}個が消えます。`, async () => {
      for (const item of inside) await request('DELETE', `/blocks/${block.id}/items/${item.slot}`)
      const saved = await request<Block>('PUT', `/blocks/${block.id}`, { hasChest: false, chestName: '' })
      setBlocks((list) => replace(list, saved))
      setItems((list) => list.filter((item) => item.blockId !== block.id))
    })
  }

  // ---------- コピー ----------

  async function copy(text: string, message: string) {
    showToast((await copyText(text)) ? message : 'コピーできませんでした')
  }

  function copyForClaude() {
    if (!world || !page) return
    void copy(makeExportText(world, page, scores, tags, blocks, items), 'コピーしました。Claudeのチャットに貼ってください')
  }

  // ---------- 窓（入力と確認） ----------

  function form(title: string, fields: Field[], onSubmit: (values: Record<string, string>) => Promise<void>) {
    setDialog({ kind: 'form', title, fields, onSubmit })
  }

  function confirm(message: string, onOk: () => Promise<void>) {
    setDialog({
      kind: 'confirm',
      message,
      onOk: async () => {
        // 消す前に、待っている保存を片づける
        if (!(await flush())) throw new Error('まだ保存できていない変更があります。少し待ってください')
        await onOk()
      },
    })
  }

  const worldFields = (w?: World): Field[] => [
    { key: 'name', label: '名前', value: w?.name ?? '', hint: '例：配信ミニゲーム', required: true },
    {
      key: 'edition',
      label: '版',
      value: w?.edition ?? 'bedrock',
      options: [
        { value: 'bedrock', label: '統合版' },
        { value: 'java', label: 'Java版' },
      ],
    },
    { key: 'version', label: 'バージョン', value: w?.version ?? '', hint: 'マイクラのタイトル画面に出る番号' },
  ]

  const pageFields = (p?: Page): Field[] => [
    { key: 'name', label: '名前', value: p?.name ?? '', hint: '例：準備', required: true },
  ]

  const scoreFields = (s?: Score): Field[] => [
    { key: 'objective', label: 'オブジェクト名', value: s?.objective ?? '', hint: '例：game01', required: true },
    { key: 'name', label: '名前（プレイヤーごとの点数なら空）', value: s?.name ?? '', hint: '例：#phase' },
    { key: 'purpose', label: '用途', value: s?.purpose ?? '', hint: '例：1＝準備、2＝本編' },
  ]

  const tagFields = (t?: Tag): Field[] => [
    { key: 'name', label: '名前', value: t?.name ?? '', hint: '例：pve', required: true },
    { key: 'purpose', label: '用途', value: t?.purpose ?? '', hint: '例：参加者につける' },
  ]

  const worldActions = {
    onAdd: () =>
      form('フォルダを追加', worldFields(), async (values) => {
        const added = await request<World>('POST', '/worlds', values)
        const firstPage = await request<Page>('POST', '/pages', { worldId: added.id, name: '1ページ目' })
        setWorlds((list) => [...list, added])
        setPages((list) => [...list, firstPage])
        await openPage(added.id, firstPage.id)
      }),
    onEdit: (target: World) =>
      form('フォルダを編集', worldFields(target), async (values) => {
        const saved = await request<World>('PUT', `/worlds/${target.id}`, values)
        setWorlds((list) => replace(list, saved))
      }),
    onDelete: (target: World) => {
      const count = pages.filter((p) => p.worldId === target.id).length
      confirm(`「${target.name}」と、中の${count}ページ、スコアボード、タグが全部消えます。`, async () => {
        await request('DELETE', `/worlds/${target.id}`)
        const restWorlds = without(worlds, target.id)
        const restPages = pages.filter((p) => p.worldId !== target.id)
        setWorlds(restWorlds)
        setPages(restPages)
        const next = restWorlds[0]?.id ?? null
        await openPage(next, next === null ? null : firstPageOf(next, restPages))
      })
    },
  }

  const pageActions = {
    onAdd: () =>
      form('ページを追加', pageFields(), async (values) => {
        if (worldId === null) return
        const added = await request<Page>('POST', '/pages', { worldId, ...values })
        setPages((list) => [...list, added])
        await openPage(worldId, added.id)
      }),
    onEdit: (target: Page) =>
      form('ページの名前を変える', pageFields(target), async (values) => {
        const saved = await request<Page>('PUT', `/pages/${target.id}`, values)
        setPages((list) => replace(list, saved))
      }),
    onDelete: (target: Page) =>
      confirm(`「${target.name}」と、中の${blocks.length}個のブロックが消えます。`, async () => {
        await request('DELETE', `/pages/${target.id}`)
        const rest = without(pages, target.id)
        setPages(rest)
        await openPage(worldId, firstPageOf(target.worldId, rest))
      }),
  }

  const scoreActions = {
    onAdd: () =>
      form('スコアを追加', scoreFields(), async (values) => {
        const added = await request<Score>('POST', '/scores', { worldId, ...values })
        setScores((list) => [...list, added])
      }),
    onEdit: (target: Score) =>
      form('スコアを編集', scoreFields(target), async (values) => {
        const saved = await request<Score>('PUT', `/scores/${target.id}`, values)
        setScores((list) => replace(list, saved))
      }),
    onDelete: (target: Score) =>
      confirm(`スコア「${target.name || target.objective}」が一覧から消えます。`, async () => {
        await request('DELETE', `/scores/${target.id}`)
        setScores((list) => without(list, target.id))
      }),
  }

  const tagActions = {
    onAdd: () =>
      form('タグを追加', tagFields(), async (values) => {
        const added = await request<Tag>('POST', '/tags', { worldId, ...values })
        setTags((list) => [...list, added])
      }),
    onEdit: (target: Tag) =>
      form('タグを編集', tagFields(target), async (values) => {
        const saved = await request<Tag>('PUT', `/tags/${target.id}`, values)
        setTags((list) => replace(list, saved))
      }),
    onDelete: (target: Tag) =>
      confirm(`タグ「${target.name}」が一覧から消えます。`, async () => {
        await request('DELETE', `/tags/${target.id}`)
        setTags((list) => without(list, target.id))
      }),
  }

  // ---------- 表示 ----------

  if (status === 'loading') return <p className="p-8">読み込んでいます…</p>

  if (status === 'error') {
    return (
      <div className="space-y-3 p-8">
        <p className="font-bold">データを読み込めませんでした</p>
        <p>ターミナルで npm run dev が動いているか確認してください。</p>
        <button className="rounded bg-ink px-4 py-2 font-bold text-white" onClick={() => location.reload()}>
          もう一度読み込む
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-floor text-ink">
      <Sidebar
        worlds={worlds}
        pages={pages}
        scores={scores}
        tags={tags}
        worldId={worldId}
        pageId={pageId}
        onOpenWorld={(id) => id !== worldId && void openPage(id, firstPageOf(id))}
        onOpenPage={(id) => void openPage(worldId, id)}
        world={worldActions}
        page={pageActions}
        score={scoreActions}
        tag={tagActions}
      />

      <main className="min-w-0 flex-1 space-y-3 overflow-y-auto p-4">
        {hasUnsaved && (
          <p role="alert" className="rounded bg-accent px-4 py-2 font-bold text-white">
            保存できませんでした。5秒ごとに送り直しています。この画面は閉じないでください
          </p>
        )}

        {page && world ? (
          <>
            <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
              <h2 className="min-w-0 font-title text-xl break-words">
                {world.name}　{page.name}
              </h2>
              <button className="shrink-0 rounded bg-ink px-4 py-2 font-bold text-white" onClick={copyForClaude} disabled={loadedPageId !== pageId}>
                Claudeに渡す
              </button>
            </div>
            {loadedPageId === pageId && (
              <>
                <Board blocks={blocks} selected={cell} onSelect={selectCell} onMove={(b, to) => void moveBlock(b, to)} />
                <ChestPanel
                  key={block?.id ?? 'none'}
                  block={block}
                  items={items.filter((item) => item.blockId === block?.id)}
                  onChangeBlock={changeBlock}
                  onChangeItem={changeItem}
                  onRemoveChest={removeChest}
                />
              </>
            )}
          </>
        ) : (
          <div className="mx-auto max-w-md space-y-4 pt-24 text-center">
            <p className="font-title text-2xl">{world ? 'ページがありません' : 'まずフォルダを作りましょう'}</p>
            <p>{world ? 'ページを追加すると、16×16のマスが出ます。' : 'マイクラの1つのワールドにつき、フォルダを1つ作ります。'}</p>
            <button className="rounded bg-ink px-6 py-3 font-bold text-white" onClick={world ? pageActions.onAdd : worldActions.onAdd}>
              {world ? 'ページを追加' : 'フォルダを追加'}
            </button>
          </div>
        )}
      </main>

      {page && loadedPageId === pageId && (
        <SettingsPanel
          cell={cell}
          block={block}
          warning={warning}
          onCloseWarning={() => setWarning('')}
          onAdd={() => void addBlock()}
          onChange={changeBlock}
          onCopy={() => block && void copy(block.command, 'コピーしました')}
          onDelete={deleteBlock}
        />
      )}

      {dialog?.kind === 'form' && <FormDialog {...dialog} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'confirm' && <ConfirmDialog {...dialog} onClose={() => setDialog(null)} />}

      {toast && (
        <p role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded bg-ink px-5 py-3 text-white shadow-lg">
          {toast}
        </p>
      )}
    </div>
  )
}

export default App
