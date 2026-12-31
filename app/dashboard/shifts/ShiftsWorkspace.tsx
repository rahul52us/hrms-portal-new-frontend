"use client";

import { Alert, AlertDescription, AlertIcon, Box, Stack, Tab, TabList, TabPanel, TabPanels, Tabs } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FiClock } from "react-icons/fi";
import PermissionGate from "@/app/component/common/PermissionGate";
import { V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { normalizeRole } from "@/app/config/utils/roleAccess";
import stores from "@/app/store/stores";
import { policyReadContextKey } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import ShiftTemplatesPanel from "./ShiftTemplatesPanel";
import RosterPlanner from "./RosterPlanner";
import RosterReport from "./RosterReport";

export default observer(function ShiftsWorkspace() {
  const { auth, companyStore } = stores;
  const isCompanyAccount = ["admin", "hradmin", "hr", "departmenthead"].includes(normalizeRole(auth.role || auth.user?.role));
  const canView = isCompanyAccount && hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
  const canManage = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);
  const companyId = companyStore.getActiveCompanyId();
  return <PermissionGate allowed={canView} title="Shifts are not accessible" description="This account does not have permission to view workforce schedules." fallbackHref="/dashboard/profile">
    <Box w="full" minW={0}>
      <Stack maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
        <V2PageHeader
          icon={FiClock}
          eyebrow="WORKFORCE SCHEDULING"
          titlePrefix="Shifts &"
          titleHighlight="Roster"
          subtitle="Manage shift templates and plan employee schedules."
        />
        {companyId ? (
          <Tabs isLazy key={`${policyReadContextKey(auth.user, auth.role)}:${companyId}:${canManage}`} minW={0}>
            <TabList overflowX="auto" whiteSpace="nowrap">
              <Tab fontSize="sm">Shift templates</Tab>
              <Tab fontSize="sm">Roster planner</Tab>
              <Tab fontSize="sm">Roster report</Tab>
            </TabList>
            <TabPanels>
              <TabPanel px={0}>
                <ShiftTemplatesPanel companyId={companyId} canManage={canManage} />
              </TabPanel>
              <TabPanel px={0}>
                <RosterPlanner companyId={companyId} />
              </TabPanel>
              <TabPanel px={0}>
                <RosterReport companyId={companyId} />
              </TabPanel>
            </TabPanels>
          </Tabs>
        ) : (
          <Alert status="warning" borderRadius="14px">
            <AlertIcon />
            <AlertDescription>A company account is required to view shifts.</AlertDescription>
          </Alert>
        )}
      </Stack>
    </Box>
  </PermissionGate>;
});
