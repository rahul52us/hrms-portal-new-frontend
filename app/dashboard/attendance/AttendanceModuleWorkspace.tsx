"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import HrScopeNotice from "@/app/component/common/HrScopeNotice";
import { hasMissingHrDepartmentScope } from "@/app/config/utils/roleAccess";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import { Box, Stack, Tab, TabList, TabPanel, TabPanels, Tabs } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { FiCheckSquare } from "react-icons/fi";
import AttendancePayrollPanel from "./AttendancePayrollPanel";
import AttendanceReportsPanel from "./AttendanceReportsPanel";
import AttendanceTrustedDevicesPanel from "./AttendanceTrustedDevicesPanel";
import AttendanceWorkspace from "./AttendanceWorkspace";

const AttendanceModuleWorkspace = observer(function AttendanceModuleWorkspace() {
  const t = useWorkspaceV2Tokens();
  const canView = hasPermission(stores.auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE);
  const canViewReports = hasPermission(stores.auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE_REPORTS);
  const canExportReports = hasPermission(stores.auth.user, PERMISSION_KEYS.EXPORT_ATTENDANCE_REPORTS);
  const canManagePayroll = hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_ATTENDANCE_PAYROLL);
  const canManageTrustedDevices = hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);
  const missingScope = hasMissingHrDepartmentScope(stores.auth.user, stores.auth.role);
  const tabs = [
    { key: "daily", label: "Daily register", content: missingScope ? <HrScopeNotice /> : <AttendanceWorkspace /> },
    ...(canViewReports ? [{ key: "reports", label: "Reports", content: missingScope ? <HrScopeNotice /> : <AttendanceReportsPanel canExport={canExportReports} /> }] : []),
    ...(canManagePayroll ? [{ key: "payroll", label: "Payroll", content: <AttendancePayrollPanel /> }] : []),
    ...(canManageTrustedDevices ? [{ key: "trusted-devices", label: "Trusted browsers", content: missingScope ? <HrScopeNotice /> : <AttendanceTrustedDevicesPanel /> }] : []),
  ];
  const [selectedTab, setSelectedTab] = useState("daily");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "payroll") setSelectedTab("payroll");
  }, []);

  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 3.5 },
    py: 2,
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    color: t.mutedColor,
    _selected: {
      bg: t.pillBg,
      color: t.pillColor,
      fontWeight: "700",
      boxShadow: "xs",
    },
  };

  return (
    <PermissionGate allowed={canView} title="Attendance access required" description="Your role does not have permission to view organization attendance.">
      <Box w="full" minW={0}>
        <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
          <V2PageHeader
            icon={FiCheckSquare}
            eyebrow="TIMEKEEPING & PAYROLL"
            titlePrefix="Attendance"
            titleHighlight="Operations"
            subtitle="Monitor daily registers, attendance exceptions, payroll cycles, reports, and trusted browsers."
          />
          <Tabs index={Math.max(0, tabs.findIndex((tab) => tab.key === selectedTab))} onChange={(index) => setSelectedTab(tabs[index]?.key || "daily")} variant="unstyled" isLazy minW={0} maxW="100%">
            <TabList
              bg={t.surfaceBg}
              p={1.5}
              borderRadius="16px"
              borderWidth="1px"
              borderColor={t.borderColor}
              boxShadow={t.cardShadow}
              flexWrap={{ base: "nowrap", md: "wrap" }}
              overflowX={{ base: "auto", md: "visible" }}
              gap={1}
              display="flex"
              w={{ base: "full", md: "fit-content" }}
              maxW="100%"
              sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
            >
              {tabs.map((item) => <Tab key={item.key} {...tabStyle}>{item.label}</Tab>)}
            </TabList>
            <TabPanels mt={3} minW={0}>
              {tabs.map((item) => <TabPanel key={item.key} p={0} minW={0}>{item.content}</TabPanel>)}
            </TabPanels>
          </Tabs>
        </Stack>
      </Box>
    </PermissionGate>
  );
});

export default AttendanceModuleWorkspace;
