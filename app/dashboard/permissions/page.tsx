"use client";

import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import PermissionGate from "@/app/component/common/PermissionGate";
import {
  PERMISSION_KEYS,
  hasPermission,
} from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  HStack,
  Icon,
  Input,
  Progress,
  SimpleGrid,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  Tabs,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  FiBarChart2,
  FiDatabase,
  FiGrid,
  FiShield,
  FiSearch,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import {
  V2PageHeader,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import MobilePermissionsScreen from "@/app/component/superadmin/mobile/MobilePermissionsScreen";
import { useIsNativeMobileApp } from "@/app/component/superadmin/mobile/useSuperadminMobile";

function buildPermissionDraft(
  catalog: any[],
  source: Record<string, boolean> = {}
) {
  return catalog.reduce<Record<string, boolean>>((acc, item) => {
    acc[item.key] = Boolean(source?.[item.key]);
    return acc;
  }, {});
}

const getCategoryStyle = (category: string) => {
  switch (category) {
    case "Navigation":
      return {
        Icon: FiGrid,
        gradient: "linear(to-r, teal.400, cyan.500)",
      };
    case "Users":
      return {
        Icon: FiUsers,
        gradient: "linear(to-r, purple.400, pink.500)",
      };
    case "Courses":
      return {
        Icon: FiBarChart2,
        gradient: "linear(to-r, blue.400, indigo.500)",
      };
    case "Batches":
      return {
        Icon: FiDatabase,
        gradient: "linear(to-r, pink.400, red.500)",
      };
    case "Permissions":
      return {
        Icon: FiShield,
        gradient: "linear(to-r, yellow.400, orange.500)",
      };
    default:
      return {
        Icon: FiGrid,
        gradient: "linear(to-r, teal.400, cyan.500)",
      };
  }
};

const PermissionsPage = observer(() => {
  const toast = useToast();
  const isMobileApp = useIsNativeMobileApp();
  const { auth, companyStore, userStore } = stores;

  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const isSuperadmin = role === "superadmin";
  const t = useSuperadminV2Tokens();
  const canManagePermissions =
    ["superadmin", "admin", "hradmin"].includes(role) &&
    hasPermission(auth.user, PERMISSION_KEYS.MANAGE_PERMISSIONS);
  const canEditRoleDefaults = canManagePermissions && ["superadmin", "admin"].includes(role);
  const companyId = companyStore.getActiveCompanyId();

  const [selectedRole, setSelectedRole] = useState("admin");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedAssignmentUserId, setSelectedAssignmentUserId] = useState("");
  const [assignmentRole, setAssignmentRole] = useState("");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [roleDraft, setRoleDraft] = useState<Record<string, boolean>>({});
  const [userDraft, setUserDraft] = useState<Record<string, boolean | undefined>>({});
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const markSavedNow = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setLastSavedAt(`${hh}:${mm}`);
  };

  const cardBgColor = useColorModeValue(isSuperadmin ? "#FFFFFF" : "white", isSuperadmin ? "#111827" : "#131A26");
  const softCardBg = useColorModeValue(isSuperadmin ? "#F8FAFC" : "gray.50", isSuperadmin ? "rgba(255,255,255,0.035)" : "whiteAlpha.50");
  const borderColor = useColorModeValue(isSuperadmin ? "#E2E8F0" : "gray.200", isSuperadmin ? "rgba(255,255,255,0.09)" : "whiteAlpha.150");
  const subtleBorderColor = useColorModeValue(isSuperadmin ? "#F1F5F9" : "gray.100", isSuperadmin ? "rgba(255,255,255,0.06)" : "whiteAlpha.100");

  const headerBgGradient = useColorModeValue(
    "linear(to-r, blue.50, purple.50)",
    "linear(to-r, gray.800, gray.700)"
  );
  const headerBorderColor = useColorModeValue("blue.100", "gray.700");

  const textColor = useColorModeValue("gray.900", "white");
  const textSecondaryColor = useColorModeValue("gray.600", "gray.300");
  const textMutedColor = useColorModeValue("gray.500", "gray.400");

  const tableHeaderBg = useColorModeValue(isSuperadmin ? "#F8FAFC" : "gray.50", isSuperadmin ? "#0D1320" : "#0E1522");
  const tableRowHoverBg = useColorModeValue(isSuperadmin ? "#F1F5F9" : "gray.50", isSuperadmin ? "rgba(255,255,255,0.05)" : "whiteAlpha.50");
  const categoryHeaderBg = useColorModeValue(isSuperadmin ? "#F8FAFC" : "gray.50", isSuperadmin ? "#0D1320" : "#0E1522");

  const infoBoxBgGradient = useColorModeValue(
    "linear(to-r, orange.50, yellow.50)",
    "linear(to-r, gray.800, gray.700)"
  );
  const infoBoxBorderColor = useColorModeValue("orange.200", "orange.700");
  const infoBoxTextColor = useColorModeValue("orange.800", "orange.200");

  const badgeBgColor = useColorModeValue("blue.100", "whiteAlpha.150");
  const badgeTextColor = useColorModeValue("blue.700", "blue.300");
  const userBadgeBgColor = useColorModeValue("orange.100", "orange.900");
  const userBadgeTextColor = useColorModeValue("orange.700", "orange.300");

  const selectBgColor = useColorModeValue("white", "gray.700");
  const selectBorderColor = useColorModeValue("gray.200", "gray.600");

  const dashedBorderColor = useColorModeValue("gray.200", "gray.700");
  const emptyStateBgColor = useColorModeValue("gray.50", "gray.800");
  const emptyStateTextColor = useColorModeValue("gray.400", "gray.500");

  const switchOffBg = useColorModeValue("gray.200", "gray.600");
  const switchKnobBg = useColorModeValue("white", "gray.50");

  useEffect(() => {
    if (!canManagePermissions) return;

    if (role === "superadmin") {
      companyStore.getManagedCompanies().catch(() => undefined);
      return;
    }

    companyStore.initializeCompanyContext();
  }, [canManagePermissions, companyStore, role]);

  useEffect(() => {
    if (!companyId || !canManagePermissions) return;

    userStore.fetchPermissionConfig(companyId).catch(() => undefined);
    userStore
      .fetchUsers({
        page: 1,
        limit: 100,
        companyId,
      })
      .catch(() => undefined);
  }, [canManagePermissions, companyId, userStore]);

  const config = userStore.permissionConfig;
  const catalog = config?.catalog || [];
  const permissionDependencies = config?.permissionDependencies || {};
  const roles = config?.roles || [];
  const assignmentRoles = config?.assignmentRoles || [];
  const individualOverridePermissionKeys = config?.individualOverridePermissionKeys || [];

  const roleLabels = useMemo(
    () =>
      new Map(
        [...roles, ...assignmentRoles].map((item: any) => [item.value, item.label])
      ),
    [assignmentRoles, roles]
  );

  const assignmentUsers = useMemo(
    () =>
      userStore.users.filter(
        (user: any) =>
          ["user", "hr", "departmenthead"].includes(
            String(user?.role || "").toLowerCase()
          )
      ),
    [userStore.users]
  );

  const selectedAssignmentUser = useMemo(
    () =>
      assignmentUsers.find((user: any) => user._id === selectedAssignmentUserId) ||
      null,
    [assignmentUsers, selectedAssignmentUserId]
  );

  const configurableUsers = useMemo(
    () =>
      userStore.users.filter((user: any) => {
        const targetRole = String(user?.role || "").toLowerCase();
        if (targetRole === "superadmin") return false;
        if (role === "hradmin" && targetRole === "admin") return false;
        return true;
      }),
    [role, userStore.users]
  );

  const selectedUser = useMemo(
    () =>
      configurableUsers.find((user: any) => user._id === selectedUserId) ||
      null,
    [configurableUsers, selectedUserId]
  );

  const groupedCatalog = useMemo(() => {
    return catalog.reduce((acc: Record<string, any[]>, item: any) => {
      const category = item.category || "Miscellaneous";
      if (!acc[category]) acc[category] = [];
      acc[category].push(item);
      return acc;
    }, {});
  }, [catalog]);

  const roleGroupedCatalog = useMemo(() => {
    const selectedRoleOption = roles.find((item: any) => item.value === selectedRole);
    const allowed = new Set(selectedRoleOption?.allowedPermissionKeys || []);
    return Object.entries(groupedCatalog).reduce<Record<string, any[]>>(
      (acc, [category, permissions]) => {
        const filtered = (permissions as any[]).filter((permission) =>
          allowed.has(permission.key)
        );
        if (filtered.length) acc[category] = filtered;
        return acc;
      },
      {}
    );
  }, [groupedCatalog, roles, selectedRole]);

  const userGroupedCatalog = useMemo(() => {
    const permissionRoles = [selectedUser?.role, selectedUser?.accessRole].filter(Boolean);
    const allowed = new Set(individualOverridePermissionKeys);
    permissionRoles.forEach((permissionRole) => {
      const roleOption = [...roles, ...assignmentRoles].find(
        (item: any) => item.value === permissionRole
      );
      (roleOption?.allowedPermissionKeys || []).forEach((key: string) => allowed.add(key));
    });
    return Object.entries(groupedCatalog).reduce<Record<string, any[]>>(
      (acc, [category, permissions]) => {
        const filtered = (permissions as any[]).filter((permission) =>
          allowed.has(permission.key)
        );
        if (filtered.length) acc[category] = filtered;
        return acc;
      },
      {}
    );
  }, [assignmentRoles, groupedCatalog, individualOverridePermissionKeys, roles, selectedUser]);

  const userEffectiveDraft = useMemo(() => {
    const next: Record<string, boolean> = {
      ...(selectedUser?.rolePermissionDefaults || {}),
    };
    Object.entries(userDraft).forEach(([key, value]) => {
      if (typeof value === "boolean") next[key] = value;
    });

    let changed = true;
    while (changed) {
      changed = false;
      Object.entries(permissionDependencies).forEach(([permissionKey, dependencies]) => {
        if (!next[permissionKey]) return;
        if ((dependencies as string[]).some((dependencyKey) => !next[dependencyKey])) {
          next[permissionKey] = false;
          changed = true;
        }
      });
    }
    return next;
  }, [permissionDependencies, selectedUser, userDraft]);

  useEffect(() => {
    if (!selectedRole && roles[0]?.value) {
      setSelectedRole(roles[0].value);
    }
  }, [roles, selectedRole]);

  useEffect(() => {
    setRoleDraft(
      buildPermissionDraft(catalog, config?.rolePermissions?.[selectedRole] || {})
    );
  }, [catalog, config?.rolePermissions, selectedRole]);

  useEffect(() => {
    const explicitOverrides = Object.entries(
      selectedUser?.permissionOverrides || {}
    ).reduce<Record<string, boolean>>((acc, [key, value]) => {
      if (typeof value === "boolean") acc[key] = value;
      return acc;
    }, {});
    setUserDraft(explicitOverrides);
  }, [selectedUser]);

  useEffect(() => {
    if (selectedUserId && !selectedUser) {
      setSelectedUserId("");
    }
  }, [selectedUser, selectedUserId]);

  useEffect(() => {
    setAssignmentRole(String(selectedAssignmentUser?.accessRole || ""));
  }, [selectedAssignmentUser]);

  useEffect(() => {
    if (selectedAssignmentUserId && !selectedAssignmentUser) {
      setSelectedAssignmentUserId("");
    }
  }, [selectedAssignmentUser, selectedAssignmentUserId]);

  const handleRoleToggle = (key: string, value: boolean) => {
    setRoleDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleUserOverride = (key: string, value: string) => {
    setUserDraft((prev) => {
      const next = { ...prev };
      if (value === "inherit") {
        delete next[key];
      } else {
        next[key] = value === "allow";
      }
      return next;
    });
  };

  const saveRolePermissions = async () => {
    try {
      await userStore.updateRolePermissions(selectedRole, roleDraft, companyId);
      await auth.fetchUser();
      markSavedNow();

      toast({
        title: "Role permissions updated",
        status: "success",
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: "Unable to update role permissions",
        description: error?.error || error?.message || "Please try again.",
        status: "error",
        duration: 4000,
      });
    }
  };

  const saveUserPermissions = async () => {
    if (!selectedUserId) return;

    try {
      const explicitOverrides = Object.entries(userDraft).reduce<Record<string, boolean>>(
        (acc, [key, value]) => {
          if (typeof value === "boolean") acc[key] = value;
          return acc;
        },
        {}
      );
      await userStore.updateUserPermissions(selectedUserId, explicitOverrides);

      if (selectedUserId === auth.user?._id) {
        await auth.fetchUser();
      }
      markSavedNow();

      toast({
        title: "User overrides updated",
        status: "success",
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: "Unable to update user overrides",
        description: error?.error || error?.message || "Please try again.",
        status: "error",
        duration: 4000,
      });
    }
  };

  const saveRoleAssignment = async () => {
    if (!selectedAssignmentUserId) return;

    try {
      await userStore.updateUserAccessRole(
        selectedAssignmentUserId,
        assignmentRole,
        companyId
      );
      setSelectedUserId("");
      markSavedNow();
      toast({
        title: assignmentRole ? "Access role assigned" : "Access role removed",
        description: "Individual permission overrides were reset for this employee.",
        status: "success",
        duration: 3500,
      });
    } catch (error: any) {
      toast({
        title: "Unable to update role assignment",
        description: error?.error || error?.message || "Please try again.",
        status: "error",
        duration: 4000,
      });
    }
  };

  const searchAssignmentUsers = async () => {
    if (!companyId) return;
    setSelectedAssignmentUserId("");
    await userStore.fetchUsers({
      page: 1,
      limit: 100,
      companyId,
      search: assignmentSearch.trim(),
    }).catch((error: any) => {
      toast({
        title: "Unable to search employees",
        description: error?.error || error?.message || "Please try again.",
        status: "error",
      });
    });
  };

  const CustomSwitch = ({
    checked,
    onChange,
    gradient,
    ariaLabel,
    compact = false,
  }: {
    checked: boolean;
    onChange: (value: boolean) => void;
    gradient: string;
    ariaLabel: string;
    compact?: boolean;
  }) => {
    const trackW = compact ? "42px" : "48px";
    const trackH = compact ? "24px" : "28px";
    const knobSize = compact ? "18px" : "20px";
    const knobTranslate = compact ? "18px" : "20px";

    return (
      <Box
        as="label"
        position="relative"
        display="inline-flex"
        alignItems="center"
        cursor="pointer"
        flexShrink={0}
        rounded="full"
        _focusWithin={{
          boxShadow: "0 0 0 3px rgba(20, 184, 166, 0.35)",
        }}
      >
        <Box
          as="input"
          type="checkbox"
          checked={checked}
          aria-label={ariaLabel}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            onChange(event.target.checked)
          }
          position="absolute"
          opacity={0}
          w="1px"
          h="1px"
        />

        <Box
          w={trackW}
          h={trackH}
          rounded="full"
          bg={checked ? undefined : switchOffBg}
          bgGradient={checked ? gradient : undefined}
          transition="all 0.2s ease"
          boxShadow={checked ? "inner" : "none"}
        />

        <Box
          position="absolute"
          left="3px"
          top="3px"
          w={knobSize}
          h={knobSize}
          rounded="full"
          bg={switchKnobBg}
          shadow="sm"
          transform={checked ? `translateX(${knobTranslate})` : "translateX(0)"}
          transition="all 0.2s ease"
        />
      </Box>
    );
  };

  const PermissionStatus = ({ checked }: { checked: boolean }) => (
    <Text
      minW="72px"
      fontSize="xs"
      fontWeight="700"
      textAlign="left"
      color={checked ? "green.500" : textMutedColor}
    >
      {checked ? "Allowed" : "Not allowed"}
    </Text>
  );

  const renderDesktopPermissionTable = (
    draft: Record<string, boolean>,
    onToggle: (key: string, value: boolean) => void,
    permissionGroups: Record<string, any[]> = groupedCatalog
  ) => (
    <Box display={{ base: "none", md: "block" }}>
      <TableContainer
        borderWidth="1px"
        borderColor={subtleBorderColor}
        rounded="2xl"
        overflowX="auto"
        sx={{
          "th, td": {
            whiteSpace: "normal",
            wordBreak: "break-word",
          },
        }}
      >
        <Table variant="simple" sx={{ tableLayout: "fixed", width: "100%" }}>
          <Thead>
            <Tr bg={tableHeaderBg}>
              <Th width="28%" color={textColor} borderColor={borderColor} py={3.5}>
                Permission
              </Th>
              <Th width="50%" color={textColor} borderColor={borderColor} py={3.5}>
                Description
              </Th>
              <Th
                width="22%"
                textAlign="center"
                color={textColor}
                borderColor={borderColor}
                py={3.5}
              >
                Status
              </Th>
            </Tr>
          </Thead>

          <Tbody>
            {Object.entries(permissionGroups).map(([category, permissions]) => {
              const { Icon: CategoryIcon, gradient } = getCategoryStyle(category);
              const permissionItems = permissions as any[];

              return (
                <Fragment key={category}>
                  <Tr bg={categoryHeaderBg}>
                    <Td colSpan={3} p={3} borderColor={borderColor}>
                      <HStack spacing={3}>
                        <Box
                          display="flex"
                          h="8"
                          w="8"
                          flexShrink={0}
                          alignItems="center"
                          justifyContent="center"
                          rounded="xl"
                          bgGradient={gradient}
                          color="white"
                        >
                          <Icon as={CategoryIcon} boxSize={4} />
                        </Box>

                        <Box>
                          <Text fontWeight="bold" fontSize="md" color={textColor}>
                            {category}
                          </Text>
                          <Text fontSize="xs" color={textMutedColor}>
                            {permissionItems.length} permission
                            {permissionItems.length !== 1 ? "s" : ""}
                          </Text>
                        </Box>
                      </HStack>
                    </Td>
                  </Tr>

                  {permissionItems.map((permission: any) => (
                    <Tr key={permission.key} _hover={{ bg: tableRowHoverBg }}>
                      <Td borderColor={borderColor}>
                        <Text fontWeight="semibold" color={textColor}>
                          {permission.label}
                        </Text>
                      </Td>

                      <Td borderColor={borderColor}>
                        <Text fontSize="sm" color={textSecondaryColor}>
                          {permission.description}
                        </Text>
                      </Td>

                      <Td textAlign="center" borderColor={borderColor}>
                        <HStack justify="center" spacing={3}>
                          <PermissionStatus
                            checked={Boolean(draft?.[permission.key])}
                          />
                          <CustomSwitch
                            checked={Boolean(draft?.[permission.key])}
                            onChange={(value) => onToggle(permission.key, value)}
                            gradient={gradient}
                            ariaLabel={`Toggle ${permission.label}`}
                          />
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Fragment>
              );
            })}
          </Tbody>
        </Table>
      </TableContainer>
    </Box>
  );

  const renderMobilePermissionCards = (
    draft: Record<string, boolean>,
    onToggle: (key: string, value: boolean) => void,
    permissionGroups: Record<string, any[]> = groupedCatalog
  ) => (
    <VStack display={{ base: "flex", md: "none" }} spacing={3} align="stretch">
      {Object.entries(permissionGroups).map(([category, permissions]) => {
        const { Icon: CategoryIcon, gradient } = getCategoryStyle(category);
        const permissionItems = permissions as any[];

        return (
          <Box
            key={category}
            bg={cardBgColor}
            borderWidth="1px"
            borderColor={borderColor}
            rounded="2xl"
            overflow="hidden"
          >
            <HStack
              spacing={3}
              px={3}
              py={3}
              bg={softCardBg}
              borderBottomWidth="1px"
              borderBottomColor={subtleBorderColor}
            >
              <Box
                display="flex"
                h="8"
                w="8"
                flexShrink={0}
                alignItems="center"
                justifyContent="center"
                rounded="xl"
                bgGradient={gradient}
                color="white"
              >
                <Icon as={CategoryIcon} boxSize={4} />
              </Box>

              <Box flex="1" minW={0}>
                <Text fontSize="sm" fontWeight="800" color={textColor} noOfLines={1}>
                  {category}
                </Text>
                <Text fontSize="xs" color={textMutedColor}>
                  {permissionItems.length} permission
                  {permissionItems.length !== 1 ? "s" : ""}
                </Text>
              </Box>
            </HStack>

            <VStack spacing={0} align="stretch">
              {permissionItems.map((permission: any, index: number) => (
                <Fragment key={permission.key}>
                  <HStack align="flex-start" spacing={3} px={3} py={3}>
                    <Box flex="1" minW={0}>
                      <Text
                        fontSize="sm"
                        fontWeight="700"
                        color={textColor}
                        lineHeight="1.25"
                      >
                        {permission.label}
                      </Text>

                      {permission.description ? (
                        <Text
                          mt={1}
                          fontSize="xs"
                          color={textSecondaryColor}
                          lineHeight="1.35"
                        >
                          {permission.description}
                        </Text>
                      ) : null}
                    </Box>

                    <VStack spacing={1} align="end" flexShrink={0}>
                      <PermissionStatus
                        checked={Boolean(draft?.[permission.key])}
                      />
                      <CustomSwitch
                        compact
                        checked={Boolean(draft?.[permission.key])}
                        onChange={(value) => onToggle(permission.key, value)}
                        gradient={gradient}
                        ariaLabel={`Toggle ${permission.label}`}
                      />
                    </VStack>
                  </HStack>

                  {index < permissionItems.length - 1 ? (
                    <Divider borderColor={subtleBorderColor} />
                  ) : null}
                </Fragment>
              ))}
            </VStack>
          </Box>
        );
      })}
    </VStack>
  );

  const renderSuperadminBentoPermissions = (
    draft: Record<string, boolean>,
    onToggle: (key: string, value: boolean) => void,
    permissionGroups: Record<string, any[]> = groupedCatalog
  ) => {
    const categories = Object.entries(permissionGroups);
    const needle = permissionSearch.trim().toLowerCase();
    const activeCat =
      selectedCategory !== "all" && permissionGroups[selectedCategory]
        ? selectedCategory
        : "all";

    const visibleCategories = categories
      .filter(([cat]) => activeCat === "all" || cat === activeCat)
      .map(([cat, perms]) => {
        const items = (perms as any[]).filter(
          (p) =>
            !needle ||
            String(p.label || "").toLowerCase().includes(needle) ||
            String(p.description || "").toLowerCase().includes(needle) ||
            cat.toLowerCase().includes(needle)
        );
        return [cat, items] as [string, any[]];
      })
      .filter(([, items]) => items.length > 0);

    const totalFilteredPerms = visibleCategories.reduce(
      (sum, [, items]) => sum + items.length,
      0
    );

    return (
      <Flex
        direction={{ base: "column", lg: "row" }}
        gap={5}
        align={{ base: "stretch", lg: "flex-start" }}
        w="full"
        minW={0}
      >
        {/* Left Sticky Category Navigator (Desktop) / Wrapped Pill Rail (Mobile & Tablet) */}
        <Box
          w={{ base: "full", lg: "250px" }}
          flexShrink={0}
          position={{ lg: "sticky" }}
          top={{ lg: "88px" }}
          bg={softCardBg}
          borderWidth="1px"
          borderColor={borderColor}
          borderRadius="18px"
          p={3}
        >
          <Text
            fontSize="10px"
            fontWeight="800"
            color={textMutedColor}
            textTransform="uppercase"
            letterSpacing="0.08em"
            px={2}
            mb={2}
          >
            Modules ({categories.length})
          </Text>

          <Flex
            direction={{ base: "row", lg: "column" }}
            flexWrap={{ base: "wrap", lg: "nowrap" }}
            gap={1.5}
            maxH={{ lg: "62vh" }}
            overflowY={{ lg: "auto" }}
            className="customScrollBar"
          >
            <Flex
              as="button"
              type="button"
              onClick={() => setSelectedCategory("all")}
              align="center"
              justify="space-between"
              gap={2}
              px={3}
              py={2}
              borderRadius="xl"
              fontSize="xs"
              fontWeight={activeCat === "all" ? "800" : "600"}
              bg={activeCat === "all" ? t.pillBg : "transparent"}
              color={activeCat === "all" ? t.pillColor : textSecondaryColor}
              _hover={{ bg: activeCat === "all" ? t.pillBg : tableRowHoverBg }}
              transition="all 0.15s ease"
              flex={{ base: "0 0 auto", lg: "none" }}
              w={{ lg: "full" }}
            >
              <Text noOfLines={1}>All Modules</Text>
              <Badge
                colorScheme={activeCat === "all" ? "blue" : "gray"}
                variant="subtle"
                borderRadius="full"
                fontSize="10px"
                px={2}
              >
                {categories.reduce((s, [, p]) => s + p.length, 0)}
              </Badge>
            </Flex>

            {categories.map(([cat, perms]) => {
              const items = perms as any[];
              const enabledInCat = items.filter((p) => Boolean(draft?.[p.key])).length;
              const isSel = activeCat === cat;
              return (
                <Flex
                  key={cat}
                  as="button"
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  align="center"
                  justify="space-between"
                  gap={2}
                  px={3}
                  py={2}
                  borderRadius="xl"
                  fontSize="xs"
                  fontWeight={isSel ? "800" : "600"}
                  bg={isSel ? t.pillBg : "transparent"}
                  color={isSel ? t.pillColor : textSecondaryColor}
                  _hover={{ bg: isSel ? t.pillBg : tableRowHoverBg }}
                  transition="all 0.15s ease"
                  flex={{ base: "0 0 auto", lg: "none" }}
                  w={{ lg: "full" }}
                >
                  <Text noOfLines={1} textAlign="left">
                    {cat}
                  </Text>
                  <Badge
                    colorScheme={enabledInCat === items.length ? "green" : enabledInCat > 0 ? "blue" : "gray"}
                    variant="subtle"
                    borderRadius="full"
                    fontSize="10px"
                    px={2}
                    flexShrink={0}
                  >
                    {enabledInCat}/{items.length}
                  </Badge>
                </Flex>
              );
            })}
          </Flex>
        </Box>

        {/* Right Full-Width Module Cards with Uniform 2-Column Inner Toggle Grid */}
        <VStack spacing={4} align="stretch" flex="1" minW={0}>
          <Flex
            gap={3}
            align={{ base: "stretch", sm: "center" }}
            justify="space-between"
            direction={{ base: "column", sm: "row" }}
          >
            <Box position="relative" flex="1" maxW={{ sm: "420px" }}>
              <Input
                value={permissionSearch}
                onChange={(e) => setPermissionSearch(e.target.value)}
                placeholder="Search permissions by name or description..."
                bg={selectBgColor}
                borderColor={selectBorderColor}
                borderRadius="full"
                h="40px"
                pl={10}
                fontSize="sm"
              />
              <Icon
                as={FiSearch}
                position="absolute"
                left={3.5}
                top="50%"
                transform="translateY(-50%)"
                color={textMutedColor}
                pointerEvents="none"
              />
            </Box>
            <Text fontSize="xs" fontWeight="700" color={textMutedColor}>
              Showing {totalFilteredPerms} permission{totalFilteredPerms === 1 ? "" : "s"} in {visibleCategories.length} module{visibleCategories.length === 1 ? "" : "s"}
            </Text>
          </Flex>

          {visibleCategories.length === 0 ? (
            <Box
              p={8}
              borderRadius="18px"
              borderWidth="1px"
              borderStyle="dashed"
              borderColor={borderColor}
              bg={softCardBg}
              textAlign="center"
            >
              <Text fontSize="sm" fontWeight="700" color={textSecondaryColor}>
                No permissions match &ldquo;{permissionSearch}&rdquo;
              </Text>
              <Button
                mt={3}
                size="xs"
                variant="outline"
                borderRadius="full"
                onClick={() => {
                  setPermissionSearch("");
                  setSelectedCategory("all");
                }}
              >
                Reset Filter
              </Button>
            </Box>
          ) : (
            visibleCategories.map(([category, permissionItems]) => {
              const { Icon: CategoryIcon, gradient } = getCategoryStyle(category);
              const enabledInCat = permissionItems.filter((p) => Boolean(draft?.[p.key])).length;

              return (
                <Box
                  key={category}
                  bg={cardBgColor}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="20px"
                  overflow="hidden"
                  boxShadow={t.cardShadow}
                  w="full"
                >
                  <Flex
                    px={{ base: 4, md: 5 }}
                    py={3.5}
                    bg={softCardBg}
                    borderBottomWidth="1px"
                    borderBottomColor={subtleBorderColor}
                    align="center"
                    justify="space-between"
                    gap={3}
                    flexWrap="wrap"
                  >
                    <HStack spacing={3} minW={0}>
                      <Flex
                        h="9"
                        w="9"
                        flexShrink={0}
                        alignItems="center"
                        justifyContent="center"
                        rounded="xl"
                        bgGradient={gradient}
                        color="white"
                        boxShadow="sm"
                      >
                        <Icon as={CategoryIcon} boxSize={4} />
                      </Flex>
                      <Box minW={0}>
                        <Text fontWeight="800" fontSize="sm" color={textColor} noOfLines={1}>
                          {category}
                        </Text>
                        <Text fontSize="11px" color={textMutedColor} fontWeight="600">
                          {enabledInCat} of {permissionItems.length} enabled
                        </Text>
                      </Box>
                    </HStack>

                    <Badge
                      colorScheme={enabledInCat === permissionItems.length ? "green" : enabledInCat > 0 ? "blue" : "gray"}
                      variant="subtle"
                      borderRadius="full"
                      px={3}
                      py={1}
                      fontSize="11px"
                      fontWeight="800"
                      flexShrink={0}
                    >
                      {enabledInCat} / {permissionItems.length} Enabled
                    </Badge>
                  </Flex>

                  <SimpleGrid
                    columns={{ base: 1, xl: 2 }}
                    spacing={3}
                    p={{ base: 4, md: 5 }}
                  >
                    {permissionItems.map((permission: any) => {
                      const isChecked = Boolean(draft?.[permission.key]);
                      return (
                        <Flex
                          key={permission.key}
                          px={4}
                          py={4}
                          minH="92px"
                          borderRadius="14px"
                          bg={softCardBg}
                          borderWidth="1px"
                          borderColor={isChecked ? subtleBorderColor : subtleBorderColor}
                          align="center"
                          justify="space-between"
                          gap={3.5}
                          _hover={{ bg: tableRowHoverBg, borderColor: borderColor }}
                          transition="all 0.15s ease"
                          h="full"
                        >
                          <Box flex="1" minW={0}>
                            <Text fontSize="sm" fontWeight="700" color={textColor} lineHeight="1.35">
                              {permission.label}
                            </Text>
                            {permission.description ? (
                              <Text mt={1.5} fontSize="xs" color={textSecondaryColor} lineHeight="1.5">
                                {permission.description}
                              </Text>
                            ) : null}
                          </Box>
                          <HStack spacing={2.5} flexShrink={0}>
                            <Badge
                              display={{ base: "none", sm: "inline-flex" }}
                              colorScheme={isChecked ? "green" : "gray"}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              py={0.5}
                              fontSize="10px"
                              fontWeight="700"
                            >
                              {isChecked ? "Allowed" : "Off"}
                            </Badge>
                            <CustomSwitch
                              compact
                              checked={isChecked}
                              onChange={(value) => onToggle(permission.key, value)}
                              gradient={gradient}
                              ariaLabel={`Toggle ${permission.label}`}
                            />
                          </HStack>
                        </Flex>
                      );
                    })}
                  </SimpleGrid>
                </Box>
              );
            })
          )}
        </VStack>
      </Flex>
    );
  };

  const renderPermissions = (
    draft: Record<string, boolean>,
    onToggle: (key: string, value: boolean) => void,
    permissionGroups: Record<string, any[]> = groupedCatalog
  ) =>
    isSuperadmin ? (
      renderSuperadminBentoPermissions(draft, onToggle, permissionGroups)
    ) : (
      <>
        {renderMobilePermissionCards(draft, onToggle, permissionGroups)}
        {renderDesktopPermissionTable(draft, onToggle, permissionGroups)}
      </>
    );

  const getUserOverrideState = (permissionKey: string) => {
    const explicitValue = userDraft[permissionKey];
    const inheritedValue = Boolean(
      selectedUser?.rolePermissionDefaults?.[permissionKey]
    );
    return {
      selection:
        typeof explicitValue === "boolean"
          ? explicitValue
            ? "allow"
            : "deny"
          : "inherit",
      inheritedValue,
      effectiveValue: Boolean(userEffectiveDraft[permissionKey]),
    };
  };

  const renderUserOverrideControl = (permission: any) => {
    const state = getUserOverrideState(permission.key);
    return (
      <VStack spacing={1} align={{ base: "stretch", md: "end" }} minW={{ md: "220px" }}>
        <AppSelect
          size="sm"
          value={state.selection}
          aria-label={`Override ${permission.label}`}
          bg={selectBgColor}
          borderColor={selectBorderColor}
          onChange={(event) =>
            handleUserOverride(permission.key, event.target.value)
          }
        >
          <option value="inherit">
            Inherit ({state.inheritedValue ? "Allowed" : "Not allowed"})
          </option>
          <option value="allow">Allow</option>
          <option value="deny">Deny</option>
        </AppSelect>
        <Text
          fontSize="xs"
          fontWeight="700"
          color={state.effectiveValue ? "green.500" : textMutedColor}
        >
          Effective: {state.effectiveValue ? "Allowed" : "Not allowed"}
        </Text>
      </VStack>
    );
  };

  const renderUserOverrides = () => (
    <VStack spacing={4} align="stretch">
      {Object.entries(userGroupedCatalog).map(([category, permissions]) => {
        const { Icon: CategoryIcon, gradient } = getCategoryStyle(category);
        const permissionItems = permissions as any[];
        return (
          <Box
            key={category}
            borderWidth="1px"
            borderColor={subtleBorderColor}
            rounded="xl"
            overflow="hidden"
          >
            <HStack spacing={3} px={4} py={3} bg={categoryHeaderBg}>
              <Box
                display="flex"
                h="8"
                w="8"
                alignItems="center"
                justifyContent="center"
                rounded="md"
                bgGradient={gradient}
                color="white"
              >
                <Icon as={CategoryIcon} boxSize={4} />
              </Box>
              <Text fontWeight="bold" color={textColor}>
                {category}
              </Text>
            </HStack>
            <VStack spacing={0} align="stretch">
              {permissionItems.map((permission: any, index: number) => (
                <Fragment key={permission.key}>
                  <Stack
                    direction={{ base: "column", md: "row" }}
                    align={{ base: "stretch", md: "center" }}
                    justify="space-between"
                    spacing={4}
                    px={4}
                    py={3}
                    _hover={{ bg: tableRowHoverBg }}
                  >
                    <Box flex="1" minW={0}>
                      <Text fontWeight="semibold" color={textColor}>
                        {permission.label}
                      </Text>
                      <Text mt={1} fontSize="sm" color={textSecondaryColor}>
                        {permission.description}
                      </Text>
                    </Box>
                    {renderUserOverrideControl(permission)}
                  </Stack>
                  {index < permissionItems.length - 1 ? (
                    <Divider borderColor={subtleBorderColor} />
                  ) : null}
                </Fragment>
              ))}
            </VStack>
          </Box>
        );
      })}
    </VStack>
  );

  if (isMobileApp) {
    return (
      <PermissionGate
        allowed={canManagePermissions}
        title="Permissions access is disabled"
        description="You do not have permission to manage access roles or user permission overrides."
        fallbackHref="/dashboard/profile"
      >
        <MobilePermissionsScreen
          canEditRoleDefaults={canEditRoleDefaults}
          loading={Boolean(userStore.permissionLoading)}
          saving={Boolean(userStore.permissionSaving)}
          roles={roles}
          assignmentRoles={assignmentRoles}
          roleLabels={roleLabels as Map<string, string>}
          selectedRole={selectedRole}
          setSelectedRole={setSelectedRole}
          roleDraft={roleDraft}
          onRoleToggle={handleRoleToggle}
          onSaveRole={saveRolePermissions}
          roleGroupedCatalog={roleGroupedCatalog}
          assignmentUsers={assignmentUsers}
          selectedAssignmentUserId={selectedAssignmentUserId}
          setSelectedAssignmentUserId={setSelectedAssignmentUserId}
          selectedAssignmentUser={selectedAssignmentUser}
          assignmentRole={assignmentRole}
          setAssignmentRole={setAssignmentRole}
          assignmentSearch={assignmentSearch}
          setAssignmentSearch={setAssignmentSearch}
          onSearchAssignmentUsers={() => void searchAssignmentUsers()}
          onSaveRoleAssignment={saveRoleAssignment}
          configurableUsers={configurableUsers}
          selectedUserId={selectedUserId}
          setSelectedUserId={setSelectedUserId}
          selectedUser={selectedUser}
          userGroupedCatalog={userGroupedCatalog}
          userDraft={userDraft}
          userEffectiveDraft={userEffectiveDraft}
          onUserOverride={handleUserOverride}
          onSaveUserOverrides={saveUserPermissions}
        />
      </PermissionGate>
    );
  }

  return (
    <PermissionGate
      allowed={canManagePermissions}
      title="Permissions access is disabled"
      description="You do not have permission to manage access roles or user permission overrides."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" maxW="1520px" mx="auto" minW={0} overflowX="hidden">
        <Box>
          <Stack spacing={{ base: 3, md: 3.5 }}>
            <V2PageHeader
              eyebrow="Access Control"
              titlePrefix="Permissions"
              titleHighlight="Matrix"
              subtitle="Manage company-wide role defaults, operational access roles, and user permission overrides."
              icon={FiShield}
              actions={
                <HStack
                  spacing={2}
                  rounded="full"
                  bg={softCardBg}
                  borderWidth="1px"
                  borderColor={borderColor}
                  px={3.5}
                  py={1.5}
                  fontSize="xs"
                  fontWeight="800"
                  color="teal.500"
                  whiteSpace="nowrap"
                  flexShrink={0}
                >
                  <Box h="2" w="2" rounded="full" bg={lastSavedAt ? "green.400" : "teal.400"} />
                  <Text color={lastSavedAt ? "green.600" : "teal.500"}>
                    {lastSavedAt ? `SAVED ${lastSavedAt}` : "LIVE SYNC"}
                  </Text>
                </HStack>
              }
            />

            <Tabs isLazy variant="unstyled" colorScheme="blue" minW={0} maxW="100%">
              <Box
                bg={cardBgColor}
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="2xl"
                p={1.5}
                boxShadow={t.cardShadow}
                w={{ base: "full", md: "fit-content" }}
                maxW="100%"
              >
                <TabList
                  display="flex"
                  w="full"
                  gap={1.5}
                  flexWrap={{ base: "wrap", sm: "nowrap" }}
                >
                  {canEditRoleDefaults ? (
                    <Tab
                      whiteSpace="nowrap"
                      flex={{ base: "1 1 auto", sm: "0 0 auto" }}
                      fontWeight="600"
                      fontSize={{ base: "xs", sm: "sm" }}
                      px={{ base: 3, sm: 4 }}
                      py={2}
                      borderRadius="xl"
                      color={textSecondaryColor}
                      transition="all 0.2s"
                      _selected={{
                        bg: t.pillBg,
                        color: t.pillColor,
                        fontWeight: "700",
                        boxShadow: "none",
                      }}
                    >
                      Role permissions
                    </Tab>
                  ) : null}
                  <Tab
                    whiteSpace="nowrap"
                    flex={{ base: "1 1 auto", sm: "0 0 auto" }}
                    fontWeight="600"
                    fontSize={{ base: "xs", sm: "sm" }}
                    px={{ base: 3, sm: 4 }}
                    py={2}
                    borderRadius="xl"
                    color={textSecondaryColor}
                    transition="all 0.2s"
                    _selected={{
                      bg: t.pillBg,
                      color: t.pillColor,
                      fontWeight: "700",
                      boxShadow: "none",
                    }}
                  >
                    Role assignment
                  </Tab>
                  <Tab
                    whiteSpace="nowrap"
                    flex={{ base: "1 1 auto", sm: "0 0 auto" }}
                    fontWeight="600"
                    fontSize={{ base: "xs", sm: "sm" }}
                    px={{ base: 3, sm: 4 }}
                    py={2}
                    borderRadius="xl"
                    color={textSecondaryColor}
                    transition="all 0.2s"
                    _selected={{
                      bg: t.pillBg,
                      color: t.pillColor,
                      fontWeight: "700",
                      boxShadow: "none",
                    }}
                  >
                    User overrides
                  </Tab>
                </TabList>
              </Box>
              <TabPanels mt={3}>
                {canEditRoleDefaults ? (
                  <TabPanel px={0} pt={0} pb={0}>
            <Box
              borderRadius="20px"
              bg={cardBgColor}
              borderWidth="1px"
              borderColor={borderColor}
              p={{ base: 4, md: 5 }}
              boxShadow={isSuperadmin ? t.cardShadow : "sm"}
            >
              <Stack spacing={{ base: 3.5, md: 4 }}>
                <HStack align="center" justify="space-between" spacing={3} flexWrap="wrap">
                  <HStack spacing={3}>
                    <Heading size={{ base: "sm", md: "md" }} color={textColor}>
                      Role Defaults
                    </Heading>
                    <Box
                      rounded="full"
                      bg={badgeBgColor}
                      px={3}
                      py={1}
                    >
                      <Text fontSize="xs" fontWeight="700" color={badgeTextColor}>
                        COMPANY-WIDE
                      </Text>
                    </Box>
                  </HStack>

                  <Text fontSize="xs" fontWeight="700" color={textMutedColor}>
                    {Object.values(roleDraft).filter(Boolean).length} enabled
                  </Text>
                </HStack>

                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={{ base: 3, md: 5 }} alignItems="end">
                  <FormControl>
                    <FormLabel
                      fontSize={{ base: "xs", md: "sm" }}
                      fontWeight="700"
                      color={textMutedColor}
                    >
                      Role
                    </FormLabel>

                    <AppSelect
                      value={selectedRole}
                      onChange={(event) => setSelectedRole(event.target.value)}
                      bg={selectBgColor}
                      borderColor={selectBorderColor}
                      color={textColor}
                      rounded="xl"
                      h={{ base: "40px", md: "44px" }}
                      fontSize={{ base: "sm", md: "md" }}
                      _hover={{ borderColor: "teal.300" }}
                      _focus={{ borderColor: "teal.300", boxShadow: "0 0 0 1px teal" }}
                    >
                      {roles.map((role: any) => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ))}
                    </AppSelect>
                  </FormControl>

                  {isSuperadmin ? (
                    <Box
                      p={3}
                      borderRadius="xl"
                      bg={softCardBg}
                      borderWidth="1px"
                      borderColor={subtleBorderColor}
                    >
                      <Flex justify="space-between" align="center" mb={1.5}>
                        <Text fontSize="xs" fontWeight="700" color={textSecondaryColor}>
                          Role Permission Coverage
                        </Text>
                        <Text fontSize="xs" fontWeight="800" color={textColor}>
                          {(() => {
                            const total = Object.values(roleGroupedCatalog).reduce((s, list) => s + list.length, 0);
                            const enabled = Object.values(roleDraft).filter(Boolean).length;
                            return total > 0 ? `${Math.round((enabled / total) * 100)}%` : "0%";
                          })()}
                        </Text>
                      </Flex>
                      <Progress
                        size="xs"
                        colorScheme="blue"
                        borderRadius="full"
                        value={(() => {
                          const total = Object.values(roleGroupedCatalog).reduce((s, list) => s + list.length, 0);
                          const enabled = Object.values(roleDraft).filter(Boolean).length;
                          return total > 0 ? Math.round((enabled / total) * 100) : 0;
                        })()}
                      />
                    </Box>
                  ) : null}
                </SimpleGrid>

                {userStore.permissionLoading ? (
                  <Box
                    display="flex"
                    minH={{ base: "140px", md: "256px" }}
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Spinner size={{ base: "md", md: "xl" }} color="teal.400" />
                  </Box>
                ) : (
                  renderPermissions(roleDraft, handleRoleToggle, roleGroupedCatalog)
                )}

                <Box
                  position="sticky"
                  bottom={3}
                  zIndex={10}
                  bg={isSuperadmin ? t.headerGlassBg : cardBgColor}
                  backdropFilter={isSuperadmin ? "blur(12px)" : undefined}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="16px"
                  px={4}
                  py={3}
                  boxShadow={isSuperadmin ? t.hoverShadow : "md"}
                >
                  <Flex justify="space-between" align="center" gap={3} flexWrap="wrap">
                    <Text fontSize="xs" color={textSecondaryColor} fontWeight="600">
                      Editing defaults for{" "}
                      <Text as="span" fontWeight="800" color={textColor}>
                        {roleLabels.get(selectedRole) || selectedRole}
                      </Text>
                    </Text>
                    <HStack spacing={3} w={{ base: "full", sm: "auto" }} justify={{ base: "space-between", sm: "flex-end" }}>
                      {lastSavedAt ? (
                        <Text fontSize="xs" color="green.500" fontWeight="700" whiteSpace="nowrap">
                          Saved at {lastSavedAt}
                        </Text>
                      ) : null}
                      <Button
                        colorScheme="blue"
                        size="md"
                        px={6}
                        fontSize="sm"
                        rounded="full"
                        onClick={saveRolePermissions}
                        isLoading={userStore.permissionSaving}
                        w={{ base: "full", sm: "auto" }}
                      >
                        Save Role Defaults
                      </Button>
                    </HStack>
                  </Flex>
                </Box>
              </Stack>
            </Box>
                  </TabPanel>
                ) : null}

                <TabPanel px={0} pt={0} pb={0}>
                  <Box
                    borderRadius={{ base: "2xl", md: "20px" }}
                    bg={cardBgColor}
                    borderWidth="1px"
                    borderColor={borderColor}
                    p={{ base: 4, md: 5 }}
                    boxShadow={isSuperadmin ? t.cardShadow : "sm"}
                  >
                    <Stack spacing={{ base: 3.5, md: 4 }}>
                      <HStack justify="space-between" align="start" spacing={3}>
                        <Box>
                          <HStack spacing={2}>
                            <Icon as={FiUserCheck} color="teal.500" />
                            <Heading size={{ base: "sm", md: "md" }} color={textColor}>
                              Role Assignment
                            </Heading>
                          </HStack>
                          <Text mt={1} fontSize="sm" color={textSecondaryColor}>
                            Grant operational access without changing the user&apos;s organizational role or reporting hierarchy.
                          </Text>
                        </Box>
                        <Box
                          display={{ base: "none", sm: "inline-flex" }}
                          rounded="full"
                          bg={badgeBgColor}
                          px={3}
                          py={1}
                        >
                          <Text fontSize="xs" fontWeight="700" color={badgeTextColor}>
                            ACCESS ROLE
                          </Text>
                        </Box>
                      </HStack>

                      <FormControl maxW="620px">
                        <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={textMutedColor}>
                          Find user
                        </FormLabel>
                        <Flex gap={2.5} direction={{ base: "column", sm: "row" }} align={{ base: "stretch", sm: "center" }}>
                          <Input
                            value={assignmentSearch}
                            placeholder="Search name, email, or code..."
                            bg={selectBgColor}
                            borderColor={selectBorderColor}
                            borderRadius="xl"
                            h="42px"
                            flex="1"
                            minW={0}
                            onChange={(event) => setAssignmentSearch(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") void searchAssignmentUsers();
                            }}
                          />
                          <Button
                            leftIcon={<FiSearch />}
                            variant="outline"
                            borderRadius="xl"
                            h="42px"
                            px={5}
                            flexShrink={0}
                            whiteSpace="nowrap"
                            isLoading={userStore.loading}
                            onClick={() => void searchAssignmentUsers()}
                          >
                            Search
                          </Button>
                        </Flex>
                      </FormControl>

                      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                        <FormControl>
                          <FormLabel fontSize="sm" fontWeight="700" color={textMutedColor}>
                            User
                          </FormLabel>
                          <AppSelect
                            placeholder="Select a user"
                            value={selectedAssignmentUserId}
                            onChange={(event) => setSelectedAssignmentUserId(event.target.value)}
                            bg={selectBgColor}
                            borderColor={selectBorderColor}
                          >
                            {assignmentUsers.map((user: any) => (
                              <option key={user._id} value={user._id}>
                                {user.name} ({user.username}){user.code ? ` - ${user.code}` : ""}
                              </option>
                            ))}
                          </AppSelect>
                        </FormControl>

                        <FormControl isDisabled={!selectedAssignmentUser}>
                          <FormLabel fontSize="sm" fontWeight="700" color={textMutedColor}>
                            Access role
                          </FormLabel>
                          <AppSelect
                            value={assignmentRole}
                            isDisabled={!selectedAssignmentUser}
                            onChange={(event) => setAssignmentRole(event.target.value)}
                            bg={selectBgColor}
                            borderColor={selectBorderColor}
                          >
                            <option value="">No additional access role</option>
                            {assignmentRoles.map((roleOption: any) => (
                              <option key={roleOption.value} value={roleOption.value}>
                                {roleOption.label}
                              </option>
                            ))}
                          </AppSelect>
                        </FormControl>
                      </SimpleGrid>

                      {selectedAssignmentUser ? (
                        <Box
                          borderWidth="1px"
                          borderColor={subtleBorderColor}
                          borderRadius="md"
                          bg={softCardBg}
                          p={4}
                        >
                          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                            <Box>
                              <Text fontSize="xs" color={textMutedColor}>ORGANIZATIONAL ROLE</Text>
                              <Text fontWeight="700">
                                {roleLabels.get(selectedAssignmentUser.role) || selectedAssignmentUser.role}
                              </Text>
                            </Box>
                            <Box>
                              <Text fontSize="xs" color={textMutedColor}>CURRENT ACCESS ROLE</Text>
                              <Text fontWeight="700">
                                {selectedAssignmentUser.accessRole
                                  ? roleLabels.get(selectedAssignmentUser.accessRole) || selectedAssignmentUser.accessRole
                                  : "None"}
                              </Text>
                            </Box>
                          </SimpleGrid>
                          <Text mt={3} fontSize="xs" color={textSecondaryColor}>
                            Changing or removing the access role resets this user&apos;s individual permission overrides so old grants cannot reactivate later.
                          </Text>
                        </Box>
                      ) : null}

                      <HStack spacing={3} align="center" flexWrap="wrap">
                        <Button
                          colorScheme="blue"
                          borderRadius="full"
                          px={6}
                          h="42px"
                          whiteSpace="nowrap"
                          isDisabled={
                            !selectedAssignmentUser ||
                            assignmentRole === String(selectedAssignmentUser?.accessRole || "")
                          }
                          isLoading={userStore.permissionSaving}
                          onClick={saveRoleAssignment}
                        >
                          Save Role Assignment
                        </Button>
                        {lastSavedAt ? (
                          <Text fontSize="xs" color="green.500" fontWeight="700" whiteSpace="nowrap">
                            Saved at {lastSavedAt}
                          </Text>
                        ) : null}
                      </HStack>
                    </Stack>
                  </Box>
                </TabPanel>

                <TabPanel px={0} pt={0} pb={0}>

            <Box
              borderRadius={{ base: "2xl", md: "20px" }}
              bg={cardBgColor}
              borderWidth="1px"
              borderColor={borderColor}
              p={{ base: 4, md: 5 }}
              boxShadow={isSuperadmin ? t.cardShadow : "sm"}
            >
              <Stack spacing={{ base: 3.5, md: 4 }}>
                <HStack align="center" justify="space-between" spacing={3}>
                  <HStack spacing={{ base: 2, md: 3 }}>
                    <Icon as={FiUsers} display={{ base: "none", md: "block" }} boxSize={6} color="teal.500" />

                    <Heading size={{ base: "sm", md: "lg" }} color={textColor}>
                      User Overrides
                    </Heading>
                  </HStack>

                  <Box
                    display={{ base: "none", sm: "inline-flex" }}
                    rounded="full"
                    bg={userBadgeBgColor}
                    px={3}
                    py={1}
                  >
                    <Text fontSize="xs" fontWeight="700" color={userBadgeTextColor}>
                      INDIVIDUAL
                    </Text>
                  </Box>
                </HStack>

                <FormControl maxW="520px" w="full">
                  <FormLabel
                    fontSize={{ base: "xs", md: "sm" }}
                    fontWeight="700"
                    color={textMutedColor}
                  >
                    User
                  </FormLabel>

                  <AppSelect
                    placeholder="Select a user to override"
                    value={selectedUserId}
                    onChange={(event) => setSelectedUserId(event.target.value)}
                    bg={selectBgColor}
                    borderColor={selectBorderColor}
                    color={textColor}
                    rounded="xl"
                    h={{ base: "40px", md: "44px" }}
                    fontSize={{ base: "sm", md: "md" }}
                    _hover={{ borderColor: "teal.300" }}
                    _focus={{ borderColor: "teal.300", boxShadow: "0 0 0 1px teal" }}
                  >
                    {configurableUsers.map((user: any) => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.username}) - {user.role}
                      </option>
                    ))}
                  </AppSelect>
                </FormControl>

                {selectedUser ? (
                  <>
                    <HStack
                      rounded="2xl"
                      bgGradient={infoBoxBgGradient}
                      p={{ base: 3, md: 4 }}
                      spacing={3}
                      borderWidth="1px"
                      borderColor={infoBoxBorderColor}
                      align="flex-start"
                    >
                      <Icon as={FiShield} boxSize={5} color="orange.500" flexShrink={0} />

                      <Text
                        fontSize={{ base: "xs", md: "sm" }}
                        color={infoBoxTextColor}
                        lineHeight="1.5"
                      >
                        Choose Inherit to follow the role or access-role default. Use Allow or Deny only when this user needs an exception.
                      </Text>
                    </HStack>

                    {renderUserOverrides()}

                    <HStack spacing={3} align="center" flexWrap="wrap" alignSelf={{ base: "stretch", md: "flex-start" }}>
                      <Button
                        colorScheme="blue"
                        size={{ base: "md", md: "lg" }}
                        h={{ base: 10, md: 12 }}
                        px={{ base: 5, md: 8 }}
                        fontSize={{ base: "sm", md: "md" }}
                        rounded="full"
                        onClick={saveUserPermissions}
                        isLoading={userStore.permissionSaving}
                      >
                        Save User Overrides
                      </Button>
                      {lastSavedAt ? (
                        <Text fontSize="xs" color="green.500" fontWeight="700" whiteSpace="nowrap">
                          Saved at {lastSavedAt}
                        </Text>
                      ) : null}
                    </HStack>
                  </>
                ) : (
                  <Box
                    display="flex"
                    minH={{ base: "120px", md: "224px" }}
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    rounded="2xl"
                    borderWidth="1px"
                    borderStyle="dashed"
                    borderColor={dashedBorderColor}
                    bg={emptyStateBgColor}
                    textAlign="center"
                    px={4}
                  >
                    <Text
                      color={emptyStateTextColor}
                      fontSize={{ base: "sm", md: "lg" }}
                      fontWeight="600"
                    >
                      Select a user above to edit overrides
                    </Text>
                  </Box>
                )}
              </Stack>
            </Box>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </Stack>
        </Box>
      </Box>
    </PermissionGate>
  );
});

export default PermissionsPage;
