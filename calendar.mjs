export const year = 2027;
export const months = [
  { number: 1, description: '1학년 복습' },
  { number: 2, description: '2학년 준비' },
];

export const schoolDays = [];
for (const month of months) {
  const lastDay = new Date(Date.UTC(year, month.number, 0)).getUTCDate();
  for (let day = 1; day <= lastDay; day += 1) {
    const weekday = new Date(Date.UTC(year, month.number - 1, day)).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    schoolDays.push({
      index: schoolDays.length,
      month: month.number,
      day,
      weekday: '일월화수목금토'[weekday],
      description: month.description,
    });
  }
}
