"use client";
import {
  Box,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  useColorModeValue,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import stores from "@/app/store/stores";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import TimesheetOperationsWorkspace from "./TimesheetOperationsWorkspace";
import {
  TimesheetAutomationPanel,
  TimesheetCorrectionsPanel,
  TimesheetPayrollPanel,
} from "./TimesheetManagementPanels";

function Workspace() {
  const user = stores.auth.user,
    payroll = hasPermission(user, PERMISSION_KEYS.MANAGE_PAYROLL_RUNS),
    automation = ["admin", "hradmin"].includes(String(user?.role));
  const reports = Boolean(user?.timesheetAccess?.scopes?.length);
  const tabBg = useColorModeValue("white", "gray.800");
  const tabBorder = useColorModeValue("gray.200", "gray.700");
  const tabMuted = useColorModeValue("gray.600", "gray.300");
  const tabHoverBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const activeTabBg = useColorModeValue("blue.500", "blue.500");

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
    <Box maxW="1600px" mx="auto" w="full" minW={0} overflowX="hidden">
      <Tabs isLazy variant="unstyled">
        <Box
          bg={tabBg}
          borderWidth="1px"
          borderColor={tabBorder}
          borderRadius="2xl"
          p={1.5}
          mb={4}
          boxShadow="xs"
          overflow="hidden"
        >
          <TabList
            display={{ base: "grid", sm: "flex" }}
            gridTemplateColumns={{ base: "repeat(2, minmax(0, 1fr))" }}
            flexWrap="wrap"
            gap={1.5}
          >
            {panels.map((panel) => (
              <Tab
                key={panel.key}
                flex={{ sm: "0 0 auto" }}
                minW={0}
                px={{ base: 2.5, md: 4 }}
                py={2}
                borderRadius="xl"
                fontSize={{ base: "xs", sm: "sm" }}
                fontWeight="600"
                color={tabMuted}
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
                transition="all 0.2s ease"
                _hover={{ bg: tabHoverBg }}
                _selected={{
                  bg: activeTabBg,
                  color: "white",
                  boxShadow: "sm",
                }}
              >
                {panel.title}
              </Tab>
            ))}
          </TabList>
        </Box>
        <TabPanels>
          {panels.map((panel) => (
            <TabPanel key={panel.key} p={0}>
              {panel.content}
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </Box>
  );
}

export default observer(Workspace);
