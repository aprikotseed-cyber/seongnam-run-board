// 현황판 설정 — 이 파일만 고치면 됩니다.
window.BOARD_CONFIG = {
  // 홍보 영상: 아래 셋 중 하나를 넣으세요. 비워 두면 '홍보 영상 자리'가 보입니다.
  //  - 같은 폴더의 동영상 파일: "promo.mp4"
  //  - 유튜브 링크: "https://www.youtube.com/watch?v=영상ID" 또는 "https://youtu.be/영상ID"
  //  - 다른 동영상 파일 주소: "https://.../promo.mp4"
  // 주소 뒤에 ?video=링크 를 붙여도 이 값 대신 쓰입니다.
  video: "promo-h264.mp4",

  // 라스런월드 서버의 공개 합계 주소. 비워 두면 '예시 데이터'로 화면을 보여 줍니다.
  dataUrl: "",

  // 숫자를 새로 받아오는 간격(분)
  refreshMinutes: 5,

  // 학교 목록 한 쪽을 보여 주는 시간(초)
  schoolPageSeconds: 10,
};
