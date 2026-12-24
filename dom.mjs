export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function sentenceLines(text) {
  return text.split(/(?<=[.!?])(?=\s)/u).map((sentence) =>
    element('span', 'sentence-line', sentence));
}
