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
          bg={t.surfaceBg}
          borderWidth="1px"
          borderColor={t.borderColor}
          borderRadius="16px"
          p={1.5}
          mb={3}
          boxShadow={t.cardShadow}
          w={{ base: "full", sm: "fit-content" }}
          maxW="full"
          overflowX="auto"
          css={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}
        >
          <TabList
            display={{ base: "grid", sm: "flex" }}
            gridTemplateColumns={{ base: "repeat(2, minmax(0, 1fr))" }}
            flexWrap="nowrap"
            gap={1}
          >
            {panels.map((panel) => (
              <Tab
                key={panel.key}
                flex={{ sm: "0 0 auto" }}
                minW={0}
                px={{ base: 3, md: 4 }}
                py={2}
                borderRadius="xl"
                fontSize={{ base: "xs", sm: "sm" }}
                fontWeight="600"
                color={t.mutedColor}
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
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
