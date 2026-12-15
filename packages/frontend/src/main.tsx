import "@mantine/carousel/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";
import "dayjs/locale/ja";

import { IsMobileProvider } from "@/contexts/isMobile";
import { RequestResetPasswordProvider } from "@/contexts/requestResetPassword";
import { MantineProvider } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import React from "react";
import ReactDOM from "react-dom/client";

import { router } from "./router";

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <MantineProvider
      theme={{
        fontFamily:
          "Hiragino Kaku Gothic ProN, BIZ UDPGothic, Roboto, HelveticaNeue, Arial, sans-serif",
      }}
    >
      <QueryClientProvider client={queryClient}>
        <IsMobileProvider>
          <RequestResetPasswordProvider>
            <DatesProvider settings={{ locale: "ja", firstDayOfWeek: 0 }}>
              <Notifications position="top-right" />
              <RouterProvider router={router} />
            </DatesProvider>
          </RequestResetPasswordProvider>
        </IsMobileProvider>
      </QueryClientProvider>
    </MantineProvider>
  </React.StrictMode>,
);
