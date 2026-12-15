import { Button, Center, Divider, Stack } from "@mantine/core";
import { logoutUser } from "@/plugins/auth";
import SettingPreferences from "./SettingPreferences";

export default function SettingAccount() {
  return (
    <Stack my="md">
      <SettingPreferences />
      <Divider />
      <Center>
        <Button radius="xl" onClick={() => logoutUser()}>
          ログアウト
        </Button>
      </Center>
    </Stack>
  );
}
