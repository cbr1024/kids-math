import { randomFor, shuffle } from '../daily-order.mjs';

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

function withStory(question, prompt, firstStep) {
  return {
    ...question,
    storyVariant: () => ({
      prompt,
      steps: firstStep ? [firstStep, ...question.steps.slice(1)] : question.steps,
    }),
  };
}

function operationStory(question, left, right, settings) {
  return {
    ...question,
    storyVariant: (index) => {
      const [prompt, firstStep] = settings[index](num(left), num(right));
      return { prompt, steps: [firstStep, ...question.steps.slice(1)] };
    },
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
  return withStory(
    problem(`${num(value)} 바로 다음 수는?`, value + 1, ...steps),
    `책을 ${num(value)}쪽까지 읽었어요. 바로 다음 쪽은 몇 쪽일까요?`,
    '책장을 한 장 넘기면 쪽 번호가 1만큼 커져요. 일의 자리부터 1을 더해요.',
  );
}

function previous(value) {
  const steps = [`바로 앞 수는 ${num(value)}에서 1만큼 거꾸로 간 수예요.`];
  if (value % 10 === 0) {
    steps.push(...subtractionQuestion(value, 1).steps.slice(1));
  } else {
    steps.push(`일의 자리 ${value % 10}에서 1을 뺀 값은 ${value % 10 - 1}입니다. 왼쪽 자리는 그대로 써요.`);
  }
  return withStory(
    problem(`${num(value)} 바로 앞 수는?`, value - 1, ...steps),
    `지우는 ${num(value)}번 사물함을 써요. 바로 앞 사물함 번호는?`,
    '앞 번호를 찾으려면 지금 번호에서 1만큼 거꾸로 가요.',
  );
}

function compare(left, right, larger) {
  let position = 3;
  while (digit(left, position) === digit(right, position)) position -= 1;
  const answer = larger ? Math.max(left, right) : Math.min(left, right);
  return withStory(
    problem(
      `${num(left)}와 ${num(right)} 중 ${larger ? '큰' : '작은'} 수는?`,
      answer,
      '왼쪽에서 같은 자리를 차례로 비교해요. 숫자가 처음 달라지는 자리에서 정해져요.',
      `${names[position]}의 자리 숫자는 각각 ${digit(left, position)}, ${digit(right, position)}입니다. 이 자리에서 ${larger ? '더 큰' : '더 작은'} 숫자가 있는 수는 ${num(answer)}입니다.`,
    ),
    `책장에 각각 ${num(left)}권과 ${num(right)}권이 있어요. ${larger ? '더 많은' : '더 적은'} 쪽은 몇 권일까요?`,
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
    withStory(
      problem(`${start}, ${start + step}, ${start + 2 * step}, □. 빈칸에 들어갈 수는?`, start + 3 * step,
        `${start}에서 ${start + step}까지 ${step}만큼 커졌어요. 그다음에도 똑같이 ${step}만큼 커져요.`,
        `마지막에 보이는 ${start + 2 * step}에서 ${step}만큼 더 세면 답은 ${start + 3 * step}입니다.`),
      `콩 봉지에 ${start}개, ${start + step}개, ${start + 2 * step}개가 들어 있어요. 같은 규칙이라면 다음 봉지에는 몇 개가 들어 있을까요?`,
    ),
    following(random(1, 9) * 100 + 99),
  ];
}

function placeQuestion(value, position, askValue = false) {
  const number = digit(value, position);
  const amount = number * 10 ** position;
  const question = `${names[position]}의 자리 ${askValue ? `숫자 ${number}는 얼마를 뜻하나요?` : '숫자는?'}`;
  return withStory(
    problem(
      `${num(value)}에서 ${question}`,
      askValue ? amount : number,
      `오른쪽부터 ${names.slice(0, position + 1).join(' → ')} 순서로 자리를 찾아요.`,
      askValue ? `${num(10 ** position)}개씩 묶은 것이 ${number}묶음이에요. 모두 ${num(amount)}입니다.`
        : `${names[position]}의 자리에서 볼 수 있는 숫자는 ${number}입니다.`,
    ),
    askValue ? `도서관에 책이 ${num(value)}권 있어요. ${question}` : `물건 상자에 ${num(value)}번이 적혀 있어요. ${question}`,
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
    withStory(
      problem(`천 ${thousands}묶음, 백 ${hundreds}묶음, 십 0묶음, 일 ${ones}개를 합치면?`, value - tens * 10,
        '왼쪽부터 천, 백, 십, 일 순서로 한 칸씩 써요.',
        `십 묶음이 없어도 그 칸에 0을 써요. 자리를 붙여 쓴 수는 ${num(value - tens * 10)}입니다.`),
      `스티커는 천 ${thousands}묶음, 백 ${hundreds}묶음, 십 0묶음, 낱장 ${ones}개예요. 모두 몇 장일까요?`,
    ),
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
    steps.push(`${names[position]}의 자리: ${a} + ${b}${carried} = ${total}. ${carry
      ? `이 칸에는 ${total % 10}. ${names[position + 1]}의 자리로 1묶음을 올려요.`
      : `이 칸에는 ${total}.`}`);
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
        steps.push(`${names[source]}의 자리에서 묶음 하나를 풀어요. ${names[source]}은 ${top[source]}, 오른쪽 ${names[source - 1]}은 ${top[source - 1]}이 돼요.`);
        source -= 1;
      }
    }
    steps.push(`${names[position]}의 자리: ${top[position]} - ${below} = ${top[position] - below}. 이 칸에는 ${top[position] - below}.`);
  }
  return problem(`${num(left)} - ${num(right)} = ?`, left - right, ...steps, `남은 수는 ${num(left - right)}입니다.`);
}

const additionSettings = [
  (a, b) => [
    `문구점에 연필이 ${a}자루 있어요. 새 연필을 ${b}자루 들여왔어요. 모두 몇 자루일까요?`,
    `처음에 있던 연필과 새로 온 연필을 합쳐요. ${a} + ${b}입니다.`,
  ],
  (a, b) => [
    `도서관에 그림책 ${a}권과 동화책 ${b}권이 있어요. 책은 모두 몇 권일까요?`,
    `그림책과 동화책을 각각 센 수를 더하면 전체 책 수가 나와요. ${a} + ${b}입니다.`,
  ],
  (a, b) => [
    `운동장에서 빈 병 ${a}개를 모았어요. 교실에서도 ${b}개를 모았어요. 모두 몇 개일까요?`,
    `두 곳에서 모은 병을 한데 모으면 ${a} + ${b}로 셀 수 있어요.`,
  ],
  (a, b) => [
    `박물관에 오전에는 ${a}명, 오후에는 ${b}명이 왔어요. 하루 동안 몇 명이 왔나요?`,
    `하루에 온 사람을 구하려면 오전과 오후의 사람 수를 더해요. ${a} + ${b}입니다.`,
  ],
  (a, b) => [
    `파란 스티커는 ${a}장이에요. 노란 스티커는 파란 것보다 ${b}장 더 많아요. 노란 것은 몇 장일까요?`,
    `노란 스티커는 파란 스티커만큼 있고도 더 남아요. 파란 수에 ${b}를 더해요.`,
  ],
];

const subtractionSettings = [
  (a, b) => [
    `책장에 책이 ${a}권 있어요. 아이들이 ${b}권을 빌려 갔어요. 몇 권이 남았나요?`,
    `처음 책에서 빌려 간 책을 빼요. ${a} - ${b}입니다.`,
  ],
  (a, b) => [
    `종이별을 ${a}개 만들었어요. 전시판에 ${b}개를 붙였어요. 아직 붙이지 않은 별은 몇 개일까요?`,
    `전체 종이별에서 전시판에 붙인 것을 빼면 아직 남은 수가 나와요. ${a} - ${b}입니다.`,
  ],
  (a, b) => [
    `빵집에서 빵을 ${a}개 구웠어요. ${b}개를 팔았어요. 남은 빵은 몇 개일까요?`,
    `진열대에서 팔린 빵이 빠져나갔어요. 처음 수에서 팔린 수를 빼요.`,
  ],
  (a, b) => [
    `한 학교에서 ${a}명, 다른 학교에서 ${b}명이 전시에 갔어요. 몇 명 차이인가요?`,
    `두 수의 차이는 큰 수에서 작은 수를 빼서 구해요. ${a} - ${b}입니다.`,
  ],
  (a, b) => [
    `스티커 ${a}장이 필요해요. 지금 ${b}장이 있어요. 몇 장이 더 필요할까요?`,
    `필요한 수에서 지금 가진 수를 빼면 모자라는 양을 알 수 있어요. ${a} - ${b}입니다.`,
  ],
];

function addition(random) {
  const core = [
    [random(2, 7), random(1, 8)],
    [random(11, 24), random(1, 9)],
    [random(2, 6) * 10 + 9, random(2, 8)],
    [random(21, 59), random(12, 32)],
    [random(61, 79), random(41, 58)],
    [random(1, 9) * 10 + 9, 1],
    [random(2, 7) * 10 + 9, 11],
  ];
  return core.map(([left, right]) => operationStory(additionQuestion(left, right), left, right, additionSettings));
}

function subtraction(random) {
  const core = [
    [random(6, 9), random(1, 5)],
    [random(11, 29), random(1, 9)],
    [random(2, 6) * 10 + 1, random(3, 8)],
    [random(35, 69), random(12, 29)],
    [random(70, 99), random(33, 69)],
    [random(2, 9) * 10, 1],
    [random(3, 8) * 10 + 2, 15],
  ];
  return core.map(([left, right]) => operationStory(subtractionQuestion(left, right), left, right, subtractionSettings));
}

function arithmeticExtension(topic, random) {
  const add = topic === 'addition';
  const pairs = add
    ? [[random(115, 185), random(115, 260)], [random(1, 8) * 100 + 11, 11]]
    : [[random(220, 480), random(111, 211)], [random(2, 9) * 100 + 2, 15]];
  const question = add ? additionQuestion : subtractionQuestion;
  const stories = add ? additionSettings : subtractionSettings;
  return pairs.map(([left, right]) => ({
    ...operationStory(question(left, right), left, right, stories),
    extension: true,
  }));
}

const generators = { numbers, places, addition, subtraction };

export function dailyMath(topic, date) {
  const variant = Math.imul(date.edition ?? 0, 1103515245);
  const random = randomFor(date.seed + variant + 1000 * mathTopics.findIndex(({ id }) => id === topic));
  const generate = generators[topic];
  const arithmetic = topic === 'addition' || topic === 'subtraction';
  const coreCount = arithmetic ? dailyQuestionCount - 2 : dailyQuestionCount;
  const questions = new Map();
  while (questions.size < coreCount) {
    for (const question of generate(random)) {
      questions.set(question.prompt, question);
    }
  }
  const core = [...questions.values()].slice(0, coreCount);
  const practice = arithmetic ? core.concat(arithmeticExtension(topic, random)) : core;
  const worksheet = practice.map(({ storyVariant, ...question }, index) =>
    index % 3 !== 1 ? question : { ...question, ...storyVariant(Math.floor(index / 3)), story: true });
  const calculations = shuffle(worksheet.filter(({ story }) => !story), random);
  const stories = shuffle(worksheet.filter(({ story }) => story), random);
  return stories.flatMap((story, index) => shuffle([calculations[index * 2], calculations[index * 2 + 1], story], random));
}
