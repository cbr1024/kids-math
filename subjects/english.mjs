const vocabulary = [
  'apple:사과 banana:바나나 grape:포도 orange:오렌지 peach:복숭아 pear:배',
  'cat:고양이 dog:개 bird:새 fish:물고기 rabbit:토끼 bear:곰 lion:사자 duck:오리',
  'book:책 pencil:연필 bag:가방 desk:책상 chair:의자 pen:펜',
  'red:빨간색 blue:파란색 yellow:노란색 green:초록색 white:흰색 black:검은색',
  'sun:해 moon:달 star:별 sky:하늘 tree:나무 flower:꽃 water:물 milk:우유',
  'bread:빵 rice:밥 egg:달걀 ball:공 hat:모자 shoe:신발',
  'hand:손 foot:발 eye:눈 nose:코 ear:귀 mouth:입',
  'one:하나 two:둘 three:셋 four:넷 five:다섯 six:여섯 seven:일곱 eight:여덟 nine:아홉 ten:열',
  'happy:행복한 sad:슬픈 big:큰 small:작은 hot:뜨거운 cold:차가운',
  'run:달리다 jump:뛰다 read:읽다 eat:먹다 swim:수영하다 sing:노래하다',
].join(' ').split(' ').map((pair) => pair.split(':'));

export function englishProblems({ month, index }) {
  return Array.from({ length: 30 }, (_, question) => {
    const [word, meaning] = vocabulary[(index * 7 + question * 3) % vocabulary.length];
    if (question % 3 === 0) {
      return [`${word}의 뜻을 쓰세요.`, meaning, `${word}의 우리말 뜻은 ‘${meaning}’이에요.`];
    }
    if (question % 3 === 1) {
      return [`‘${meaning}’를 영어로 쓰세요.`, word, `철자를 하나씩 읽어요. ${[...word].join(' · ')}`];
    }
    if (month === 1) {
      return [`${word}의 첫 글자를 쓰세요.`, word[0], `첫 글자는 ${word[0]}예요.`];
    }
    return [`빈칸에 알맞은 알파벳을 쓰세요. ${word[0]}_${word.slice(2)} (${meaning})`, word[1], `두 번째 글자는 ${word[1]}예요.`];
  });
}
