import { Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import FilteringForm from "@/features/filtering/components/FilteringForm";
import { useIsMobile } from "@/contexts/isMobile";

interface FilteringModalProps {
  onSubmit: (
    wids?: string | string[],
    keyword?: string,
    keywordOption?: number,
    categories?: number | number[],
    tags?: string | string[],
    tagMatchAll?: boolean,
    maxView?: number,
  ) => void;
  isFilterKeyword?: boolean;
  /** FilteringForm の問題数の初期値。 */
  initialMaxView?: number;
  initalState?: boolean;
  opened?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

export default function FilteringModal({
  opened: outerOpened,
  isFilterKeyword = false,
  initialMaxView,
  onSubmit = () => {},
  onClose,
}: FilteringModalProps) {
  const [opened, { close }] = useDisclosure();
  const isMobile = useIsMobile();

  const innerOpened = outerOpened || opened;
  const innerOnClose = onClose || close;

  return (
    <Modal
      opened={innerOpened}
      onClose={() => innerOnClose()}
      title="絞り込み"
      size="lg"
      fullScreen={isMobile}
      pos="absolute"
    >
      <FilteringForm
        // 初期値は作成時にだけ読まれるので、設定を読み終えて値が変わったら作り直す。
        key={initialMaxView}
        isFilterKeyword={isFilterKeyword}
        initialMaxView={initialMaxView}
        onSubmit={({
          wids,
          keyword,
          keywordOption,
          categories,
          tags,
          tagMatchAll,
          maxView,
        }) => {
          onSubmit(
            wids || undefined,
            keyword || undefined,
            keywordOption || undefined,
            categories || undefined,
            tags || undefined,
            tagMatchAll || undefined,
            maxView || undefined,
          );
        }}
      />
    </Modal>
  );
}
