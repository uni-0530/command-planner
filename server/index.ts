// 画面とDBの間に立つ、受け渡し係（API）
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { db } from './db.ts'

type Value = string | number
type Row = Record<string, Value>
type Json = Record<string, unknown>

// 画面で使う名前（左）と、DBの列の名前（右）の対応表。
// ここに書いてある項目だけを保存する
const TABLES: Record<string, Record<string, string>> = {
  worlds: { name: 'name', edition: 'edition', version: 'version' },
  pages: { worldId: 'world_id', name: 'name' },
  blocks: {
    pageId: 'page_id',
    x: 'x',
    z: 'z',
    name: 'name',
    type: 'type',
    facing: 'facing',
    command: 'command',
    isConditional: 'is_conditional',
    isAlwaysActive: 'is_always_active',
    delay: 'delay',
    hasChest: 'has_chest',
    chestName: 'chest_name',
  },
  scores: { worldId: 'world_id', objective: 'objective', name: 'name', purpose: 'purpose' },
  tags: { worldId: 'world_id', name: 'name', purpose: 'purpose' },
}

const ITEM_COLUMNS: Record<string, string> = {
  blockId: 'block_id',
  slot: 'slot',
  item: 'item',
  customName: 'custom_name',
  count: 'count',
  memo: 'memo',
}

// DBの1行 → 画面用の形（1と0は true と false にする）
function toJson(row: Row, columns: Record<string, string>): Json {
  const json: Json = { id: row.id }
  for (const [key, column] of Object.entries(columns)) {
    const isFlag = column.startsWith('is_') || column.startsWith('has_')
    json[key] = isFlag ? row[column] === 1 : row[column]
  }
  return json
}

// 画面から来たデータ → DBの列の名前と値（対応表にないものは捨てる）
function toColumns(json: Json, columns: Record<string, string>) {
  const names: string[] = []
  const values: Value[] = []
  for (const [key, column] of Object.entries(columns)) {
    const value = json[key]
    if (typeof value === 'boolean') {
      names.push(column)
      values.push(value ? 1 : 0)
    } else if (typeof value === 'string' || typeof value === 'number') {
      names.push(column)
      values.push(value)
    }
  }
  return { names, values }
}

// SQLを実行して、結果の行を全部もらう
function select(sql: string, ...values: Value[]): Row[] {
  return db.prepare(sql).all(...values) as Row[]
}

function isCell(n: unknown) {
  return Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 15
}

const app = new Hono()

// ---------- 読み込み ----------

// サイトを開いたとき：フォルダとページの一覧
app.get('/api/worlds', (c) => {
  const worlds = select('SELECT * FROM worlds ORDER BY id')
  const pages = select('SELECT * FROM pages ORDER BY sort_order, id')
  return c.json({
    worlds: worlds.map((row) => toJson(row, TABLES.worlds)),
    pages: pages.map((row) => toJson(row, TABLES.pages)),
  })
})

// フォルダを押したとき：スコアボードとタグ
app.get('/api/worlds/:id', (c) => {
  const id = Number(c.req.param('id'))
  const scores = select('SELECT * FROM scores WHERE world_id = ? ORDER BY id', id)
  const tags = select('SELECT * FROM tags WHERE world_id = ? ORDER BY id', id)
  return c.json({
    scores: scores.map((row) => toJson(row, TABLES.scores)),
    tags: tags.map((row) => toJson(row, TABLES.tags)),
  })
})

// ページを押したとき：ブロックとチェストの中身
app.get('/api/pages/:id', (c) => {
  const id = Number(c.req.param('id'))
  const blocks = select('SELECT * FROM blocks WHERE page_id = ?', id)
  const items = select(
    'SELECT chest_items.* FROM chest_items JOIN blocks ON blocks.id = chest_items.block_id WHERE blocks.page_id = ?',
    id,
  )
  return c.json({
    blocks: blocks.map((row) => toJson(row, TABLES.blocks)),
    items: items.map((row) => toJson(row, ITEM_COLUMNS)),
  })
})

// ---------- 移動と入れ替え ----------

app.put('/api/blocks/:id/move', async (c) => {
  const id = Number(c.req.param('id'))
  const { x, z } = await c.req.json()
  if (!isCell(x) || !isCell(z)) return c.json({ message: 'マスの場所が正しくありません' }, 400)

  const [block] = select('SELECT * FROM blocks WHERE id = ?', id)
  if (!block) return c.json({ message: 'ブロックが見つかりません' }, 404)
  const [other] = select('SELECT * FROM blocks WHERE page_id = ? AND x = ? AND z = ?', block.page_id, x, z)

  const move = db.prepare('UPDATE blocks SET x = ?, z = ? WHERE id = ?')

  // BEGIN から COMMIT までは「全部成功」か「全部なかったことにする」のどちらか
  db.exec('BEGIN')
  try {
    if (other && other.id !== id) {
      move.run(-1, -1, id) // 同じマスに2つは置けないので、いったん外へ逃がす
      move.run(block.x, block.z, other.id)
    }
    move.run(x, z, id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  const moved = select('SELECT * FROM blocks WHERE id = ? OR id = ?', id, other ? other.id : id)
  return c.json(moved.map((row) => toJson(row, TABLES.blocks)))
})

// ---------- チェストの中身 ----------

app.put('/api/blocks/:id/items/:slot', async (c) => {
  const blockId = Number(c.req.param('id'))
  const slot = Number(c.req.param('slot'))
  if (!Number.isInteger(slot) || slot < 1 || slot > 27) {
    return c.json({ message: '枠の番号が正しくありません' }, 400)
  }

  const body = await c.req.json()
  // その枠がまだなければ追加、もうあれば上書き
  db.prepare(`
    INSERT INTO chest_items (block_id, slot, item, custom_name, count, memo)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (block_id, slot) DO UPDATE SET
      item = excluded.item,
      custom_name = excluded.custom_name,
      count = excluded.count,
      memo = excluded.memo
  `).run(
    blockId,
    slot,
    String(body.item ?? ''),
    String(body.customName ?? ''),
    Number(body.count) || 1,
    String(body.memo ?? ''),
  )

  const [row] = select('SELECT * FROM chest_items WHERE block_id = ? AND slot = ?', blockId, slot)
  return c.json(toJson(row, ITEM_COLUMNS))
})

app.delete('/api/blocks/:id/items/:slot', (c) => {
  db.prepare('DELETE FROM chest_items WHERE block_id = ? AND slot = ?').run(
    Number(c.req.param('id')),
    Number(c.req.param('slot')),
  )
  return c.json({ ok: true })
})

// ---------- 追加・変更・削除（5つのテーブルで同じ形） ----------

for (const [table, columns] of Object.entries(TABLES)) {
  app.post(`/api/${table}`, async (c) => {
    const { names, values } = toColumns(await c.req.json(), columns)
    if (names.length === 0) return c.json({ message: '保存する内容がありません' }, 400)
    const marks = names.map(() => '?').join(', ')
    const [row] = select(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${marks}) RETURNING *`, ...values)
    return c.json(toJson(row, columns), 201)
  })

  app.put(`/api/${table}/:id`, async (c) => {
    const { names, values } = toColumns(await c.req.json(), columns)
    if (names.length === 0) return c.json({ message: '保存する内容がありません' }, 400)
    const sets = names.map((name) => `${name} = ?`).join(', ')
    const [row] = select(`UPDATE ${table} SET ${sets} WHERE id = ? RETURNING *`, ...values, Number(c.req.param('id')))
    if (!row) return c.json({ message: '保存する相手が見つかりません' }, 404)
    return c.json(toJson(row, columns))
  })

  app.delete(`/api/${table}/:id`, (c) => {
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(Number(c.req.param('id')))
    return c.json({ ok: true })
  })
}

// ---------- エラーが起きたとき ----------

app.onError((error, c) => {
  if (error.message.includes('UNIQUE')) return c.json({ message: '同じものがすでにあります' }, 409)
  if (error.message.includes('constraint')) return c.json({ message: '入力が足りないか、正しくありません' }, 400)
  console.error(error)
  return c.json({ message: 'サーバーでエラーが起きました' }, 500)
})

// 3000番はルーレットシステムが使っているので、3001番にする
const port = Number(process.env.PLANNER_PORT ?? 3001)
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, () => {
  console.log(`API: http://127.0.0.1:${port}`)
})
