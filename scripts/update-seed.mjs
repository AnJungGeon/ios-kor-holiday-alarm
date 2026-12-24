// 앱에 넣어 둘 기본 공휴일 데이터를 새로 받는다: node scripts/update-seed.mjs
import { writeFileSync } from 'node:fs';
import { fetchHolidays } from '../src/core/holidays.ts';
const year = new Date().getFullYear();
const list = (await fetchHolidays(year)).filter((h) => h.date >= `${year}-01-01`);
writeFileSync(new URL('../src/holidays.seed.json', import.meta.url), JSON.stringify(list, null, 1) + '\n');
console.log(`${list.length}건 저장 (${list[0].date} ~ ${list.at(-1).date})`);
