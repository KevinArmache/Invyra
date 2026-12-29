/**
 * Une liste d'enregistrements : un tableau sur grand écran, des lignes
 * empilées en dessous. Sans état ni « use client » : pages serveur et
 * composants client s'en servent.
 *
 * @param {string} props.caption  ce que contient la liste, pour les lecteurs
 *   d'écran
 * @param {Array<{ id: string }>} props.rows
 * @param {Array<{
 *   key: string, label: string, cell: (row: object) => React.ReactNode,
 *   numeric?: boolean, quiet?: boolean, className?: string,
 * }>} props.columns  la première nomme la ligne ; `quiet` : un intitulé que
 *   seuls les lecteurs d'écran annoncent
 * @param {(row: object) => React.ReactNode} props.stacked  la même ligne, en
 *   pile
 * @param {boolean} [props.fixed]  largeurs fixées par les colonnes, pour que
 *   plusieurs tableaux s'alignent
 */
export default function DataTable({ caption, rows, columns, stacked, fixed = false }) {
  const last = columns.length - 1;
  const frame = (column, index) =>
    [
      index === 0 ? "pl-6" : "pl-3",
      index === last ? "pr-4" : "pr-3",
      column.numeric ? "text-right" : "text-left",
      column.className,
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <>
      <ul className="divide-y divide-ink-700 lg:hidden">
        {rows.map((row) => (
          <li key={row.id} className="p-4 text-sm sm:p-5">
            {stacked(row)}
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto lg:block">
        <table className={`w-full border-collapse text-sm ${fixed ? "table-fixed" : ""}`}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-ink-700">
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`py-3.5 text-xs font-medium text-ink-400 ${frame(column, index)}`}
                >
                  {column.quiet ? (
                    <span className="sr-only">{column.label}</span>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700">
            {rows.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-ink-800/60">
                {columns.map((column, index) =>
                  index === 0 ? (
                    <th
                      key={column.key}
                      scope="row"
                      className={`py-4 align-middle font-normal ${frame(column, index)}`}
                    >
                      {column.cell(row)}
                    </th>
                  ) : (
                    <td key={column.key} className={`py-4 align-middle ${frame(column, index)}`}>
                      {column.cell(row)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
