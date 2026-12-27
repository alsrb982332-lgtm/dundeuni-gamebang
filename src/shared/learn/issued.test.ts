/* 19차 1-2: 모든 기술에 문제를 내는 놀이가 있는지 (코드에서 기술 이름을 찾아 봄) + 낼 곳 없는 기술 때문에 단계가 막히지 않는지 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import SKILLS from './skills.json'
import { ISSUED, NOT_YET } from './issued'

const files: string[] = []
const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|html|json)$/.test(f) && !/\.test\.|skills\.json|tips\.json|issued\.ts/.test(f)) files.push(p) } }
walk('src'); walk('public/legacy')
const text = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')
const used = (id: string) => text.includes(`'${id}'`) || text.includes(`"${id}"`)

describe('기술마다 놀이', () => {
  for (const s of SKILLS.skills as { id: string }[]) {
    it(s.id, () => { expect(used(s.id)).toBe(ISSUED.has(s.id)) })
  }
  it('아직 낼 곳 없는 기술 목록', () => { expect(NOT_YET).toEqual(NOT_YET.filter((x) => !used(x))) })
})
