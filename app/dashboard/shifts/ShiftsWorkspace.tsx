"use client";

import { Alert, AlertDescription, AlertIcon, Heading, Stack } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import PermissionGate from "@/app/component/common/PermissionGate";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { normalizeRole } from "@/app/config/utils/roleAccess";
import stores from "@/app/store/stores";
import { policyReadContextKey } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import ShiftTemplatesPanel from "./ShiftTemplatesPanel";

export default observer(function ShiftsWorkspace() {
  const { auth, companyStore } = stores;
  const isCompanyAccount = ["admin", "hradmin", "hr", "departmenthead"].includes(normalizeRole(auth.role || auth.user?.role));
  const canView = isCompanyAccount && hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
  const canManage = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);
  const companyId = companyStore.getActiveCompanyId();
  return <PermissionGate allowed={canView} title="Shifts are not accessible" description="This account does not have permission to view workforce schedules." fallbackHref="/dashboard/profile">
    <Stack maxW="1500px" mx="auto" spacing={5}>
      <Heading as="h1" size="lg">Shifts</Heading>
      {companyId ? <ShiftTemplatesPanel key={`${policyReadContextKey(auth.user, auth.role)}:${companyId}`} companyId={companyId} canManage={canManage} /> : <Alert status="warning"><AlertIcon /><AlertDescription>A company account is required to view shifts.</AlertDescription></Alert>}
    </Stack>
  </PermissionGate>;
});
