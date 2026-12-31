export function Islet({ isSelected, isFlipped }: { isSelected: boolean, isFlipped: boolean }) {
  const foam = 'M-64 4C-64-12-38-27 4-27C41-27 61-12 64 5C67 25 38 39 0 39C-36 39-67 25-64 4Z'
  const sparkle = 'M0-17Q1-2 13 0Q2 1 0 17Q-2 1-13 0Q-2-2 0-17Z'
  return <svg className="islet" viewBox="-80 -64 160 128" fill="none" aria-hidden="true">
    {isSelected ? <g transform="translate(0 3)" strokeLinecap="round">
      <ellipse rx="76" ry="48" fill="white" stroke="#38adf1" strokeWidth="5"/>
      <ellipse rx="69" ry="41" fill="#8de2ff"/>
      <path d="M-69 34Q-56 47-35 51M37-52Q61-48 71-34" stroke="white" strokeWidth="4"/>
    </g> : <>
      <path d={foam} fill="#abe1ef" transform="translate(0 6)"/>
      <path d={foam} fill="white" stroke="white" strokeWidth="3"/>
    </>}
    <ellipse cy="9" rx="58" ry="27" fill="var(--rim)"/>
    <ellipse cy="2" rx="58" ry="27" fill="var(--sand)"/>
    <ellipse cy="-2" rx="50" ry="22" fill="var(--grass)"/>
    <path transform={isFlipped ? 'translate(38 -1) scale(.58)' : 'translate(-38 -1) scale(.58)'}
      d="M-14 0Q-23-23-1-3Q-4-26 6-21Q13-17 6-4Q25-16 15-2L11 2Z" fill="#77cd98" stroke="#479a83" strokeWidth="1.5"/>
    <path d="M-46 10l5 2m76-1 4-2" stroke="var(--rim)" strokeWidth="3" strokeLinecap="round"/>
    {isSelected && <g fill="#ffcc4f" stroke="white" strokeWidth="1.7">
      <path d={sparkle} transform="translate(-69 -24)"/>
      <path d={sparkle} transform="translate(69 -33) scale(.7)"/>
    </g>}
  </svg>
}
