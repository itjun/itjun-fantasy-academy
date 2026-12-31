// 拼音助记图。重复出现的例词共用同一幅画。
function Face() {
  return <>
    <path d="M22 34V36M42 34V36" strokeWidth="4"/>
    <path d="M29 40Q32 45 35 40" strokeWidth="2"/>
    <path d="M14 40H17M47 40H50" stroke="#ffa58f" strokeWidth="5"/>
  </>
}

export const clues = {
  mouth: <>
    <path fill="#ff9a9e" d="M4 29Q18 8 32 16Q46 8 60 29Q53 52 32 52Q11 52 4 29Z"/>
    <ellipse cx="32" cy="32" rx="18" ry="12" fill="#883d45"/>
    <path fill="#ffafa6" d="M18 39Q30 29 46 39Q33 50 18 39Z" stroke="none"/>
    <path fill="#fff" d="M17 26Q32 15 47 26L43 30H21Z" strokeWidth="2"/>
  </>,
  ring: <>
    <circle cx="32" cy="32" r="26" fill="var(--coral)"/>
    <circle cx="32" cy="32" r="16"/>
    <path d="M13 24Q16 16 24 13" stroke="white"/>
  </>,
  goose: <>
    <path fill="white" d="M4 32Q14 39 24 33Q33 29 42 35L38 22C27 2 58 0 54 18Q47 22 53 35C65 62 4 66 4 32Z"/>
    <path fill="var(--gold)" d="M53 13L62 18L52 21Z"/>
    <circle cx="46" cy="13" r="1"/>
    <path d="M15 41Q27 52 37 41M9 59H47" stroke="#92cbdc"/>
  </>,
  shirt: <>
    <path fill="#8dcaf2" d="M22 7L5 17L11 31L18 27L16 56H48L46 27L53 31L59 17L42 7Q32 23 22 7Z"/>
    <path fill="var(--paper)" d="M33 28H43V36Q38 43 33 36Z" strokeWidth="2"/>
  </>,
  turtle: <>
    <path fill="#ade490" d="M12 42L4 37L7 46H14Q9 60 23 55L26 48H35Q43 62 47 51L44 44Q64 41 60 28C56 17 40 22 40 34Z"/>
    <path fill="var(--leaf)" d="M8 43Q8 16 26 16T46 43Z"/>
    <path d="M14 27L24 31L35 25M24 31V42" strokeWidth="2"/>
    <circle cx="54" cy="29" r="1"/>
  </>,
  fish: <>
    <path fill="#80d2ec" d="M44 27L59 15Q54 32 59 49L44 37Q19 59 4 32Q19 5 44 27Z"/>
    <path d="M24 20Q35 32 24 44M32 27Q38 30 32 33M40 30Q44 33 40 36"/>
    <circle cx="16" cy="30" r="2"/>
    <circle cx="9" cy="13" r="4" fill="#dbf6ff" strokeWidth="2"/>
  </>,
  pineapple: <>
    <path fill="var(--leaf)" d="M25 25L13 8L26 13L32 3L38 13L51 8L39 25Z"/>
    <rect x="14" y="20" width="36" height="40" rx="16" fill="var(--gold)"/>
    <path d="M18 33L38 54M26 26L46 47M18 47L38 26M26 54L46 33" stroke="#db8e34" strokeWidth="2"/>
  </>,
  grapes: <>
    <path fill="var(--leaf)" d="M32 22Q30 9 42 4M32 16Q23 2 9 9Q14 24 32 16Z"/>
    {[[32,51],[23,38],[41,38],[15,25],[33,23],[50,24],[32,34]].map(([x,y]) =>
      <circle cx={x} cy={y} r="9" key={x} fill="#bf99eb"/>)}
  </>,
  cat: <>
    <path fill="#ffc97c" d="M9 25L10 7L25 17Q32 15 39 17L54 7L55 25C76 67-12 67 9 25Z"/>
    <path d="M26 18L27 23M38 18L37 23M32 17V25M4 36L11 37M4 45L11 43M60 36L53 37M60 45L53 43"/>
    <Face/>
  </>,
  kite: <>
    <path d="M32 46C28 64 59 40 52 60"/>
    <path fill="var(--gold)" d="M5 21L32 4L59 21L32 48Z"/>
    <path fill="var(--coral)" d="M5 21L32 4V48L59 21Z"/>
    <path d="M38 50L43 56M54 47L50 53" stroke="#488c89" strokeWidth="5"/>
  </>,
  egg: <>
    <path fill="#ffe5bf" d="M11 39C11 23 23 5 32 5S53 23 53 39C53 67 11 67 11 39Z"/>
    <path d="M19 34Q20 24 27 17" stroke="white" strokeWidth="5"/>
  </>,
  rabbit: <>
    <path fill="#fff4e1" d="M15 27C-7-1 20-8 25 22H39C44-8 71-1 49 27C83 66-19 66 15 27Z"/>
    <path d="M14 11L19 21M50 11L45 21" stroke="#ffa58f" strokeWidth="5"/>
    <Face/>
  </>,
  cow: <>
    <path fill="var(--gold)" d="M23 17L13 5L12 21H52L51 5L41 17"/>
    <path fill="#fff" d="M12 29Q-1 25 4 17L17 18Q32 6 47 18L60 17Q65 25 52 29V44H12Z"/>
    <path fill="var(--outline)" d="M16 19Q25 10 32 15Q25 33 16 19Z"/>
    <path d="M21 30V32M43 30V32" strokeWidth="5"/>
    <rect x="10" y="36" width="44" height="22" rx="11" fill="#ffb6a4"/>
    <path d="M23 44V48M41 44V48"/>
  </>,
  tiger: <>
    <circle cx="15" cy="16" r="10" fill="var(--gold)"/>
    <circle cx="49" cy="16" r="10" fill="var(--gold)"/>
    <rect x="6" y="12" width="52" height="44" rx="21" fill="#ffba57"/>
    <ellipse cx="32" cy="43" rx="13" ry="10" fill="#ffedd7" stroke="none"/>
    <path d="M7 31L14 33M57 31L50 33M26 19H38M32 13V26M26 25H38"/>
    <Face/>
  </>,
  dove: <>
    <path fill="white" d="M3 48L19 33Q10 17 17 6Q34 9 38 26C50 4 63 21 54 32Q48 54 22 46L8 57Z"/>
    <path d="M19 33L29 37M21 24L26 28" stroke="#acbdd4"/>
    <path fill="var(--gold)" d="M56 22L62 26L55 29Z"/>
    <circle cx="49" cy="22" r="1"/>
    <path d="M46 52L59 31M50 44L48 37M54 39L61 38" stroke="#58966f"/>
  </>,
  dinosaur: <>
    <path fill="var(--gold)" d="M10 37L15 26L21 31L24 21L30 26L29 16L38 19L38 34Z"/>
    <path fill="#9ddb84" d="M4 34Q15 39 20 33Q26 29 34 32V18C34 2 60 3 60 23Q60 31 47 29L48 55H38L35 48H27L25 55H15L16 46Z"/>
    <circle cx="44" cy="16" r="1"/>
    <path d="M53 23H59M40 35L46 38"/>
  </>,
  flower: <>
    <path fill="#ffb3c6" d="M22 18C22-1 42-1 42 18C61 10 67 33 50 37C64 54 39 66 32 49C25 66 0 54 14 37C-3 33 3 10 22 18Z"/>
    <circle cx="32" cy="32" r="10" fill="var(--gold)"/>
  </>,
  chick: <>
    <path d="M22 49V58H16M42 49V58H48M32 18Q25 13 25 6M32 18Q33 7 40 5"/>
    <ellipse cx="32" cy="32" rx="25" ry="21" fill="var(--gold)"/>
    <path d="M21 26V28M43 26V28" strokeWidth="4"/>
    <path fill="var(--coral)" d="M24 35L32 31L40 35L32 40Z"/>
    <path d="M8 32L16 40M56 32L48 40"/>
  </>,
  balloon: <>
    <path d="M33 42C17 49 44 53 28 61"/>
    <path fill="var(--coral)" d="M30 43C5 33 8 4 32 4S59 33 34 43L38 48H26Z"/>
    <path d="M20 20Q21 13 28 12" stroke="white" strokeWidth="5"/>
  </>,
  melon: <>
    <path fill="var(--leaf)" d="M4 23L58 15Q65 48 35 52T4 23Z"/>
    <path fill="#ff8183" d="M4 23L58 15Q56 41 34 44T4 23Z"/>
    <path d="M18 29L20 31M31 26V29M43 26L41 29"/>
  </>,
  purple: <circle fill="#9850ce" cx="32" cy="32" r="26"/>,
  hedgehog: <>
    <path fill="#bd835b" d="M7 47L4 33L10 32L7 21L17 23L20 11L28 17L35 7L39 17L49 14L50 24L56 28L50 46Z"/>
    <path fill="#ffe4b8" d="M7 47Q24 46 33 29Q42 22 49 33L60 39Q51 60 7 47Z"/>
    <circle cx="43" cy="35" r="1"/>
    <circle cx="58" cy="40" r="3" fill="var(--outline)"/>
  </>,
  umbrella: <>
    <path d="M32 5V51Q32 65 20 54" strokeWidth="4"/>
    <path fill="var(--coral)" d="M4 35C6 1 58 1 60 35Q51 28 43 35Q32 28 21 35Q12 28 4 35Z"/>
    <path fill="var(--gold)" d="M21 35Q22 15 32 10Q42 15 43 35Q32 28 21 35Z"/>
  </>,
  spider: <>
    <path d="M32 3V26M19 30L9 25L7 16M18 34L9 33L4 28M18 39L7 41L5 48M20 43L12 50V57M45 30L55 25L57 16M46 34L55 33L60 28M46 39L57 41L59 48M44 43L52 50V57"/>
    <circle cx="32" cy="36" r="17" fill="#847192"/>
    <path d="M26 33V36M38 33V36" stroke="white" strokeWidth="6"/>
  </>,
  car: <>
    <path fill="var(--coral)" d="M5 46V34Q6 29 13 28L21 15H40L50 29Q60 29 60 39V46Z"/>
    <path fill="#c9f0ff" d="M15 28L22 15H40L49 28ZM32 16V28"/>
    <circle cx="17" cy="46" r="8" fill="#c3babb"/>
    <circle cx="48" cy="46" r="8" fill="#c3babb"/>
  </>,
  sun: <>
    <path d="M32 4V9M32 55V60M4 32H9M55 32H60M12 12L16 16M48 48L52 52M12 52L16 48M48 16L52 12" stroke="#e19231" strokeWidth="4"/>
    <circle cx="32" cy="32" r="18" fill="var(--gold)"/>
    <path d="M24 29V31M40 29V31M28 37Q32 42 36 37"/>
  </>,
  sunrise: <>
    <path d="M32 6V12M10 17L15 22M54 17L49 22M4 32H10M60 32H54" stroke="#e19231" strokeWidth="4"/>
    <path fill="var(--gold)" d="M14 40A18 18 0 0 1 50 40Z"/>
    <path d="M5 40H59M13 48H51M24 56H40" stroke="#509bad" strokeWidth="4"/>
  </>,
  duck: <>
    <path fill="var(--gold)" d="M6 27Q13 35 31 30C17 5 56-1 53 22L50 32C67 62 2 68 6 27Z"/>
    <path fill="#f79246" d="M50 21H61Q62 29 49 28Z"/>
    <circle cx="44" cy="18" r="1.5"/>
    <path d="M18 40Q27 49 36 39"/>
  </>,
  frog: <>
    <path fill="#9ddb84" d="M12 24C6 8 26 3 29 17H35C38 3 58 8 52 24C85 64-21 64 12 24Z"/>
    <path d="M20 17V20M44 17V20" strokeWidth="5"/>
    <path d="M18 36Q32 50 46 36"/>
    <path d="M11 33H15M49 33H53" stroke="#ffb697" strokeWidth="5"/>
  </>,
  heart: <>
    <path fill="var(--coral)" d="M32 56C-25 22 21-6 32 18C43-6 89 22 32 56Z"/>
    <path d="M12 24Q13 18 18 17" stroke="white" strokeWidth="4"/>
  </>,
  cup: <>
    <path fill="#ffa9a4" d="M13 20L19 58H45L51 20Z"/>
    <path d="M33 17L38 6H49" strokeWidth="5"/>
    <rect x="10" y="15" width="44" height="9" rx="4" fill="var(--paper)"/>
    <circle cx="32" cy="40" r="8" fill="var(--gold)"/>
  </>,
  lotusRoot: <>
    <path fill="#e5a467" d="M11 24Q9 4 33 6L56 23L35 56Z"/>
    <circle cx="37" cy="36" r="22" fill="#ffe7c6"/>
    {[0,60,120,180,240,300].map(angle =>
      <ellipse key={angle} transform={`rotate(${angle} 37 36)`} cx="37" cy="24" rx="3" ry="5" fill="#bb7e58" stroke="none"/>)}
    <circle cx="37" cy="36" r="2"/>
  </>,
  ball: <>
    <circle cx="32" cy="32" r="27" fill="#fffaf1"/>
    <path fill="#627187" d="M32 18L45 28L40 42H24L19 28ZM32 18V5M45 28L58 23M40 42L48 53M24 42L16 53M19 28L6 23"/>
  </>,
  leaf: <>
    <path fill="var(--leaf)" d="M13 49Q-1 13 57 6Q52 61 13 49Z"/>
    <path d="M6 57L45 18M24 38V25M31 31H43"/>
  </>,
  moon: <path fill="var(--gold)" d="M44 6C24 20 33 46 58 42A27 27 0 1 1 44 6Z"/>,
  ear: <>
    <path fill="#ffceaa" d="M13 30C6-5 55-3 53 23Q52 33 40 43C38 63 17 65 16 48Z"/>
    <path d="M22 25C22 9 47 11 43 26Q42 31 34 36Q34 47 27 45M22 26Q33 24 34 36"/>
  </>,
  mountain: <>
    <path fill="var(--leaf)" d="M3 54L29 8Q32 3 35 8L61 54Z"/>
    <path fill="white" d="M16 31L29 8Q32 3 35 8L48 31L37 26L31 33L25 26Z"/>
  </>,
  door: <>
    <path fill="#db9e65" d="M10 58V6H54V58ZM5 58H59"/>
    <path fill="#ffdda3" d="M17 58V13H47V58Z"/>
    <circle cx="39" cy="37" r="3" fill="var(--gold)"/>
  </>,
  music: <>
    <path fill="#ba99e9" d="M21 49V16L53 6V40V16L21 26Z"/>
    <ellipse cx="13" cy="50" rx="9" ry="7" fill="var(--coral)"/>
    <ellipse cx="45" cy="41" rx="9" ry="7" fill="#ba99e9"/>
  </>,
  wheel: <>
    <circle cx="32" cy="32" r="27" fill="#687484"/>
    <circle cx="32" cy="32" r="18" fill="#e2f2ff"/>
    <path d="M32 15V49M17 24L47 40M17 40L47 24"/>
    <circle cx="32" cy="32" r="6" fill="var(--gold)"/>
  </>,
  cloud: <path fill="white" d="M14 49C-1 48 0 27 14 26C18 5 44 7 47 25C63 23 67 48 51 49Z"/>,
  candy: <>
    <path fill="#96dcd4" d="M20 31L4 24L9 48L25 38M42 24L55 12L61 35L43 34Z"/>
    <circle cx="32" cy="31" r="16" fill="#ff9faa"/>
    <path d="M21 24L37 43M28 19L44 37" stroke="var(--paper)" strokeWidth="5"/>
  </>,
  bulb: <>
    <path fill="var(--gold)" d="M24 46C23 37 13 35 13 23A19 19 0 0 1 51 23C51 35 41 37 40 46Z"/>
    <path d="M32 44V33L25 25M32 33L39 25M24 52H40M28 58H36"/>
  </>,
  clock: <>
    <path d="M17 52L13 59M47 52L51 59M7 18Q9 3 22 6M57 18Q55 3 42 6" strokeWidth="5"/>
    <circle cx="32" cy="33" r="23" fill="#ffaaa2"/>
    <circle cx="32" cy="33" r="17" fill="var(--paper)" strokeWidth="2"/>
    <path d="M32 22V33L42 38"/>
  </>,
}
