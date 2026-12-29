// 文字をコピーするファイル。できたら true を返す

export async function copyText(text: string): Promise<boolean> {
  // 標準の方法。https か localhost で開いたときだけ使える
  if (window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // だめなら、下の予備の方法を試す
    }
  }

  // 予備の方法。見えない入力欄を作り、選んでコピーする（Wi-Fiで開いたPC用）
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  return ok
}
