// 예시 데이터 — 서버 주소(config.js dataUrl)가 없을 때만 씁니다. 학교 이름과 숫자는 모두 지어낸 것입니다.
window.SAMPLE_DATA = (() => {
  const names = [
    "가온초", "나래초", "다솜초", "라온초", "마루초", "바름초", "사랑초", "아름초", "자람초", "차오름초",
    "누리초", "한별초", "푸른초", "새솔초", "하늘초", "은빛초", "꿈나무초", "햇살초", "솔빛초", "보람초",
    "미르초", "늘봄초", "단비초", "슬기초", "온새미초", "여울초", "해밀초", "가람초", "도담초", "별빛초",
    "윤슬초", "이룸초", "초롱초", "한울초", "희망초", "버들초",
  ];
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const schools = names.map((name) => ({
    name,
    meters: Math.round((80 + rand() * 1100) * 1000),
    today: Math.round(rand() * 9000),
  }));
  const meters = schools.reduce((s, x) => s + x.meters, 0);
  const today = schools.reduce((s, x) => s + x.today, 0);
  return {
    updatedAt: Date.now() - 23 * 60 * 1000,
    region: { name: "성남", meters, today, schools: schools.length, runners: 6842 },
    schools,
  };
})();
