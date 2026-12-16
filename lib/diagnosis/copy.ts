// Web interview diagnosis copy. Delivered verbatim from the product spec;
// do not reword. Labels marked "app" are copied from the Flutter app's
// onboarding result screen (malmijal-app lib/features/onboarding).

export const COPY = {
  page: {
    title: "60초 면접 답변 진단",
    description:
      "면접 질문 하나에 1분 동안 답해 보세요. 답변 내용뿐 아니라 어떻게 말했는지까지 분석해 드려요.",
    freeNote: "첫 분석 무료 · 계정당 1회",
    loggedOutButton: "로그인하고 진단받기",
    appleNote:
      "Apple로 가입한 계정은 아직 웹 로그인을 지원하지 않아요. 앱에서 이용해 주세요.",
    micNote: "녹음을 위해 마이크 권한이 필요해요.",
    // The audio note is split around the privacy link.
    audioNoteBefore: "녹음한 음성은 분석을 위해 서버로 전송되고 보관돼요. 자세한 내용은 ",
    audioNoteLink: "개인정보처리방침",
    audioNoteAfter: "에서 확인할 수 있어요.",
    startButton: "질문 보기",
  },
  question: {
    label: "질문",
    text: "면접장에 착석하셨습니다. 1분 자기소개를 시작해보세요.",
  },
  prep: {
    title: "답변을 준비해 보세요",
    button: "바로 녹음하기",
  },
  recording: {
    title: "녹음 중",
    hint: "1분을 채워서 말해 보세요",
    button: "답변 마치기",
  },
  tooShort: {
    message: "녹음이 너무 짧아요. 조금 더 길게 답해 주세요.",
    button: "다시 녹음하기",
  },
  analyzing: "분석하고 있어요. 잠시만 기다려 주세요.",
  result: {
    ctaTitle: "앱에서 이어서 연습하기",
    ctaSub: "같은 계정으로 로그인하면 이어서 연습할 수 있어요.",
    notFound: "결과를 찾을 수 없어요.",
    // app: ONB-A02 button
    detailButton: "영역별 결과 보기",
    // app: score suffix, `${score.round()}점`
    pointSuffix: "점",
  },
  states: {
    freeUsed: "웹 진단은 계정당 1회만 할 수 있어요. 이어서 연습하려면 앱을 이용해 주세요.",
    freeUsedButton: "지난 결과 보기",
    inProgress: "진행 중인 분석이 있어요. 끝나면 결과를 보여 드릴게요.",
    dailyCap: "오늘은 더 시도할 수 없어요. 내일 다시 시도해 주세요.",
    shortTermLimit: "짧은 시간에 여러 번 시도했어요. 몇 분 뒤 다시 시도해 주세요.",
    failed: "분석에 실패했어요. 무료 1회는 차감되지 않았어요.",
    failedButton: "다시 시도하기",
    micDenied:
      "마이크 권한이 꺼져 있어요. 브라우저 설정에서 마이크를 허용한 뒤 다시 시도해 주세요.",
    unsupported: [
      "이 브라우저에서는 녹음할 수 없어요. Safari나 Chrome에서 malmijal.kr을 열어 주세요.",
      "인스타그램·카카오톡 안에서 열었다면 '다른 브라우저로 열기'를 눌러 주세요.",
    ],
    unavailable: "지금은 진단을 할 수 없어요. 잠시 후 다시 시도해 주세요.",
    pollTimeout: "분석이 길어지고 있어요. 잠시 후 이 페이지를 다시 열어 주세요.",
  },
  inApp: {
    banner: "인스타그램·카카오톡 안에서는 로그인이나 녹음이 안 될 수 있어요. 다른 브라우저로 열어 주세요.",
    kakaoButton: "다른 브라우저로 열기",
  },
} as const;
