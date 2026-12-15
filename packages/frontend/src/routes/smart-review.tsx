import SmartReviewScreen from "@/features/smartReview/components/SmartReviewScreen";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/smart-review")({
  component: SmartReviewScreen,
});
