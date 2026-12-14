import { QuizRequestParams } from "@/types";
import { ContextModalProps } from "@mantine/modals";

import FilteringForm from "./FilteringForm";

interface FilteringContextModalInnerProps {
  isFilterKeyword?: boolean;
  initialMaxView?: number;
  onSubmit?: (params: QuizRequestParams) => void;
}

export default function FilteringContextModal({
  id,
  context,
  innerProps,
}: ContextModalProps<FilteringContextModalInnerProps>) {
  const { onSubmit = () => {}, isFilterKeyword, initialMaxView } = innerProps;

  return (
    <>
      <FilteringForm
        isFilterKeyword={isFilterKeyword}
        initialMaxView={initialMaxView}
        onSubmit={(v) => {
          onSubmit(v);
          context.closeModal(id);
        }}
      />
    </>
  );
}
