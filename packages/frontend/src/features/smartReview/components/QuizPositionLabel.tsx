import { Text } from "@mantine/core";
import type { ReviewRoundPosition } from "../reviewRound";
import { formatCount } from "../todayReviewNumbers";

/** 残りの問題をひと通り解く間の、今が何問目か。正解でも間違いでも、次の問題に進めば番号が進む。 */
export function QuizPositionLabel({
  position,
}: {
  position: ReviewRoundPosition;
}) {
  return (
    <Text ta="center">
      <Text span fz={28} fw={700}>
        {formatCount(position.number)}
      </Text>
      <Text span fz={18} fw={500}>
        {" "}
        {` / ${formatCount(position.total)} 問目`}
      </Text>
    </Text>
  );
}
