const characters = [
  '一:한 일', '二:두 이', '三:석 삼', '四:넉 사', '五:다섯 오',
  '六:여섯 육', '七:일곱 칠', '八:여덟 팔', '九:아홉 구', '十:열 십',
  '人:사람 인', '大:큰 대', '小:작을 소', '山:메 산', '水:물 수',
  '火:불 화', '木:나무 목', '日:날 일', '月:달 월', '土:흙 토',
  '口:입 구', '目:눈 목', '耳:귀 이', '手:손 수', '足:발 족',
  '上:위 상', '下:아래 하', '中:가운데 중', '王:임금 왕', '子:아들 자',
  '女:여자 여', '男:사내 남', '父:아버지 부', '母:어머니 모', '天:하늘 천',
  '地:땅 지', '白:흰 백', '靑:푸를 청', '赤:붉을 적', '金:쇠 금',
].map((pair) => pair.split(':'));

export function hanjaProblems({ index }) {
  return Array.from({ length: 30 }, (_, question) => {
    const [character, reading] = characters[(index * 3 + question) % characters.length];
    if (question % 3 === 0) {
      return [`${character}의 뜻과 소리를 쓰세요.`, reading, `${character}의 뜻과 소리는 ‘${reading}’이에요.`];
    }
    if (question % 3 === 1) {
      return [`‘${reading}’에 알맞은 한자를 쓰세요.`, character, `‘${reading}’에 해당하는 한자를 찾아요.`];
    }
    return [`${character}를 두 번 따라 쓰세요.`, `${character} ${character}`, '한자의 모양을 살펴보고 천천히 따라 써요.'];
  });
}
