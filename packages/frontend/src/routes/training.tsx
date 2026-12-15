import { ContinueTrainingCard } from "@/features/training/components/ContinueTrainingCard";
import { readResponse, rpc } from "@/utils/client";
import { convertDates } from "@/utils/convertDates";
import {
  Button,
  Card,
  Flex,
  Grid,
  Group,
  Indicator,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { modals } from "@mantine/modals";
import { IconHistory, IconSettings } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useState } from "react";

export const Route = createFileRoute("/training")({
  component: RouteComponent,
});

function RouteComponent() {
  const { data: workbooks } = useQuery({
    queryKey: ["get", "/workbooks"],
    queryFn: ({ signal }) =>
      rpc.api.workbooks
        .$get({}, { init: { signal: signal } })
        .then(readResponse),
  });

  // const { data: histories } = $api.useQuery("get", "/histories/{since}/{until}");
  const histories =
    useQuery({
      queryKey: ["get", "/histories"],
      queryFn: ({ signal }) =>
        rpc.api.histories
          .$get({}, { init: { signal: signal } })
          .then(readResponse),
    }).data?.map((d) => dayjs(d).format("YYYY-MM-DD")) || [];

  const [dates, setDates] = useState<[string | null, string | null]>([
    null,
    null,
  ]);
  const navigate = useNavigate();
  const maxWorkbook = 5;
  const isWorkbooksExist = workbooks && workbooks.length > 0;

  return (
    <Grid>
      <Grid.Col span={12}>
        <Group justify="flex-end">
          <Button
            variant="light"
            color="gray"
            radius="md"
            leftSection={<IconSettings size={18} />}
            onClick={() =>
              modals.openContextModal({
                modal: "practiceSetting",
                title: "演習の設定",
                innerProps: {},
              })
            }
          >
            演習の設定
          </Button>
        </Group>
      </Grid.Col>

      <Grid.Col span={12}>
        <Stack>
          <ContinueTrainingCard />
        </Stack>
      </Grid.Col>

      <Grid.Col
        span={{ base: 12, md: 6 }}
        style={{ display: "flex", flexDirection: "column" }}
      >
        <Group align="end" mb="xs">
          <Title size="h3">問題集から演習</Title>
          <Text c="dimmed" size="sm">
            最近演習した順
          </Text>
        </Group>
        <Card
          radius="lg"
          style={{
            flex: 1,
            justifyContent: isWorkbooksExist ? "start" : "center",
          }}
        >
          {isWorkbooksExist ? (
            <Stack>
              {workbooks.slice(0, maxWorkbook).map((workbook) => (
                <Group
                  key={workbook.wid}
                  style={{
                    cursor: "pointer",
                  }}
                  component="a"
                  gap="xs"
                  wrap="nowrap"
                  onClick={() =>
                    modals.openContextModal({
                      modal: "practiceStart",
                      title: "演習を始める",
                      innerProps: {
                        onTrain: (judgements, maxView) => {
                          const seed = Math.floor(Math.random() * 100000);
                          navigate({
                            to: "/practice",
                            search: () => ({
                              page: 1,
                              seed,
                              maxView,
                              wids: workbook.wid,
                              judgements: judgements,
                              isTransfer: true,
                            }),
                            replace: true,
                          });
                        },
                      },
                    })
                  }
                >
                  <div
                    style={{
                      width: "4px",
                      backgroundColor: "#a5d8ff",
                      alignSelf: "stretch",
                      borderRadius: "12px",
                      flexShrink: 0,
                    }}
                  ></div>
                  <div>
                    <Text fw={700} size="lg" lineClamp={1}>
                      {workbook.name}
                    </Text>
                    <Text c="dimmed" size="sm">
                      {dayjs(workbook.date).format("YYYY/MM/DD")}
                    </Text>
                  </div>
                </Group>
              ))}

              {workbooks.length > maxWorkbook && (
                <Button
                  justify="end"
                  size="sm"
                  variant="transparent"
                  onClick={() =>
                    navigate({
                      to: "/library",
                    })
                  }
                >
                  → ほかの問題集も見る
                </Button>
              )}
            </Stack>
          ) : (
            <Stack justify="center">
              <Text ta="center">演習した問題集がありません...</Text>
              <Button onClick={() => navigate({ to: "/library" })}>
                問題集から演習する
              </Button>
            </Stack>
          )}
        </Card>
      </Grid.Col>

      <Grid.Col
        span={{ base: 12, md: 6 }}
        style={{ display: "flex", flexDirection: "column" }}
      >
        <Group mb="xs">
          <IconHistory />
          <Title size="h3">演習履歴</Title>
        </Group>
        <Card radius="lg" style={{ flex: 1 }}>
          <Flex justify="center">
            <DatePicker
              type="range"
              allowSingleDateInRange
              monthLabelFormat="YYYY年 M月"
              renderDay={(d) => {
                const date = dayjs(d);
                const disabled = histories.some(
                  (h) => h == date.format("YYYY-MM-DD"),
                );
                return (
                  <Indicator
                    size={6}
                    color="red"
                    offset={-2}
                    zIndex={1}
                    disabled={!disabled}
                  >
                    <div>{date.date()}</div>
                  </Indicator>
                );
              }}
              value={dates}
              onChange={setDates}
            />
          </Flex>

          <Group grow mt="lg">
            <Button
              disabled={!dates[0]}
              color="blue"
              mt="sm"
              radius="md"
              variant="outline"
              onClick={() => {
                const d = convertDates(dates);

                navigate({
                  to: "/history",
                  search: () => ({
                    since: d[0],
                    until: d[1],
                  }),
                });
              }}
            >
              履歴を見る
            </Button>
            <Button
              disabled={!dates[0]}
              color="green"
              mt="sm"
              radius="md"
              variant="filled"
              onClick={() => {
                const d = convertDates(dates);
                modals.openContextModal({
                  modal: "practiceStart",
                  title: "演習を始める",
                  innerProps: {
                    isContainNA: false,
                    onTrain: (judgements, maxView) => {
                      const seed = Math.floor(Math.random() * 100000);
                      navigate({
                        to: "/practice",
                        search: () => ({
                          page: 1,
                          seed,
                          maxView,
                          since: d[0],
                          until: d[1],
                          judgements: judgements,
                          isTransfer: true,
                        }),
                      });
                    },
                  },
                });
              }}
            >
              演習を開始
            </Button>
          </Group>
        </Card>
      </Grid.Col>
    </Grid>
  );
}
