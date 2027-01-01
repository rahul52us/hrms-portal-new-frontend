"use client";

import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Skeleton,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FiRefreshCw, FiUserCheck } from "react-icons/fi";
import stores from "@/app/store/stores";
import PermissionGate from "@/app/component/common/PermissionGate";
import {
  V2PageHeader,
  useWorkspaceV2Tokens,
} from "@/app/component/common/WorkspaceV2Primitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { normalizeRole } from "@/app/config/utils/roleAccess";
import { onboardingGet } from "./onboardingApi";
import ChecklistTemplatesWorkspace from "./ChecklistTemplatesWorkspace";
import EmployeeOnboardingList from "./EmployeeOnboardingList";
import OnboardingAutomationPanel from "./OnboardingAutomationPanel";
import OnboardingDocumentSecurityPanel from "./OnboardingDocumentSecurityPanel";
import OnboardingPoliciesWorkspace from "./OnboardingPoliciesWorkspace";

export default observer(function OnboardingWorkspace() {
  const queryString = useSearchParams().toString();
  const user = stores.auth.user;
  const ready = stores.auth.sessionReady && Boolean(user);
  const role = normalizeRole(user?.role);
  const companyAccount = Boolean(user?.company) && role !== "superadmin";
  const showMyOnboarding = role !== "hradmin";
  const accountKey = `${user?._id || ""}:${user?.company?._id || user?.company || ""}`;
  const t = useWorkspaceV2Tokens();
  const isMobileApp = useIsHrAdminMobile();

  const [options, setOptions] = useState<{
    canView: boolean;
    canManage: boolean;
    canViewAssignedTasks: boolean;
    canViewTemplates: boolean;
    canManageAutomation: boolean;
    canManageDocumentSecurity: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState(0);
  const [initial, setInitial] = useState<{ employeeId?: string; instanceId?: string }>({});

  useEffect(() => {
    if (!ready || !companyAccount) return;
    const controller = new AbortController();
    setOptions(null);
    setError("");
    const params = new URLSearchParams(queryString);
    setInitial({
      employeeId: params.get("employeeId") || undefined,
      instanceId: params.get("instanceId") || undefined,
    });
    onboardingGet<{ data: NonNullable<typeof options> }>("/workspace", undefined, controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setOptions(data);
          const scopes = [
            ...(data.canView ? ["organization"] : []),
            ...(showMyOnboarding ? ["mine"] : []),
            ...(data.canViewAssignedTasks ? ["tasks"] : []),
            ...(data.canViewTemplates ? ["templates", "policies"] : []),
            ...(data.canManageAutomation ? ["automation"] : []),
            ...(data.canManageDocumentSecurity ? ["security"] : []),
          ];
          const requested = scopes.indexOf(params.get("tab") || "");
          setTab(requested >= 0 ? requested : 0);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(err?.response?.data || err, "Unable to load onboarding"));
        }
      });
    return () => controller.abort();
  }, [ready, companyAccount, accountKey, reload, queryString, showMyOnboarding]);

  if (!ready) {
    return (
      <Stack spacing={3} maxW="1520px" mx="auto">
        <Skeleton h="48px" borderRadius="16px" />
        <Skeleton h="72px" borderRadius="18px" />
        <Skeleton h="72px" borderRadius="18px" />
        <Skeleton h="72px" borderRadius="18px" />
      </Stack>
    );
  }

  const panels = [
    ...(options?.canView ? [{ name: "Employee onboarding", scope: "organization" }] : []),
    ...(showMyOnboarding ? [{ name: "My onboarding", scope: "mine" }] : []),
    ...(options?.canViewAssignedTasks ? [{ name: "My tasks", scope: "tasks" }] : []),
    ...(options?.canViewTemplates
      ? [
          { name: "Checklist templates", scope: "templates" },
          { name: "Policy library", scope: "policies" },
        ]
      : []),
    ...(options?.canManageAutomation ? [{ name: "Automation", scope: "automation" }] : []),
    ...(options?.canManageDocumentSecurity ? [{ name: "Document security", scope: "security" }] : []),
  ];

  return (
    <PermissionGate
      allowed={companyAccount}
      title="Company account required"
      description="Employee onboarding is managed inside a company."
    >
      <Box w="full" minW={0}>
        <Stack maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
          <V2PageHeader
            eyebrow="Employee Lifecycle"
            titlePrefix="Onboarding"
            titleHighlight="Workspace"
            subtitle="Manage new joiner checklists, assigned tasks, policies, automation, and upload security."
            icon={FiUserCheck}
            actions={
              <Button
                variant="outline"
                size="sm"
                h="36px"
                borderRadius="full"
                borderColor={t.borderColor}
                bg={t.surfaceBg}
                leftIcon={<FiRefreshCw />}
                onClick={() => setReload((n) => n + 1)}
                px={4}
                whiteSpace="nowrap"
                _hover={{ bg: t.hoverSurfaceBg }}
              >
                Reload
              </Button>
            }
          />

          {error && (
            <Alert status="error" borderRadius="16px" boxShadow={t.cardShadow}>
              <AlertIcon />
              {error}
              <Button ml="auto" size="sm" borderRadius="full" onClick={() => setReload((n) => n + 1)}>
                Retry
              </Button>
            </Alert>
          )}

          {!options ? (
            !error && (
              <Stack spacing={2.5}>
                <Skeleton h="44px" borderRadius="16px" />
                <Skeleton h="74px" borderRadius="18px" />
                <Skeleton h="74px" borderRadius="18px" />
                <Skeleton h="74px" borderRadius="18px" />
              </Stack>
            )
          ) : (
            <Tabs index={tab} onChange={setTab} isLazy variant="unstyled">
              <Box
                bg={isMobileApp ? "transparent" : t.surfaceBg}
                borderWidth={isMobileApp ? "0" : "1px"}
                borderColor={t.borderColor}
                borderRadius="16px"
                p={isMobileApp ? 0 : 1.5}
                mb={3}
                boxShadow={isMobileApp ? "none" : t.cardShadow}
                w={{ base: "full", xl: "fit-content" }}
                maxW="full"
                overflowX="auto"
                css={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}
              >
                <TabList display="flex" gap={1} w={isMobileApp ? "full" : "max-content"}>
                  {panels.map((item) => (
                    <Tab
                      key={item.scope}
                      whiteSpace="nowrap"
                      flexShrink={0}
                      borderRadius="xl"
                      px={{ base: 3, md: 4 }}
                      py={2}
                      fontSize={{ base: "xs", sm: "sm" }}
                      fontWeight="600"
                      color={t.mutedColor}
                      transition="all 0.2s ease"
                      _hover={{ bg: t.hoverSurfaceBg, color: t.headingColor }}
                      _selected={{
                        bg: t.pillBg,
                        color: t.pillColor,
                        fontWeight: "700",
                      }}
                    >
                      {item.name}
                    </Tab>
                  ))}
                </TabList>
              </Box>

              <TabPanels>
                {panels.map((item) => (
                  <TabPanel key={item.scope} px={0} pt={0} pb={0} cursor="default">
                    {item.scope === "templates" ? (
                      <ChecklistTemplatesWorkspace embedded />
                    ) : item.scope === "policies" ? (
                      <OnboardingPoliciesWorkspace key={accountKey} />
                    ) : item.scope === "automation" ? (
                      <OnboardingAutomationPanel key={accountKey} accountKey={accountKey} />
                    ) : item.scope === "security" ? (
                      <OnboardingDocumentSecurityPanel key={accountKey} accountKey={accountKey} />
                    ) : (
                      <EmployeeOnboardingList
                        key={`${accountKey}:${item.scope}`}
                        scope={item.scope}
                        canManage={options.canManage && item.scope === "organization"}
                        employeeId={item.scope === "organization" ? initial.employeeId : undefined}
                        initialInstanceId={initial.instanceId}
                      />
                    )}
                  </TabPanel>
                ))}
              </TabPanels>
            </Tabs>
          )}
        </Stack>
      </Box>
    </PermissionGate>
  );
});
