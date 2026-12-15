import CategoryCreateModal from "@/features/category/components/CategoryCreateModal";
import CategoryDeleteModal from "@/features/category/components/CategoryDeleteModal";
import CategoryEditModal from "@/features/category/components/CategoryEditModal";
import FilteringContextModal from "@/features/filtering/components/FilteringContextModal";
import MylistCreateModal from "@/features/mylist/components/MylistCreateModal";
import MylistEditModal from "@/features/mylist/components/MylistEditModal";
import { PracticeSettingModal } from "@/features/practice/components/PracticeSettingModal";
import { PracticeStartModal } from "@/features/practice/components/PracticeStartModal";
import QuizDeleteModal from "@/features/quiz/components/QuizDeleteModal";
import QuizDetailesModal from "@/features/quiz/components/QuizDetailesModal";
import QuizEditModal from "@/features/quiz/components/QuizEditModal";
import WorkbookDeleteModal from "@/features/workbook/components/WorkbookDeleteModal";
import WorkbookEditModal from "@/features/workbook/components/WorkbookEditModal";

// modals.openContextModal({ modal: "..." }) で開けるダイアログの一覧
export const modals = {
  quizFiltering: FilteringContextModal,
  quizDetailes: QuizDetailesModal,
  quizEdit: QuizEditModal,
  quizDelete: QuizDeleteModal,
  categoryEdit: CategoryEditModal,
  categoryCreate: CategoryCreateModal,
  categoryDelete: CategoryDeleteModal,
  mylistCreate: MylistCreateModal,
  mylistEdit: MylistEditModal,
  workbookEdit: WorkbookEditModal,
  workbookDelete: WorkbookDeleteModal,
  practiceStart: PracticeStartModal,
  practiceSetting: PracticeSettingModal,
};

declare module "@mantine/modals" {
  export interface MantineModalsOverride {
    modals: typeof modals;
  }
}
