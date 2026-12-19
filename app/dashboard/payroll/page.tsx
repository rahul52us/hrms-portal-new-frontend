"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import { Box, Stack, Tab, TabList, TabPanel, TabPanels, Tabs } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { FiCreditCard } from "react-icons/fi";
import SalaryComponentsWorkspace from "./SalaryComponentsWorkspace";
import PayrollSettingsPanel from "./PayrollSettingsPanel";
import SalaryStructuresWorkspace from "./SalaryStructuresWorkspace";
import EmployeeCompensationWorkspace from "./EmployeeCompensationWorkspace";
import PayrollRunsWorkspace from "./PayrollRunsWorkspace";
import StatutoryProfilesWorkspace from "./StatutoryProfilesWorkspace";
import EmployeeStatutoryWorkspace from "./EmployeeStatutoryWorkspace";
import StatutoryReportsWorkspace from "./StatutoryReportsWorkspace";
import PayrollReportsWorkspace from "./PayrollReportsWorkspace";
import PayrollOperationsWorkspace from "./PayrollOperationsWorkspace";

const PayrollPage = observer(() => {
  const { auth, companyStore } = stores;
  const t = useWorkspaceV2Tokens();
  const canViewPayroll = hasPermission(auth.user, PERMISSION_KEYS.VIEW_PAYROLL);
  const canManage = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_PAYROLL_CONFIGURATION);
  const canManageCompensation = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_EMPLOYEE_COMPENSATION);
  const canManageEmployeeStatutory = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_EMPLOYEE_STATUTORY);
  const canManageRuns = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_PAYROLL_RUNS);
  const canApproveRuns = hasPermission(auth.user, PERMISSION_KEYS.APPROVE_PAYROLL_RUNS);
  const canFinalizeRuns = hasPermission(auth.user, PERMISSION_KEYS.FINALIZE_PAYROLL_RUNS);
  const canReopenRuns = hasPermission(auth.user, PERMISSION_KEYS.REOPEN_PAYROLL_RUNS);

  useEffect(() => {
    companyStore.initializeCompanyContext();
  }, [companyStore]);

  const companyId = companyStore.getActiveCompanyId();
  const companies = companyStore.companies.data || [];
  const activeCompany =
    companies.find((company: any) => company._id === companyId) ||
    auth.user?.companyDetails ||
    null;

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
    <PermissionGate
      allowed={canViewPayroll}
      title="Payroll module is disabled"
      description="This account does not currently have payroll access."
      fallbackHref={String(auth.user?.role || "").toLowerCase() === "user" ? "/employee" : "/dashboard/hr"}
    >
      <Box w="full" minW={0}>
        <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
          <V2PageHeader
            icon={FiCreditCard}
            eyebrow="COMPENSATION & PAYROLL"
            titlePrefix="Payroll"
            titleHighlight="Workspace"
            subtitle={`Manage payroll runs, statutory compliance, salary components, and structures for ${activeCompany?.company_name || "your company"}.`}
          />
          <Tabs isLazy variant="unstyled" minW={0} maxW="100%">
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
              {canManageRuns ? <Tab {...tabStyle}>Payroll runs</Tab> : null}
              {canManageRuns ? <Tab {...tabStyle}>Statutory reports</Tab> : null}
              {canManageRuns ? <Tab {...tabStyle}>Reports</Tab> : null}
              {canManageRuns ? <Tab {...tabStyle}>Operations</Tab> : null}
              <Tab {...tabStyle}>Salary components</Tab>
              <Tab {...tabStyle}>Salary structures</Tab>
              {canManageCompensation ? <Tab {...tabStyle}>Employee compensation</Tab> : null}
              {canManageEmployeeStatutory ? <Tab {...tabStyle}>Employee statutory</Tab> : null}
              <Tab {...tabStyle}>Statutory profiles</Tab>
              <Tab {...tabStyle}>Settings</Tab>
            </TabList>
            <TabPanels mt={3} minW={0}>
              {canManageRuns ? <TabPanel p={0} minW={0}><PayrollRunsWorkspace companyId={companyId || ""} canManage={canManageRuns} canApprove={canApproveRuns} canFinalize={canFinalizeRuns} canReopen={canReopenRuns} currentUserId={String(auth.user?._id || "")} /></TabPanel> : null}
              {canManageRuns ? <TabPanel p={0} minW={0}><StatutoryReportsWorkspace companyId={companyId || ""} /></TabPanel> : null}
              {canManageRuns ? <TabPanel p={0} minW={0}><PayrollReportsWorkspace companyId={companyId || ""} /></TabPanel> : null}
              {canManageRuns ? <TabPanel p={0} minW={0}><PayrollOperationsWorkspace companyId={companyId || ""} /></TabPanel> : null}
              <TabPanel p={0} minW={0}><SalaryComponentsWorkspace companyId={companyId || ""} canManage={canManage} /></TabPanel>
              <TabPanel p={0} minW={0}><SalaryStructuresWorkspace companyId={companyId || ""} canManage={canManage} /></TabPanel>
              {canManageCompensation ? <TabPanel p={0} minW={0}><EmployeeCompensationWorkspace companyId={companyId || ""} canManage={canManageCompensation} /></TabPanel> : null}
              {canManageEmployeeStatutory ? <TabPanel p={0} minW={0}><EmployeeStatutoryWorkspace companyId={companyId || ""} canManage={canManageEmployeeStatutory} /></TabPanel> : null}
              <TabPanel p={0} minW={0}><StatutoryProfilesWorkspace companyId={companyId || ""} canManage={canManage} /></TabPanel>
              <TabPanel p={0} minW={0}><PayrollSettingsPanel companyId={companyId || ""} canManage={canManage} /></TabPanel>
            </TabPanels>
          </Tabs>
        </Stack>
      </Box>
    </PermissionGate>
  );
});

export default PayrollPage;
