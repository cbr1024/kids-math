const stories = [
  ['민수', '학교', '책', '친구', '함께 책을 읽었어요.'],
  ['수지', '공원', '공', '동생', '함께 공놀이를 했어요.'],
  ['지우', '도서관', '그림책', '엄마', '함께 그림책을 읽었어요.'],
  ['하늘', '놀이터', '줄넘기', '친구', '함께 줄넘기를 했어요.'],
  ['유나', '집', '색종이', '언니', '함께 종이접기를 했어요.'],
  ['준호', '운동장', '축구공', '형', '함께 축구를 했어요.'],
  ['서연', '정원', '물뿌리개', '아빠', '함께 꽃에 물을 주었어요.'],
  ['도윤', '교실', '색연필', '친구', '함께 그림을 그렸어요.'],
  ['지민', '바닷가', '모래삽', '동생', '함께 모래성을 만들었어요.'],
  ['예린', '부엌', '접시', '할머니', '함께 간식을 준비했어요.'],
];

function withParticle(word, consonant, vowel) {
  const endsInConsonant = (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;
  return word + (endsInConsonant ? consonant : vowel);
}

export function koreanProblems({ index }) {
  const passages = Array.from({ length: 6 }, (_, passage) => {
    const offset = passage < 5 ? passage * 2 : 1;
    const [name, place, item, companion, activity] = stories[(index + offset) % stories.length];
    const title = `글 ${passage + 1}`;
    const story = `${withParticle(name, '은', '는')} 아침에 일찍 일어났어요. ${withParticle(companion, '과', '와')} 함께 ${place}에 갔어요. ${withParticle(item, '을', '를')} 가져갔어요. ${activity} 집에 돌아와 즐거웠던 일을 이야기했어요.`;
    const lastQuestion = passage % 2 === 0
      ? [`${title}: 무엇을 했나요?`, activity, '네 번째 문장에서 함께 한 일을 찾아요.']
      : [`${title}: 글을 읽고 느낀 점을 한 문장으로 쓰세요.`, '예: 함께 놀면 즐거울 것 같아요.', '글과 관련된 자신의 생각을 쓰면 돼요.'];
    return [
      [`${title}: 누가 갔나요?`, name, '첫 문장에 나온 사람을 찾아요.', story],
      [`${title}: 어디에 갔나요?`, place, '두 번째 문장에서 장소를 찾아요.'],
      [`${title}: 누구와 갔나요?`, companion, '함께 간 사람을 찾아요.'],
      [`${title}: 무엇을 가져갔나요?`, item, '세 번째 문장을 읽어 봐요.'],
      lastQuestion,
    ];
  });
  return passages.flat();
}
