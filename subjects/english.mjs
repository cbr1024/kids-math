const words = [
  ['cat', '고양이'], ['dog', '개'], ['pen', '펜'], ['pig', '돼지'],
  ['bag', '가방'], ['sun', '해'], ['hat', '모자'], ['bus', '버스'],
  ['cup', '컵'], ['bed', '침대'], ['map', '지도'], ['box', '상자'],
  ['hen', '암탉'], ['fox', '여우'], ['fan', '선풍기'], ['cap', '챙이 있는 모자'],
];

const situations = [
  ['I have a red bag.', '가방은 무슨 색인가요?', '빨간색', 'red는 빨간색이에요. red가 bag 앞에서 가방의 색을 알려 줘요.'],
  ['This is my sister.', '누구를 소개하고 있나요?', '여자 형제', 'sister는 언니, 누나 또는 여동생을 뜻해요.'],
  ['I like milk.', '무엇을 좋아하나요?', '우유', 'I like는 ‘나는 좋아해요’이고, milk는 우유예요.'],
  ['I have two pencils.', '연필은 몇 자루인가요?', '두 자루', 'two는 둘을 뜻하고 pencils는 연필을 뜻해요.'],
  ['My hat is blue.', '모자는 무슨 색인가요?', '파란색', 'hat은 모자이고 blue는 파란색이에요.'],
  ['I can swim.', '무엇을 할 수 있나요?', '수영', 'can은 ‘할 수 있다’, swim은 ‘수영하다’예요.'],
  ['I am happy.', '기분이 어떤가요?', '기뻐요', 'happy는 기쁘거나 행복한 기분을 나타내요.'],
  ['Open your book.', '어떤 행동을 하라는 뜻인가요?', '책을 펴세요.', 'open은 ‘열다’, book은 책이에요.'],
  ['I see a bird.', '무엇이 보이나요?', '새', 'I see는 ‘나는 봐요’, bird는 새예요.'],
  ['This is my desk.', '무엇을 가리키고 있나요?', '책상', 'this는 ‘이것’, desk는 책상이에요.'],
  ['I have three books.', '책은 몇 권인가요?', '세 권', 'three는 셋을 뜻해요. books는 책을 뜻해요.'],
  ['I am cold.', '어떤 느낌인가요?', '추워요', 'cold는 ‘차가운’ 또는 ‘추운’이라는 뜻이에요.'],
  ['Touch your nose.', '어디를 만져야 하나요?', '코', 'touch는 ‘만지다’, nose는 코예요.'],
  ['The ball is small.', '공의 크기는 어떤가요?', '작아요', 'ball은 공이고 small은 작다는 뜻이에요.'],
  ['This is my friend.', '누구를 소개하고 있나요?', '친구', 'my friend는 ‘내 친구’라는 뜻이에요.'],
  ['I like apples.', '무엇을 좋아하나요?', '사과', 'apples는 사과를 가리켜요.'],
];

export function englishProblems({ index }) {
  return Array.from({ length: 6 }, (_, group) => {
    const upper = String.fromCharCode(65 + (index + group * 3) % 26);
    const lower = String.fromCharCode(97 + (index + group * 3 + 13) % 26);
    const wordIndex = (index + group * 5) % words.length;
    const [word, meaning] = words[wordIndex];
    const [spelling, clue] = words[(wordIndex + 8) % words.length];
    const [sentence, ask, answer, explanation] = situations[(index + group * 7) % situations.length];
    return [
      [`대문자 ${upper}에 짝이 되는 소문자를 쓰세요.`, upper.toLowerCase(), `${upper}와 ${upper.toLowerCase()}는 같은 알파벳의 대문자와 소문자예요.`],
      [`소문자 ${lower}에 짝이 되는 대문자를 쓰세요.`, lower.toUpperCase(), `${lower.toUpperCase()}가 ${lower}의 대문자예요.`],
      [`${word}의 뜻을 쓰세요.`, meaning, `${word}는 ‘${meaning}’이라는 뜻이에요.`],
      [`빈칸에 들어갈 글자를 쓰세요. ${spelling[0]}_${spelling[2]} (${clue})`, spelling[1],
        `${[...spelling].join(' · ')} 순서로 써요. 가운데 글자는 ${spelling[1]}예요.`],
      [`${sentence} — ${ask}`, answer, explanation],
    ];
  }).flat();
}
