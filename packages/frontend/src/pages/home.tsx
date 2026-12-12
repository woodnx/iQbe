import {
  useRequestResetPassword,
  useSetRequestResetPassword,
} from "@/contexts/requestResetPassword";
import ActivityStatus from "@/features/activity/components/ActivityStatus";
import ActivityUserRanking from "@/features/activity/components/ActivityUserRanking";
import QuizSearchInput from "@/features/quiz/components/QuizSearchInput";
import TodayReviewCard from "@/features/smartReview/components/TodayReviewCard";
import ResetPasswordModal from "@/features/user/components/ResetPasswordModal";
import { Card, Grid, Modal, Tabs } from "@mantine/core";

export default function Home() {
  const requesting = useRequestResetPassword();
  const setRequesting = useSetRequestResetPassword();

  return (
    <>
      <Modal opened={requesting} onClose={() => setRequesting(false)}>
        <ResetPasswordModal onSubmit={() => setRequesting(false)} />
      </Modal>
      <Grid align="stretch">
        <Grid.Col>
          <QuizSearchInput />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <TodayReviewCard />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Card radius="lg" p={0} h="100%">
            <Tabs defaultValue="status">
              <Tabs.List grow>
                <Tabs.Tab value="status">演習状況</Tabs.Tab>
                <Tabs.Tab value="ranking">ランキング</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="status">
                <ActivityStatus />
              </Tabs.Panel>
              <Tabs.Panel value="ranking">
                <ActivityUserRanking />
              </Tabs.Panel>
            </Tabs>
          </Card>
        </Grid.Col>
      </Grid>
    </>
  );
}
