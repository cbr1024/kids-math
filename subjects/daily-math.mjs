export const dailyQuestionCount = 15;

export const mathTopics = [
  { id: 'numbers', glyph: '123', title: '수의 이해', description: '다음 수와 큰 수 찾기' },
  { id: 'places', glyph: '10', title: '자리 이해', description: '일·십·백·천과 빈 자리 0' },
  { id: 'addition', glyph: '＋', title: '더하기', description: '같은 자리끼리 더하고 받아올리기' },
  { id: 'subtraction', glyph: '−', title: '빼기', description: '같은 자리끼리 빼고 받아내리기' },
];

const names = ['일', '십', '백', '천'];
const format = new Intl.NumberFormat('ko-KR');
const num = (value) => format.format(value);
const digit = (value, position) => Math.floor(value / 10 ** position) % 10;

function problem(prompt, answer, ...steps) {
  return { prompt, answer, steps };
}

function randomFor(seed) {
  let value = seed >>> 0;
  return (min, max) => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return min + (value >>> 8) % (max - min + 1);
  };
}

function following(value) {
  const steps = [`다음 수는 ${num(value)}에서 하나 더 큰 수예요. 일의 자리부터 1을 더해요.`];
  let position = 0;
  while (digit(value, position) === 9) {
    steps.push(`${names[position]}의 자리가 9라서 1을 더하면 10이에요. 이 자리에는 0을 쓰고 왼쪽 ${names[position + 1]}의 자리로 1묶음을 옮겨요.`);
    position += 1;
  }
  steps.push(`${names[position]}의 자리에서 ${digit(value, position)}에 1을 더해요. 다음 수는 ${num(value + 1)}입니다.`);
  return problem(`${num(value)} 바로 다음 수는?`, value + 1, ...steps);
}

function previous(value) {
  const steps = [`바로 앞 수는 ${num(value)}에서 1만큼 거꾸로 간 수예요.`];
  if (value % 10 === 0) {
    steps.push(...subtractionQuestion(value, 1).steps.slice(1));
  } else {
    steps.push(`일의 자리 ${value % 10}에서 1을 뺀 값은 ${value % 10 - 1}입니다. 왼쪽 자리는 그대로 써요.`);
  }
  return problem(`${num(value)} 바로 앞 수는?`, value - 1, ...steps);
}

function compare(left, right, larger) {
  let position = 3;
  while (digit(left, position) === digit(right, position)) position -= 1;
  const answer = larger ? Math.max(left, right) : Math.min(left, right);
  return problem(
    `${num(left)}와 ${num(right)} 중 ${larger ? '큰' : '작은'} 수는?`,
    answer,
    '왼쪽에서 같은 자리를 차례로 비교해요. 숫자가 처음 달라지는 자리에서 정해져요.',
    `${names[position]}의 자리 숫자는 각각 ${digit(left, position)}, ${digit(right, position)}입니다. 이 자리에서 ${larger ? '더 큰' : '더 작은'} 숫자가 있는 수는 ${num(answer)}입니다.`,
  );
}

function numbers(random) {
  const start = random(2, 12);
  const step = random(2, 5);
  const left = random(121, 329);
  const right = left + random(1, 44);
  return [
    following(random(11, 37)),
    previous(10 * random(1, 5) + random(1, 9)),
    following(100 * random(1, 8) + 10 * random(1, 8) + 9),
    previous(10 * random(2, 24)),
    compare(left, right, true),
    compare(right + 4, left, false),
    problem(`${start}, ${start + step}, ${start + 2 * step}, □. 빈칸에 들어갈 수는?`, start + 3 * step,
      `${start}에서 ${start + step}까지 ${step}만큼 커졌어요. 그다음에도 똑같이 ${step}만큼 커져요.`,
      `마지막에 보이는 ${start + 2 * step}에서 ${step}만큼 더 세면 답은 ${start + 3 * step}입니다.`),
    following(random(1, 9) * 100 + 99),
  ];
}

function placeQuestion(value, position, askValue = false) {
  const number = digit(value, position);
  const amount = number * 10 ** position;
  return problem(
    `${num(value)}에서 ${names[position]}의 자리 ${askValue ? `숫자 ${number}는 얼마를 뜻하나요?` : '숫자는?'}`,
    askValue ? amount : number,
    `오른쪽부터 ${names.slice(0, position + 1).join(' → ')} 순서로 자리를 찾아요.`,
    askValue ? `${num(10 ** position)}개씩 묶은 것이 ${number}묶음이에요. 모두 ${num(amount)}입니다.`
      : `${names[position]}의 자리에서 볼 수 있는 숫자는 ${number}입니다.`,
  );
}

function places(random) {
  const thousands = random(1, 8);
  const hundreds = random(1, 9);
  const tens = random(2, 8);
  const ones = random(1, 9);
  const value = thousands * 1000 + hundreds * 100 + tens * 10 + ones;
  return [
    placeQuestion(random(12, 98), 0),
    placeQuestion(random(102, 698), 1),
    placeQuestion(random(150, 799), 2),
    placeQuestion(value, 3),
    placeQuestion(thousands * 1000 + tens * 10 + ones, 2),
    placeQuestion(value, 2, true),
    problem(`천 ${thousands}묶음, 백 ${hundreds}묶음, 십 0묶음, 일 ${ones}개를 합치면?`, value - tens * 10,
      '왼쪽부터 천, 백, 십, 일 순서로 한 칸씩 써요.',
      `십 묶음이 없어도 그 칸에 0을 써요. 자리를 붙여 쓴 수는 ${num(value - tens * 10)}입니다.`),
    placeQuestion(value, 1, true),
  ];
}

function additionQuestion(left, right) {
  const answer = left + right;
  if (left < 10 && right < 10) {
    const counting = Array.from({ length: right }, (_, index) => left + index + 1);
    return problem(`${left} + ${right} = ?`, answer,
      `사탕이 ${left}개 있어요. ${right}개를 더 받는다고 생각해 봐요.`,
      `${left}에서 하나씩 ${right}번 더 세어 봐요. ${counting.join(', ')}. 마지막에 센 수가 답이에요.`);
  }
  const steps = ['두 수의 맨 오른쪽을 맞춰 써요. 일의 자리부터 같은 자리끼리 더해요.'];
  let carry = 0;
  for (let position = 0; position < String(answer).length; position += 1) {
    const a = digit(left, position);
    const b = digit(right, position);
    const total = a + b + carry;
    const carried = carry ? ` + ${carry}(올라온 묶음)` : '';
    carry = Math.floor(total / 10);
    steps.push(`${names[position]}의 자리에서 ${a} + ${b}${carried} = ${total}. ${carry
      ? `이 칸에 쓰는 숫자는 ${total % 10}입니다. ${names[position + 1]}의 자리로 1묶음을 올려요.`
      : `이 칸에 쓰는 숫자는 ${total}입니다.`}`);
  }
  return problem(`${num(left)} + ${num(right)} = ?`, answer, ...steps, `완성한 수는 ${num(answer)}입니다.`);
}

function subtractionQuestion(left, right) {
  if (left < 10 && right < 10) {
    const counting = Array.from({ length: right }, (_, index) => left - index - 1);
    return problem(`${left} - ${right} = ?`, left - right,
      `사탕이 ${left}개 있어요. ${right}개를 친구에게 준다고 생각해 봐요.`,
      `${left}에서 하나씩 ${right}번 거꾸로 세어 봐요. ${counting.join(', ')}. 마지막 수만큼 남아요.`);
  }
  const width = String(left).length;
  const top = Array.from({ length: width }, (_, position) => digit(left, position));
  const steps = ['두 수의 맨 오른쪽을 맞춰 써요. 위에 있는 수에서 아래 수를 일의 자리부터 빼요.'];
  for (let position = 0; position < width; position += 1) {
    const below = digit(right, position);
    if (top[position] < below) {
      let source = position + 1;
      while (top[source] === 0) source += 1;
      while (source > position) {
        top[source] -= 1;
        top[source - 1] += 10;
        steps.push(`${names[source]}의 자리에서 묶음 하나를 풀어요. ${names[source]}의 자리에서 1이 줄어 ${top[source]}, 바로 오른쪽 ${names[source - 1]}의 자리에는 10이 더해져 ${top[source - 1]}입니다.`);
        source -= 1;
      }
    }
    steps.push(`${names[position]}의 자리에서 ${top[position]} - ${below} = ${top[position] - below}. 이 칸에 쓰는 숫자는 ${top[position] - below}입니다.`);
  }
  return problem(`${num(left)} - ${num(right)} = ?`, left - right, ...steps, `남은 수는 ${num(left - right)}입니다.`);
}

function addition(random) {
  return [
    [random(2, 7), random(1, 8)],
    [random(11, 24), random(1, 9)],
    [random(2, 6) * 10 + 9, random(2, 8)],
    [random(21, 59), random(12, 32)],
    [random(111, 149), random(11, 28)],
    [random(151, 382), random(124, 367)],
    [random(1, 9) * 100 - 1, 1],
    [random(2, 7) * 100 + 9, 11],
  ].map(([left, right]) => additionQuestion(left, right));
}

function subtraction(random) {
  return [
    [random(6, 9), random(1, 5)],
    [random(11, 29), random(1, 9)],
    [random(2, 6) * 10 + 1, random(3, 8)],
    [random(35, 69), random(12, 29)],
    [random(112, 158), random(12, 37)],
    [random(223, 482), random(112, 211)],
    [random(1, 9) * 100, 1],
    [random(2, 7) * 100 + 2, 15],
  ].map(([left, right]) => subtractionQuestion(left, right));
}

const generators = { numbers, places, addition, subtraction };

export function dailyMath(topic, date) {
  const variant = Math.imul(date.edition ?? 0, 1103515245);
  const random = randomFor(date.seed + variant + 1000 * mathTopics.findIndex(({ id }) => id === topic));
  const generate = generators[topic];
  const questions = new Map();
  while (questions.size < dailyQuestionCount) {
    for (const question of generate(random)) {
      questions.set(question.prompt, question);
    }
  }
  return [...questions.values()].slice(0, dailyQuestionCount);
}
