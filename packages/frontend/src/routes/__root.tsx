import { ModalsProvider } from "@mantine/modals";
import { createRootRoute } from "@tanstack/react-router";

import Layout from "@/layouts";
import { modals } from "@/modals";
import Error from "@/pages/error";

// ダイアログでも useNavigate などのルーターのフックを使えるように、
// ModalsProvider は RouterProvider の内側（ルートルート）に置く
function Root() {
  return (
    <ModalsProvider modals={modals}>
      <Layout />
    </ModalsProvider>
  );
}

export const Route = createRootRoute({
  component: Root,
  notFoundComponent: Error,
});
