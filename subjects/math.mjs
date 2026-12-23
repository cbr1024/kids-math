function seededRandom(seed) {
  return (min, max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + seed % (max - min + 1);
  };
}

export function mathProblems({ month, day, edition = 0 }) {
  const random = seededRandom(month * 1000 + day + Math.imul(edition, 834043));
  const problems = [];
  const prompts = new Set();
  const add = (prompt, answer, explanation) => {
    if (prompts.has(prompt)) return;
    prompts.add(prompt);
    problems.push([prompt, answer, explanation]);
  };

  const limit = month === 1 && day < 12 ? 20 : 99;
  while (problems.length < 8) {
    const left = random(2, limit - 1);
    const right = random(1, limit - left);
    const total = left + right;
    if (problems.length % 2 === 0) {
      add(`${left} + ${right} = ______`, total, `${left}에서 ${right}만큼 더 세면 ${total}입니다.`);
    } else {
      add(`${total} - ${right} = ______`, left, `${total}에서 ${right}만큼 빼면 ${left}입니다.`);
    }
  }

  while (problems.length < 12) {
    const left = random(2, 30);
    const missing = random(1, 20);
    const total = left + missing;
    const prompt = problems.length % 2 === 0 ? `${left} + □ = ${total}` : `${total} - □ = ${left}`;
    add(prompt, missing, `두 수의 차가 빈칸에 들어가요. ${total} - ${left} = ${missing}`);
  }

  const number = random(11, 89);
  const step = random(2, 5);
  const start = random(1, 9);
  const tens = Math.floor(number / 10);
  const ones = number % 10;
  add(`${number}의 10의 자리와 1의 자리 숫자는?`, `${tens}, ${ones}`, `10개씩 ${tens}묶음이고 낱개는 ${ones}개예요.`);
  add(`${start}, ${start + step}, ${start + step * 2}, □, □`, `${start + step * 3}, ${start + step * 4}`, `앞의 수에 ${step}씩 더해요.`);

  const smaller = random(10, 49);
  const larger = random(50, 99);
  add(`${smaller}와 ${larger} 중 큰 수는?`, larger, '십의 자리 숫자부터 비교해요.');

  if (month === 1) {
    const hour = random(1, 8);
    const elapsed = random(1, 3);
    add(`오후 ${hour}시에서 ${elapsed}시간 뒤는 몇 시인가요?`, `${hour + elapsed}시`, `시계의 짧은 바늘을 ${elapsed}칸 앞으로 움직여요.`);
  } else {
    const amount = random(2, 5);
    const groups = random(2, 5);
    add(`${amount}개씩 ${groups}묶음은 모두 몇 개인가요?`, amount * groups, `${amount}개를 ${groups}번 더해요.`);
  }

  const names = ['사과', '연필', '사탕', '구슬'];
  for (let index = 0; index < names.length; index += 1) {
    const quantity = random(10, month === 1 ? 35 : 60);
    const change = random(2, 9);
    const extra = random(1, 8);
    const name = names[index];
    if (index === 0) {
      add(`${name}가 ${quantity}개 있습니다. ${change}개를 더 받으면 모두 몇 개일까요?`, quantity + change, `${quantity}개에 ${change}개를 더해요.`);
    } else if (index === 1) {
      add(`${name}이 ${quantity}자루 있습니다. ${change}자루를 주면 몇 자루 남을까요?`, quantity - change, `${quantity}자루에서 ${change}자루를 빼요.`);
    } else if (index === 2) {
      add(`${name}이 ${quantity}개 있습니다. ${change}개를 먹고 ${extra}개를 받으면 몇 개일까요?`, quantity - change + extra, `먹고 남은 사탕은 ${quantity - change}개예요. 여기에 ${extra}개를 더해요.`);
    } else if (month === 2) {
      add(`한 상자에 구슬이 ${change}개씩 있습니다. ${extra}상자에는 모두 몇 개일까요?`, change * extra, `${change}개를 상자 수만큼 더해요.`);
    } else {
      add(`구슬 ${quantity}개 중 빨간 구슬이 ${change}개입니다. 나머지는 몇 개일까요?`, quantity - change, `전체 ${quantity}개에서 빨간 구슬 ${change}개를 빼요.`);
    }
  }

  const n = 10 + (day * 7) % 80;
  const k = 1 + day % 8;
  const odd = n % 2 !== 0;
  add(`${n}은 짝수인가요, 홀수인가요?`, odd ? '홀수' : '짝수', `두 개씩 짝을 지으면 ${odd ? '하나가 남아요.' : '남는 것이 없어요.'}`);
  add(`□ + ${k} = 10`, 10 - k, `10 - ${k} = ${10 - k}`);
  add('삼각형의 꼭짓점은 몇 개인가요?', 3, '변과 변이 만나는 점을 세어요.');
  add('사각형의 변은 몇 개인가요?', 4, '둘레의 곧은 선을 하나씩 세어요.');
  add('공과 주사위 중 잘 굴러가는 것은?', '공', '공은 둥근 모양이에요.');
  add('빨강, 파랑, 빨강, 파랑, □. 다음 색은?', '빨강', '두 색이 번갈아 나와요.');
  add(`오전 ${k}시에서 한 시간 뒤는?`, `${k + 1}시`, '짧은 바늘을 한 칸 앞으로 움직여요.');

  if (month === 1) {
    add(`${n}보다 1 작은 수는?`, n - 1, '바로 앞에 오는 수예요.');
    add('연필과 버스 중 보통 더 긴 것은?', '버스', '두 물건의 길이를 비교해요.');
    add(`사과 ${k}개, 배 ${k + 2}개 중 더 많은 것은?`, '배', '배가 두 개 더 많아요.');
  } else {
    const hundreds = 100 + day * 13;
    add(`${hundreds}의 백의 자리 숫자는?`, Math.floor(hundreds / 100), '오른쪽에서 세 번째 자리가 백의 자리예요.');
    add(`${hundreds}와 ${hundreds + 10} 중 큰 수는?`, hundreds + 10, '백의 자리부터 차례로 비교해요.');
    add(`리본 ${k + 10}cm에서 ${k}cm를 자르면?`, '10cm', '같은 단위끼리 빼요.');
  }
  return problems;
}
