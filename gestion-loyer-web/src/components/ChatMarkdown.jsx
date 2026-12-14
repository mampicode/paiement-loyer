/**
 * Rendu Markdown minimal (titres, listes, tableaux, gras). Tout passe par des éléments React :
 * aucun HTML venant du modèle n'est interprété, et les liens ne sont pas cliquables.
 */
const inline = (text) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : part
  );

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

export default function ChatMarkdown({ text }) {
  const lines = String(text || "").split("\n");
  const blocks = [];

  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    if (line.trim().startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      const [head, ...body] = rows.filter((row) => !row.every((cell) => /^:?-+:?$/.test(cell)));
      blocks.push(
        <div className="akany-chatbot-table" key={i}>
          <table>
            <thead><tr>{(head || []).map((cell, c) => <th key={c}>{inline(cell)}</th>)}</tr></thead>
            <tbody>
              {body.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{inline(cell)}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      );
    } else if (/^\s*([-*•]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*•]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i++].replace(/^\s*([-*•]|\d+\.)\s+/, ""));
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List key={i}>{items.map((item, n) => <li key={n}>{inline(item)}</li>)}</List>);
    } else if (/^#{1,6}\s/.test(line)) {
      blocks.push(<h4 key={i}>{inline(line.replace(/^#+\s/, ""))}</h4>);
      i += 1;
    } else {
      if (line.trim()) blocks.push(<p key={i}>{inline(line)}</p>);
      i += 1;
    }
  }

  return <>{blocks}</>;
}
