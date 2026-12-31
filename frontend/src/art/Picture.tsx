import { clues } from './clues'

// 全部插图共用 64 × 64 画布。图旁保留文字，读屏无需重复朗读。
const star = 'M27 9Q32-1 37 9L44 21L56 23Q65 25 58 33L49 42L50 54Q51 62 43 58L32 52L20 58Q12 62 14 53L15 41L6 32Q0 25 9 23L22 21Z'

const pictures = {
  ...clues,
  star: <>
    <path fill="var(--gold)" d={star}/>
    <path d="M10 28L23 26Q27 26 31 14" stroke="#fff5bd" strokeWidth="4"/>
    <path d="M20 52L32 46L44 51" stroke="#ee9b38" strokeWidth="4"/>
  </>,
  emptyStar: <path fill="var(--paper)" d={star}/>,
  flag: <>
    <path fill="var(--sand)" d="M4 51Q5 40 27 40T60 51Q59 60 32 60T4 51Z"/>
    <path fill="var(--leaf)" d="M10 47Q9 35 18 41Q25 26 35 41Q51 34 52 47Q32 54 10 47Z"/>
    <path strokeWidth="5" d="M23 45L19 8"/>
    <path fill="var(--coral)" d="M19 10C33 0 43 19 57 9L54 30C41 39 34 21 22 31Z"/>
    <circle cx="19" cy="7" r="4" fill="var(--gold)"/>
    <path fill="#fff3cb" stroke="none" d="M37 25C23 16 33 12 37 17C42 13 49 20 37 25Z"/>
  </>,
  book: <>
    <path fill="#7fc9ef" d="M4 16Q17 11 32 19Q46 11 60 16V53Q47 50 32 56Q19 50 4 53Z"/>
    <path fill="var(--paper)" d="M32 50Q20 43 8 46V10Q21 7 32 15Q43 7 56 10V46Q44 43 32 50ZM32 15V49"/>
    <path stroke="#e1ad76" d="M15 23L24 25M15 31L24 33M40 32L49 30"/>
    <path fill="var(--coral)" d="M39 12L47 10V24L43 21L39 25Z" strokeWidth="2"/>
  </>,
  books: <>
    <path fill="#8dcaf2" d="M11 41H56L54 56H11Q-1 49 11 41Z"/>
    <path fill="var(--gold)" d="M53 26H12V41H53Q65 34 53 26Z"/>
    <path fill="var(--coral)" d="M15 11L51 6L53 21L17 26Q4 21 15 11Z"/>
    <path stroke="#fff7d8" strokeWidth="5" d="M21 18L49 14M15 33H44M17 49H51"/>
    <path fill="var(--leaf)" d="M35 46H43V59L39 56L35 60Z" strokeWidth="2"/>
  </>,
  mic: <>
    <g transform="rotate(18 32 32)">
      <rect x="19" y="4" width="26" height="39" rx="13" fill="#ff96a6"/>
      <path fill="#ffccd0" d="M19 26V17A13 13 0 0 1 45 17V26Z"/>
      <path d="M20 18H26M38 18H44M32 53V59M22 60H42"/>
      <path d="M12 30C12 58 52 58 52 30" strokeWidth="6"/>
      <path d="M12 30C12 58 52 58 52 30" stroke="#ffe4a4" strokeWidth="2"/>
      <path stroke="white" d="M25 12L28 10"/>
    </g>
    <path d="M5 15H13M9 11V19M53 42H59M56 39V45" stroke="#cb6b49"/>
  </>,
  keyboard: <>
    <path d="M30 20C27 6 44 16 41 5"/>
    <rect x="3" y="18" width="58" height="37" rx="8" fill="#b5a1eb"/>
    <rect x="3" y="16" width="58" height="34" rx="8" fill="#fffaed"/>
    {[12, 22, 32, 42, 52].map(x => <path key={x} d={`M${x} 25v1m0 7v1`} strokeWidth="5"/>)}
    <path d="M21 42H43" strokeWidth="5" stroke="#c78098"/>
  </>,
  boat: <>
    <path d="M32 46V5M32 5L16 10L32 15Z" fill="var(--coral)"/>
    <path fill="var(--paper)" d="M32 16Q15 24 8 41H32ZM38 22L55 41H38Z"/>
    <path d="M35 46H60Q55 59 43 59H21Q12 59 4 46Z" fill="var(--coral)"/>
    <path d="M15 51H48" stroke="#ffe5a6"/>
    <path fill="#f3ad4d" stroke="none" d="M24 27Q24 32 29 33Q24 34 24 39Q23 34 18 33Q23 32 24 27Z"/>
  </>,
  shell: <>
    <path fill="#ffac9b" d="M22 51L18 57Q31 62 46 57L42 51"/>
    <path fill="#ffd3be" d="M24 54C13 47-5 29 10 23Q10 10 23 14Q31 0 41 14Q54 10 54 23C68 28 54 46 40 54Z"/>
    <path stroke="#e88775" d="M14 26L25 45M25 19L30 45M39 19L35 45M51 26L40 45"/>
    <circle cx="32" cy="50" r="8" fill="var(--paper)"/>
  </>,
  tulip: <>
    <path d="M32 34V58M32 57Q11 57 7 39Q23 39 32 57Q35 42 56 39Q53 55 32 57Z" fill="var(--leaf)"/>
    <path fill="#ffb0b8" d="M15 24L32 4L49 24"/>
    <path fill="var(--coral)" d="M32 39Q10 38 13 9Q24 11 32 22Q39 11 51 9Q53 38 32 39Z"/>
    <path d="M32 22L27 30"/>
  </>,
  parrot: <>
    <path fill="#74c6e1" d="M24 33L7 58L29 51L40 35Z"/>
    <path fill="var(--coral)" d="M17 36L24 16Q29 1 45 8Q56 13 49 28Q52 47 33 49Q16 49 17 36Z"/>
    <circle cx="41" cy="20" r="10" fill="var(--paper)" stroke="none"/>
    <circle cx="42" cy="19" r="2"/>
    <path fill="var(--gold)" d="M50 18Q64 20 57 33L48 27Z"/>
    <path fill="var(--leaf)" d="M34 29Q20 17 11 44Q32 46 34 29Z"/>
    <path d="M24 50H54M34 46V52M42 46V52"/>
  </>,
  rainbow: <>
    <path fill="var(--coral)" d="M5 45A27 31 0 0 1 59 45H42A10 14 0 0 0 22 45Z"/>
    <path stroke="#ffdf78" strokeWidth="6" d="M12 43A20 22 0 0 1 52 43"/>
    <path stroke="#72cbb5" strokeWidth="5" d="M18 44A14 18 0 0 1 46 44"/>
    <path fill="var(--paper)" d="M6 54Q-2 47 7 44Q14 32 20 44Q32 46 24 54ZM40 54Q32 46 43 44Q49 32 56 44Q65 47 58 54Z"/>
  </>,
  tower: <>
    <path fill="#f5bd83" d="M8 56V24H16V30H23V17H41V30H48V24H56V56Z"/>
    <path fill="var(--coral)" d="M17 21L32 4L47 21Z"/>
    <path fill="var(--paper)" d="M24 56V46A8 8 0 0 1 40 46V56Z"/>
    <path d="M32 28V31M15 38V41M49 38V41"/>
  </>,
  butterfly: <>
    <path fill="#ff9ea0" d="M31 31C3-19-8 40 21 37C-2 56 28 65 32 40C36 65 66 56 43 37C72 40 61-19 33 31Z"/>
    <path d="M32 29Q32 16 24 14M32 29Q32 16 40 14M32 26V45" strokeWidth="4"/>
    <path stroke="#ffe695" strokeWidth="7" d="M16 24L19 28M48 24L45 28M21 47H22M42 47H43"/>
  </>,
  gem: <>
    <path fill="#8ed9ec" d="M4 23L16 9H48L60 23L32 56Z"/>
    <path fill="#b6abf4" d="M4 23H60L32 56Z"/>
    <path fill="#ebfcff" d="M20 23L32 9L44 23L32 56Z"/>
    <path d="M20 23H44M16 9L20 23M48 9L44 23"/>
  </>,
  telescope: <>
    <path d="M32 31L17 58M32 31L47 58M32 31V54" strokeWidth="4"/>
    <g transform="rotate(-25 32 28)">
      <path fill="var(--gold)" d="M5 23H29V33H5Z"/>
      <path fill="#8dcaf2" d="M19 20L54 14V42L19 36Z"/>
      <rect x="50" y="12" width="8" height="32" rx="3" fill="var(--gold)"/>
      <path d="M6 21V35M28 20V36"/>
    </g>
  </>,
  sprout: <>
    <path fill="#efb478" d="M6 55Q9 47 20 48Q33 36 44 48Q55 47 58 55Z"/>
    <path fill="var(--leaf)" d="M32 44V32Q33 8 57 8Q59 33 32 32Q6 36 6 13Q27 10 32 32Z"/>
    <path d="M18 22L32 32L45 20" strokeWidth="2"/>
  </>,
  trophy: <>
    <path fill="var(--gold)" d="M17 14H4Q5 32 20 31H44Q59 32 60 14H47M28 35V50L18 53V59H46V53L36 50V35Z"/>
    <path fill="var(--gold)" d="M14 8H50Q49 42 32 42T14 8Z"/>
    <path fill="var(--coral)" strokeWidth="2" d="M32 15L35 21L42 22L37 27L38 34L32 31L26 34L27 27L22 22L29 21Z"/>
  </>,
  hundred: <>
    <circle cx="32" cy="32" r="28" fill="#ffded2"/>
    <path d="M10 25L15 21V39M24 46Q36 42 47 44" stroke="#bc3850" strokeWidth="4"/>
    {[28,46].map(x => <ellipse key={x} cx={x} cy="30" rx="6" ry="10" stroke="#bc3850" strokeWidth="4"/>)}
  </>,
  hat: <>
    <path fill="#9b8ad6" d="M13 29V46Q32 57 51 46V29Z"/>
    <path fill="#a9baf3" d="M3 23L32 9L61 23L32 37Z"/>
    <path d="M32 22L55 29V44"/>
    <path fill="var(--gold)" d="M55 41L50 53H60Z"/>
  </>,
  globe: <>
    <circle cx="32" cy="32" r="27" fill="#87d6f5"/>
    <path fill="var(--leaf)" d="M8 20L24 12L32 20L23 27L33 36L22 52L18 36L6 30ZM44 9L42 20L54 24L58 30L46 29L40 41L51 50Q69 26 44 9Z" strokeWidth="2"/>
  </>,
  hourglass: <>
    <path fill="var(--paper)" d="M14 8Q14 23 28 32Q14 41 14 56H50Q50 41 36 32Q50 23 50 8Z"/>
    <path fill="var(--gold)" stroke="none" d="M21 18H43L32 31ZM19 54L32 42L45 54Z"/>
    <path d="M11 7H53M11 57H53" strokeWidth="6"/>
  </>,
  planet: <>
    <circle cx="32" cy="32" r="21" fill="#b5a1eb"/>
    <path d="M10 34C-21 72 86 15 51 18" strokeWidth="8"/>
    <path d="M10 34C-21 72 86 15 51 18" stroke="var(--gold)" strokeWidth="4"/>
  </>,
}

export type PictureName = keyof typeof pictures

export function Picture({ name }: { name: PictureName }) {
  return <svg className="picture" aria-hidden="true" viewBox="0 0 64 64" fill="none"
    stroke="var(--outline)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {pictures[name]}
  </svg>
}
