/**
 * 실행주기 설명 (Cron Expression) 모달 콘텐츠 — Figma 10:117975 전문
 * (specs/017 contracts/ui-contract.md §6 전사). 정보 문서 상수라 컴포넌트에서
 * map 렌더만 하고 cron 해석·실행 엔진은 구현하지 않는다(FR-019).
 */

export const CRON_HELP_TITLE = '실행주기 설명 (Cron Expression)'

export const CRON_FORMAT_GUIDE = {
  title: '실행주기 입력 형식',
  description:
    'Quartz Cron 표현 식은 공백으로 구분되는 6개 또는 7개의 필드로 구성됩니다. 각 필드의 순서는 다음과 같습니다.',
  fieldOrder: '[초] [분] [시] [일] [월] [요일] [연도]',
  cautionTitle: '주의사항',
  cautions: [
    // SCHEDULER-API-UI-DIFF-013: 서버 계약(Quartz 6필드, 연도·C 미지원, 최소 60초, KST 해석) — Figma 원문 위에 병기(디자인 문구 갱신 요청)
    "이 시스템은 6필드(초 분 시 일 월 요일)만 지원하며 연도 필드와 'C'는 사용할 수 없습니다. 최소 실행 간격은 60초이고 한국 시간(Asia/Seoul) 기준으로 해석됩니다.",
    '일자를 나타내는 필드와 요일을 나타내는 필드는 동시에 설정 할 수 없습니다. 이 경우는 둘 중 하나의 필드는 "?"로 설정하여, 고려되지 않도록 하여야 합니다.',
    "'C' 문자에 대한 구현은 완전하지 않습니다.",
  ],
} as const

export interface CronFieldRow {
  name: string
  required: string
  values: string
  specialCharacters: string
}

export const CRON_FIELD_ROWS: readonly CronFieldRow[] = [
  { name: '초', required: 'Y', values: '0-59', specialCharacters: ',-*/' },
  { name: '분', required: 'Y', values: '0-59', specialCharacters: ',-*/' },
  { name: '시', required: 'Y', values: '0-23', specialCharacters: ',-*/' },
  { name: '일', required: 'Y', values: '1-31', specialCharacters: ',-*?/LWC' },
  { name: '월', required: 'Y', values: '1-12 or JAN-DEC', specialCharacters: ',-*/' },
  { name: '요일', required: 'Y', values: '1-7 or SUN-SAT', specialCharacters: ',-*?/LC#' },
  // SCHEDULER-API-UI-DIFF-013: 연도(7번째) 필드는 서버가 400으로 거부 — Figma 원문 유지 + 미지원 표기
  { name: '년도 (미지원)', required: 'N', values: 'empty, 1970-2099', specialCharacters: ',-*/' },
] as const

export interface CronSpecialCharacterRow {
  symbol: string
  description: string
}

export const CRON_SPECIAL_CHARACTER_ROWS: readonly CronSpecialCharacterRow[] = [
  {
    symbol: '*',
    description:
      '매초, 매분, 매시, 매일, 매월, 매년을 의미입니다. 예를 들어, 분을 나타내는 두 번째 필드가 "*"인 경우는 매분 수행한다는 의미입니다.',
  },
  {
    symbol: '?',
    description:
      '해당 필드를 고려하지 않는다는 의미입니다. 일자를 나타내는 필드와 요일을 나타내는 필드는 동시에 설정 할 수 없습니다. 이 경우는 둘 중 하나의 필드는 "?"로 설정하여, 고려되지 않도록 하여야 합니다.',
  },
  {
    symbol: '-',
    description: '일련의 범위를 나타낼 때 사용합니다. 예를 들어 "10-12"는 10,11,12를 의미합니다.',
  },
  {
    symbol: ',',
    description:
      '일련의 값들을 나열하기 위하여 사용합니다. 예를 들어, 분을 나타내는 필드가 "1,3,5"로 설정되어 있을 경우, 1분, 3분, 5분에 Job이 수행된다는 의미입니다. 요일의 경우는 쉼표로 값을 나타내는 숫자와 문자열을 사용할 수 있습니다. 예를 들어, 요일 필드의 "MON,WED,FRI"는 월요일, 수요일, 금요일에 Job이 수행된다는 의미입니다.',
  },
  {
    symbol: '/',
    description:
      '초기치를 기준으로 일정한 값으로 증가 되는 값들을 나타낼 때 사용합니다. 예를 들어, 초를 나타내는 필드의 "0/15"는 0초를 시작으로 15초씩 증가하는 값들을 의미합니다. 즉, "0, 15, 30, 45"와 동일한 의미입니다. 그리고 "5/15"은 "5, 20, 35, 50"과 같은 의미입니다. "/"앞에 "*"를 사용할 경우는 "*"가 0의 의미를 갖습니다. ("*/5" == "0/5")',
  },
  {
    symbol: 'L',
    description:
      '마지막을 나타내는 "last"의 약어로 일자 필드 및 요일 필드에서 사용 할 수 있으며, 필드 마다 다른 의미를 나타냅니다. 일자 필드에서 사용 시에는 그 달의 마지막 날짜를 나타냅니다. 예를 들어, 1월은 31일이 마지막 날이고 2월은 28일이 마지막 날입니다. 그리고 요일 필드에서 "L"만을 사용할 경우는 7또는 SAT(토요일)을 나타냅니다. "L"앞에 숫자를 사용할 경우는 매달 마지막 XXX 요일이라는 의미를 갖습니다. 예를 들어, "6L"은 그 달의 마지막 금요일을 의미합니다.',
  },
  {
    symbol: 'W',
    description:
      '주중을 나타내는 "weekday"의 약어입니다. 일자를 나타내는 필드에서 사용하며 주어진 일자에 근접한 Weekday (Monday-Friday)를 나타낼 때 사용합니다. 예를 들어 "15W"는 매달 15일에 근접한 Weekday 를 의미합니다. 만약 그 달의 15일이 토요일이라면 금요일인 14일에 Job이 수행됩니다. 만약 그 달의 15일이 일요일이라면 월요일인 16일에 수행 됩니다. 만약 15일이 수요일이라면 15일에 수행됩니다. 그러나 "1W"로 설정되어 있고 1일이 토요일이라면 금요일인 이전달의 마지막 날이 아니라 3일 후인 월요일에 수행됩니다.',
  },
  {
    symbol: '#',
    description:
      '그 달의 n 번째 요일을 나타내기 위하여 요일 필드에 사용합니다. 예를 들어 "6#3"은 3번째 금요일을 의미("6" = Friday, "#3" = 3번째)입니다. 다른 예로 "2#1"은 첫 번째 월요일을 "4#5"은 다섯 번째 수요일을 의미합니다. "4#5"의 경우 만약 그 달에 5번째 수요일이 없는 경우 해당 월에는 Job이 수행되지 않습니다.',
  },
  {
    symbol: 'C',
    // SCHEDULER-API-UI-DIFF-013: 서버 미지원 특수문자
    description:
      '(이 시스템 미지원) "calendar"의 약자로 트리거에 설정된 Quartz Calendar에 의하여 해당 값이 결정됩니다. Calendar가 설정되어 있지 않으면, 트리거의 실행에 대하여 항상 허용하는 Calendar가 설정된 것으로 간주합니다.',
  },
] as const

export interface CronExampleRow {
  expression: string
  description: string
}

export const CRON_EXAMPLE_ROWS: readonly CronExampleRow[] = [
  { expression: '0 0 12 * * ?', description: '매일 12시 정각에 실행' },
  { expression: '0 15 10 ? * *', description: '매일 10시 15분에 실행' },
  { expression: '0 15 10 * * ?', description: '매일 10시 15분에 실행' },
  { expression: '0 15 10 * * ? *', description: '매일 10시 15분에 실행 — 연도 필드 미지원(7필드)' },
  { expression: '0 15 10 * * ? 2005', description: '2005년도에 한하여 매일 10시 15분에 실행 — 연도 필드 미지원' },
  { expression: '0 * 14 * * ?', description: '매일 2시부터 2시 59분까지 매분 실행' },
  { expression: '0 0/5 14 * * ?', description: '매일 2시 정각부터 2시 55분까지 매5분마다 실행' },
  {
    expression: '0 0/5 14,18 * * ?',
    description:
      '매일 2시 정각부터 2시 55분까지 매 5분마다 그리고 6시 정각부터 6시 55분까지 매 5분마다 실행',
  },
  { expression: '0 0-5 14 * * ?', description: '매일 2시 정각부터 2시 5분까지 매분마다 실행' },
  { expression: '0 10,44 14 ? 3 WED', description: '3월 매주 수요일 2시 10분과 2시 44분에 실행' },
  { expression: '0 15 10 ? * MON-FRI', description: '매주 월요일부터 금요일 10시 15분에 실행' },
  { expression: '0 15 10 15 * ?', description: '매달 15일 10시 15분에 실행' },
  { expression: '0 15 10 L * ?', description: '매달 마지막 날 10시 15분에 실행' },
  { expression: '0 15 10 ? * 6L', description: '매달 마지막 금요일 10시 15분에 실행' },
  {
    expression: '0 15 10 ? * 6L 2002-2005',
    description: '2002년부터 2005년 매달 마지막 금요일 10시 15분에 실행 — 연도 필드 미지원',
  },
  { expression: '0 15 10 ? * 6#3', description: '매달 3번째 금요일 10시 15분에 실행' },
  { expression: '0 0 12 1/5 * ?', description: '매달 1일부터 5일 간격으로 12시에 실행' },
  { expression: '0 11 11 11 11 ?', description: '매년 11월 11일 11시 11분에 실행' },
] as const
