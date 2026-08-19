// ============================================================
// RICH TEXT — rendu léger du "markdown" produit par le moteur IA
// Gère **gras**, *italique* et les listes "- " / "• ".
// Aucun HTML injecté : tout est converti en éléments React.
// ============================================================

function renderInline(text, keyPrefix) {
  const parts = [];
  // Découpe sur **gras** puis *italique*
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={`${keyPrefix}-b${i++}`}>{token.slice(2, -2)}</strong>);
    } else {
      parts.push(<em key={`${keyPrefix}-i${i++}`} style={{ opacity: 0.85 }}>{token.slice(1, -1)}</em>);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));

  return parts.length ? parts : text;
}

export default function RichText({ content }) {
  const lines = String(content || '').split('\n');

  return (
    <>
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        if (!trimmed) return <div key={idx} style={{ height: 6 }} />;

        // Puce de premier niveau "- " ou de second niveau "• "
        const bullet = trimmed.startsWith('- ') ? 1 : trimmed.startsWith('•') ? 2 : 0;
        if (bullet) {
          const text = bullet === 1 ? trimmed.slice(2) : trimmed.replace(/^•\s*/, '');
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                gap: 8,
                paddingLeft: bullet === 2 ? 14 : 2,
                margin: '3px 0',
                lineHeight: 1.55,
              }}
            >
              <span style={{ color: 'var(--color-primary)', flexShrink: 0 }}>{bullet === 2 ? '◦' : '•'}</span>
              <span style={{ minWidth: 0 }}>{renderInline(text, idx)}</span>
            </div>
          );
        }

        return (
          <p key={idx} style={{ margin: '3px 0', lineHeight: 1.55 }}>
            {renderInline(trimmed, idx)}
          </p>
        );
      })}
    </>
  );
}
