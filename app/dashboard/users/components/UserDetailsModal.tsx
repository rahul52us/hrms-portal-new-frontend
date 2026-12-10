"use client";

import {
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  ModalBody,
  SimpleGrid,
  Spinner,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import stores from "@/app/store/stores";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import EmployeePolicyTab from "./EmployeePolicyTab";
import Link from "next/link";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const getUserStatusMeta = (user: any) => {
  if (user?.status === "INACTIVE" || user?.isEnabled === false || user?.is_enabled === false) {
    return { label: "Inactive", colorScheme: "red" };
  }

  if (user?.status === "ACTIVE") {
    return { label: "Active", colorScheme: "green" };
  }

  return { label: "Pending", colorScheme: "orange" };
};

const DetailCard = ({ label, value }: { label: string; value?: string | null }) => {
  const t = useWorkspaceV2Tokens();

  return (
    <Box
      p={3.5}
      borderRadius="14px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
    >
      <Text fontSize="10px" textTransform="uppercase" letterSpacing="0.08em" color={t.mutedColor} fontWeight="800" mb={1}>
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="700" color={t.headingColor} noOfLines={2}>
        {value || "--"}
      </Text>
    </Box>
  );
};

const getOfficeLocationDisplay = (user: any) =>
  user?.officeLocationName ||
  user?.officeLocation?.name ||
  [user?.city, user?.state].filter(Boolean).join(", ");

const formatHistoryDate = (value: unknown) => {
  if (!value) return "Present";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime())
    ? "--"
    : parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const UserDetailsModal = ({
  isOpen,
  onClose,
  user,
  formatRoleLabel,
  canEditReportingManager = false,
  onEditReportingManager,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  formatRoleLabel: (_role: string) => string;
  canEditReportingManager?: boolean;
  onEditReportingManager?: (_user: any) => void;
}) => {
  const { userStore } = stores;
  const t = useWorkspaceV2Tokens();
  const muted = t.mutedColor;
  const sectionBg = t.surfaceBg;
  const statusMeta = getUserStatusMeta(user);
  const isWorkforceEmployee = /^(user|manager|departmenthead|department head|department-head|l\d+[-\s]?manager)$/i.test(
    String(user?.role || "")
  );

  useEffect(() => {
    if (isOpen && user?._id) {
      userStore
        .fetchEmployeeAssignmentHistory(String(user._id))
        .catch(() => undefined);
      return;
    }

    userStore.clearEmployeeAssignmentHistory();
  }, [isOpen, user?._id, userStore]);

  return (
    <DashboardDrawer
      isOpen={isOpen}
      onClose={onClose}
      maxW={{ base: "100%", md: "760px", xl: "860px" }}
      titlePrefix={user?.name || "Employee details"}
      subtitle={user?.username || "No email available"}
      badgeContent={
        <HStack spacing={2} flexWrap="wrap">
          <Badge colorScheme="blue" borderRadius="full" px={3} py={1}>
            {formatRoleLabel(user?.role || "user")}
          </Badge>
          <Badge colorScheme={statusMeta.colorScheme} borderRadius="full" px={3} py={1}>
            {statusMeta.label}
          </Badge>
          <Badge
            colorScheme={user?.passwordStatus === "SET" ? "green" : "orange"}
            borderRadius="full"
            px={3}
            py={1}
          >
            {user?.passwordStatus === "SET" ? "Password" : "Setup Pending"}
          </Badge>
        </HStack>
      }
    >
      <Box pb={6}>
        {hasPermission(stores.auth.user, PERMISSION_KEYS.VIEW_ONBOARDING) && user?._id ? <Flex justify="end" mb={3}><Button as={Link} href={`/dashboard/onboarding?employeeId=${encodeURIComponent(String(user._id))}`} size="sm" variant="outline">Open onboarding</Button></Flex> : null}
        <Tabs variant="unstyled" isLazy>
          <Box
            bg={t.subtleSurfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="16px"
            p={1}
            mb={3.5}
          >
            <TabList display="flex" gap={1}>
              {[
                { key: "overview", desktop: "Overview", mobile: "Overview" },
                { key: "history", desktop: "Employment History", mobile: "History" },
                ...(isWorkforceEmployee ? [{ key: "policies", desktop: "Policy & Schedule", mobile: "Policies" }] : []),
              ].map((tabItem) => (
                <Tab
                  key={tabItem.key}
                  flex="1"
                  whiteSpace="nowrap"
                  borderRadius="xl"
                  py={2}
                  px={3}
                  fontSize={{ base: "xs", sm: "sm" }}
                  fontWeight="600"
                  color={t.mutedColor}
                  _selected={{
                    bg: t.pillBg,
                    color: t.pillColor,
                    fontWeight: "700",
                  }}
                >
                  <Text as="span" display={{ base: "none", md: "inline" }}>{tabItem.desktop}</Text>
                  <Text as="span" display={{ base: "inline", md: "none" }}>{tabItem.mobile}</Text>
                </Tab>
              ))}
            </TabList>
          </Box>
            <TabPanels>
              <TabPanel px={0} pt={0} pb={0}>
                <VStack align="stretch" spacing={3.5}>
            <Box bg={sectionBg}>
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
                <DetailCard label="Employee Number" value={user?.employeeNumber} />
                <DetailCard label="Employee Code" value={user?.code} />
                <DetailCard label="Mobile" value={user?.mobileNumber} />
                <DetailCard label="Designation" value={user?.designation} />
                <DetailCard label="Department" value={user?.department?.departmentName || (typeof user?.department === "string" ? user.department : "--")} />
                <DetailCard label="Team" value={user?.team?.name || (typeof user?.team === "string" ? user.team : "--")} />
                <DetailCard label="Office Location" value={getOfficeLocationDisplay(user)} />
                <DetailCard label="City" value={user?.city} />
                <DetailCard label="State" value={user?.state} />
                <DetailCard
                  label="Company"
                  value={user?.company?.name || user?.company?.company_name || "Unassigned"}
                />
                <DetailCard
                  label="Created By"
                  value={user?.createdBy?.name || user?.createdBy?.username || "System"}
                />
                <DetailCard
                  label="Joining Date"
                  value={user?.joiningDate ? String(user.joiningDate).slice(0, 10) : "--"}
                />
              </SimpleGrid>
            </Box>

            <Box borderWidth="1px" borderColor={t.borderColor} bg={t.surfaceBg} borderRadius="16px" p={4} boxShadow={t.cardShadow}>
              <Flex
                direction={{ base: "column", sm: "row" }}
                justify="space-between"
                align={{ base: "stretch", sm: "center" }}
                gap={3}
                mb={3}
              >
                <Text fontSize="sm" fontWeight="700">
                  Reporting Manager
                </Text>
                {canEditReportingManager && user ? (
                  <Button
                    size="sm"
                    colorScheme="blue"
                    variant="outline"
                    w={{ base: "full", sm: "auto" }}
                    flexShrink={0}
                    onClick={() => {
                      onClose();
                      onEditReportingManager?.(user);
                    }}
                  >
                    Edit Reporting Manager
                  </Button>
                ) : null}
              </Flex>
              <Divider mb={4} />
              {!user?.reportingManager ? (
                <Text color={muted}>No reporting manager assigned.</Text>
              ) : (
                <Flex justify="space-between" align={{ base: "start", md: "center" }} gap={3}>
                  <Box>
                    <Text fontWeight="600">
                      {user.reportingManager.name || user.reportingManager.username || "Manager"}
                    </Text>
                    <Text fontSize="sm" color={muted}>
                      {user.reportingManager.username || "--"}
                    </Text>
                  </Box>
                  <Badge colorScheme="green" borderRadius="full">Assigned</Badge>
                </Flex>
              )}
            </Box>
                </VStack>
              </TabPanel>
              <TabPanel px={0} pt={0} pb={0}>
                {userStore.assignmentHistoryLoading ? (
                  <Flex justify="center" py={10}>
                    <Spinner color="blue.500" />
                  </Flex>
                ) : userStore.assignmentHistoryError ? (
                  <Box
                    borderWidth="1px"
                    borderColor="red.200"
                    bg="red.50"
                    color="red.700"
                    borderRadius="16px"
                    p={4}
                  >
                    {userStore.assignmentHistoryError}
                  </Box>
                ) : userStore.assignmentHistory.length === 0 ? (
                  <Box
                    borderWidth="1px"
                    borderColor={t.borderColor}
                    bg={t.subtleSurfaceBg}
                    borderRadius="16px"
                    p={6}
                    textAlign="center"
                  >
                    <Text fontWeight="700" color={t.headingColor}>No employment history recorded.</Text>
                  </Box>
                ) : (
                  <VStack align="stretch" spacing={3}>
                    {userStore.assignmentHistory.map((assignment: any) => {
                      const changedBy =
                        assignment?.changedBy?.name ||
                        assignment?.changedBy?.username ||
                        "System";

                      return (
                        <Box
                          key={assignment._id}
                          borderWidth="1px"
                          borderColor={t.borderColor}
                          bg={t.surfaceBg}
                          borderRadius="16px"
                          p={4}
                          boxShadow={t.cardShadow}
                        >
                          <Flex
                            justify="space-between"
                            align={{ base: "start", md: "center" }}
                            direction={{ base: "column", md: "row" }}
                            gap={2}
                          >
                            <Box>
                              <HStack spacing={2} flexWrap="wrap">
                                <Text fontWeight="700">
                                  {assignment.departmentNameSnapshot ||
                                    "No department"}
                                </Text>
                                {assignment.teamNameSnapshot ? (
                                  <Badge colorScheme="purple">
                                    {assignment.teamNameSnapshot}
                                  </Badge>
                                ) : null}
                                {assignment.isCurrent ? (
                                  <Badge colorScheme="green">Current</Badge>
                                ) : null}
                              </HStack>
                              <Text color={muted} fontSize="sm" mt={1}>
                                {formatHistoryDate(assignment.effectiveFrom)} -{" "}
                                {formatHistoryDate(assignment.effectiveTo)}
                              </Text>
                            </Box>
                            <Badge colorScheme="blue">
                              {String(assignment.changeType || "assignment")
                                .replace(/_/g, " ")}
                            </Badge>
                          </Flex>

                          <SimpleGrid
                            columns={{ base: 1, md: 2 }}
                            spacing={2}
                            mt={4}
                          >
                            <Text fontSize="sm">
                              <strong>Designation:</strong>{" "}
                              {assignment.designationSnapshot || "--"}
                            </Text>
                            <Text fontSize="sm">
                              <strong>Office:</strong>{" "}
                              {assignment.officeLocationNameSnapshot || "--"}
                            </Text>
                            <Text fontSize="sm">
                              <strong>Manager:</strong>{" "}
                              {assignment.reportingManagerNameSnapshot || "--"}
                            </Text>
                            <Text fontSize="sm">
                              <strong>Changed by:</strong> {changedBy}
                            </Text>
                          </SimpleGrid>

                          {assignment.changeReason ? (
                            <Text mt={3} fontSize="sm" color={muted}>
                              {assignment.changeReason}
                            </Text>
                          ) : null}
                        </Box>
                      );
                    })}
                  </VStack>
                )}
              </TabPanel>
              {isWorkforceEmployee ? (
                <TabPanel px={0} pt={0} pb={0}>
                  <EmployeePolicyTab
                    employeeId={String(user?._id || "")}
                    assignmentHistory={userStore.assignmentHistory}
                  />
                </TabPanel>
              ) : null}
            </TabPanels>
          </Tabs>
      </Box>
    </DashboardDrawer>
  );
};

export default observer(UserDetailsModal);
