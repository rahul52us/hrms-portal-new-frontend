"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import HrScopeNotice from "@/app/component/common/HrScopeNotice";
import { hasMissingHrDepartmentScope } from "@/app/config/utils/roleAccess";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import { Box, Tab, TabList, TabPanel, TabPanels, Tabs } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import AttendancePayrollPanel from "./AttendancePayrollPanel";
import AttendanceReportsPanel from "./AttendanceReportsPanel";
import AttendanceTrustedDevicesPanel from "./AttendanceTrustedDevicesPanel";
import AttendanceWorkspace from "./AttendanceWorkspace";

const AttendanceModuleWorkspace = observer(function AttendanceModuleWorkspace() {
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

  return (
    <PermissionGate allowed={canView} title="Attendance access required" description="Your role does not have permission to view organization attendance.">
      <Box maxW="1500px" mx="auto">
        <Tabs index={Math.max(0, tabs.findIndex((tab) => tab.key === selectedTab))} onChange={(index) => setSelectedTab(tabs[index]?.key || "daily")} variant="enclosed" colorScheme="blue" isLazy>
          <TabList overflowX="auto">{tabs.map((item) => <Tab key={item.key} whiteSpace="nowrap">{item.label}</Tab>)}</TabList>
          <TabPanels>{tabs.map((item) => <TabPanel key={item.key} px={{ base: 0, md: 1 }} pt={5}>{item.content}</TabPanel>)}</TabPanels>
        </Tabs>
      </Box>
    </PermissionGate>
  );
});

export default AttendanceModuleWorkspace;
