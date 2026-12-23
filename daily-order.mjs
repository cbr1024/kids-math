export function randomFor(seed) {
  let value = seed >>> 0;
  return (min, max) => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return min + (value >>> 8) % (max - min + 1);
  };
}

export function shuffle(items, random) {
  const ordered = [...items];
  for (let index = ordered.length - 1; index > 0; index -= 1) {
    const other = random(0, index);
    [ordered[index], ordered[other]] = [ordered[other], ordered[index]];
  }
  return ordered;
}

export function supplementalOrder(questions, date, subject) {
  const salt = { korean: 1, english: 2, hanja: 3 }[subject];
  const random = randomFor(date.seed + Math.imul(date.edition, 1103515245) + 641 * salt);
  if (subject !== 'korean') return shuffle(questions, random);

  const groupSize = 5;
  const groups = Array.from({ length: questions.length / groupSize }, (_, index) =>
    questions.slice(index * groupSize, (index + 1) * groupSize));
  return shuffle(groups, random).flatMap(([opening, ...followUps], index) =>
    [opening, ...shuffle(followUps, random)].map(([prompt, ...details]) =>
      [prompt.replace(/^글 \d+:/u, `글 ${index + 1}:`), ...details]));
}
