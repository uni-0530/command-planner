// 「Claudeに渡す」で使う文章を作るファイル
import { EDITION_LABELS, FACING_LABELS, TYPE_LABELS } from './labels'
import type { Block, ChestItem, Page, Score, Tag, World } from './types'

function blockText(block: Block, items: ChestItem[]): string {
  const lines = [
    `・横${block.x} 縦${block.z}「${block.name}」` +
      [
        TYPE_LABELS[block.type],
        `${FACING_LABELS[block.facing]}向き`,
        block.isConditional ? '条件付き' : '無条件',
        block.isAlwaysActive ? '常に実行' : 'レッドストーンが必要',
        `遅延${block.delay}`,
      ].join('／'),
    `  コマンド：${block.command || '（空）'}`,
  ]

  if (block.hasChest) {
    const contents = items
      .filter((item) => item.blockId === block.id && item.item !== '')
      .sort((a, b) => a.slot - b.slot)
      .map((item) => {
        const name = item.customName ? `「${item.customName}」` : ''
        const memo = item.memo ? `（${item.memo}）` : ''
        return `${item.slot}番 ${item.item}${name}×${item.count}${memo}`
      })
    lines.push(`  1段上のチェスト「${block.chestName}」：${contents.join('、') || '空'}`)
  }

  return lines.join('\n')
}

export function makeExportText(
  world: World,
  page: Page,
  scores: Score[],
  tags: Tag[],
  blocks: Block[],
  items: ChestItem[],
): string {
  const version = world.version ? ` ${world.version}` : ''
  const sorted = [...blocks].sort((a, b) => a.z - b.z || a.x - b.x)

  return [
    `ワールド：${world.name}（${EDITION_LABELS[world.edition]}${version}）`,
    `ページ：${page.name}（16×16マス。上が北、右が東。左上が 横0 縦0、右下が 横15 縦15）`,
    '',
    '■ スコアボード',
    ...scores.map((s) => `・${s.name ? `${s.name}（${s.objective}）` : `${s.objective}（プレイヤーごと）`}：${s.purpose}`),
    ...(scores.length === 0 ? ['・なし'] : []),
    '',
    '■ タグ',
    ...tags.map((t) => `・${t.name}：${t.purpose}`),
    ...(tags.length === 0 ? ['・なし'] : []),
    '',
    '■ コマンドブロック（書いていないマスは空き）',
    ...sorted.map((block) => blockText(block, items)),
    ...(blocks.length === 0 ? ['・なし'] : []),
  ].join('\n')
}
