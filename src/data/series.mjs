/**
 * 系列文章（posts）
 *
 * - posts frontmatter 寫 `series: { id, part, label }`，id 對應這裡的鍵
 * - 文章頁依 part 排出系列目錄（封面下、內文前）與「下一篇」（內文後）
 * - label 是目錄裡用的短標題；省略時用文章 title
 * - .mjs 是為了讓 scripts/check-integrity.mjs 也能直接 import
 *
 * @typedef {{ title: string, total: number, note?: string }} Series
 */

/** @type {Record<string, Series>} */
export const SERIES = {
  'ai-agent-101': {
    title: '為 AI 影像創作者準備的 AI Agent 教學',
    total: 5,
    note: '寫給美術、設計、影視出身，只用過 ChatGPT 的影像創作者',
  },
};
