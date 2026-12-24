import css from './Meaning.module.css'

/** What an English letter says, in Hinglish, so nobody signs something they can't read. */
export function Meaning({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="tight">
      <h3 className={css.title}>{title}</h3>
      <ul className={css.lines}>
        {lines.map(line => <li key={line}>{line}</li>)}
      </ul>
    </div>
  )
}
