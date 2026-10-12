/** 표 셀의 긴 문자열 — truncate + title로 전체 값을 노출한다(specs/031 R-09, FR-011). */
export default function TruncatedText({ text }: { text: string }) {
  return (
    <span title={text} className="block truncate">
      {text}
    </span>
  )
}
