"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import stores from "@/app/store/stores";
import { Box } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import NotificationWorkspace from "./NotificationWorkspace";

const NotificationsPage = observer(() => {
  const { auth } = stores;
  const role = String(auth.role || auth.user?.role || "").toLowerCase();

  return (
    <PermissionGate
      allowed={role === "superadmin"}
      title="Notifications access is disabled"
      description="Only Super Admins can send company email notifications."
      fallbackHref="/dashboard"
    >
      <Box w="full" maxW="1500px" mx="auto" minW={0}>
        <NotificationWorkspace currentUser={auth.user} />
      </Box>
    </PermissionGate>
  );
});

export default NotificationsPage;
