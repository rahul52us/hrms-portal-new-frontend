"use client";

import {
  Box,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import stores from "@/app/store/stores";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import TimesheetOperationsWorkspace from "./TimesheetOperationsWorkspace";
import {
  TimesheetAutomationPanel,
  TimesheetCorrectionsPanel,
  TimesheetPayrollPanel,
} from "./TimesheetManagementPanels";

function Workspace() {
  const user = stores.auth.user;
  const payroll = hasPermission(user, PERMISSION_KEYS.MANAGE_PAYROLL_RUNS);
  const automation = ["admin", "hradmin"].includes(String(user?.role));
  const reports = Boolean(user?.timesheetAccess?.scopes?.length);
  const t = useWorkspaceV2Tokens();
  const isMobileApp = useIsHrAdminMobile();

  if (!payroll && !automation) return <TimesheetOperationsWorkspace />;

  const panels = [
    ...(reports ? [{ key: "reports", title: "Reports", content: <TimesheetOperationsWorkspace /> }] : []),
    ...(payroll
      ? [
          { key: "payroll", title: "Payroll cycles", content: <TimesheetPayrollPanel /> },
          { key: "corrections", title: "Corrections", content: <TimesheetCorrectionsPanel /> },
        ]
      : []),
    ...(automation ? [{ key: "automation", title: "Automation", content: <TimesheetAutomationPanel /> }] : []),
  ];

  return (
    <Box maxW="1520px" mx="auto" w="full" minW={0} overflowX="hidden">
      <Tabs isLazy variant="unstyled">
        <Box
          bg={isMobileApp ? "transparent" : t.surfaceBg}
          borderWidth={isMobileApp ? "0" : "1px"}
          borderColor={t.borderColor}
          borderRadius="16px"
          p={isMobileApp ? 0 : 1.5}
          mb={3}
          boxShadow={isMobileApp ? "none" : t.cardShadow}
          w={{ base: "full", sm: "fit-content" }}
          maxW="full"
          overflowX="auto"
          css={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}
        >
          <TabList
            display="flex"
            flexWrap="nowrap"
            gap={1}
          >
            {panels.map((panel) => (
              <Tab
                key={panel.key}
                flex="0 0 auto"
                flexShrink={0}
                px={{ base: 3.5, md: 4 }}
                py={2}
                borderRadius="xl"
                fontSize={{ base: "xs", sm: "sm" }}
                fontWeight="600"
                color={t.mutedColor}
                whiteSpace="nowrap"
                transition="all 0.2s ease"
                _hover={{ bg: t.hoverSurfaceBg, color: t.headingColor }}
                _selected={{
                  bg: t.pillBg,
                  color: t.pillColor,
                  fontWeight: "700",
                }}
              >
                {panel.title}
              </Tab>
            ))}
          </TabList>
        </Box>
        <TabPanels>
          {panels.map((panel) => (
            <TabPanel key={panel.key} p={0} cursor="default">
              {panel.content}
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </Box>
  );
}

export default observer(Workspace);
