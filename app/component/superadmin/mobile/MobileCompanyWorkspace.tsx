"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { observer } from "mobx-react-lite";
import {
  FiArrowLeft,
  FiBriefcase,
  FiCopy,
  FiEdit2,
  FiGlobe,
  FiLock,
  FiMail,
  FiMoreVertical,
  FiPhone,
  FiPlus,
  FiShield,
  FiTrash2,
  FiUnlock,
  FiUsers,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { formatDate } from "@/app/component/config/utils/dateUtils";
import { hexToRgba } from "@/app/theme/theme";
import UsersView from "@/app/dashboard/users/UsersView";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileEmptyState,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSearchBar,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";

interface MobileCompanyWorkspaceProps {
  company: any;
  loading: boolean;
  adminRefreshKey: number;
  setupNotice: any;
  onDismissSetupNotice: () => void;
  onCopySetupLink: (url: string) => void;
  onBack: () => void;
  onEditCompany: () => void;
  onToggleStatus: () => void;
  onDeleteCompany: () => void;
  onAddAdmin: () => void;
  onEditAdmin: (admin: any) => void;
  onDeleteAdmin: (admin: any) => void;
  onOpenFullEmployees: () => void;
  extraModals?: React.ReactNode;
}

const getStatusBadge = (user: any) => {
  if (user?.status === "INACTIVE" || user?.is_enabled === false || user?.isEnabled === false) {
    return { label: "Inactive", colorScheme: "red" };
  }
  if (user?.status === "ACTIVE") {
    return { label: "Active", colorScheme: "green" };
  }
  return { label: "Pending", colorScheme: "orange" };
};

const MobileCompanyWorkspace: React.FC<MobileCompanyWorkspaceProps> = observer(
  ({
    company,
    loading,
    adminRefreshKey,
    setupNotice,
    onDismissSetupNotice,
    onCopySetupLink,
    onBack,
    onEditCompany,
    onToggleStatus,
    onDeleteCompany,
    onAddAdmin,
    onEditAdmin,
    onDeleteAdmin,
    onOpenFullEmployees,
    extraModals,
  }) => {
    const t = useMobileAppTokens();
    const toast = useToast();
    const actionsSheet = useDisclosure();
    const [tab, setTab] = useState<"overview" | "admins" | "employees">("overview");
    const [adminQuery, setAdminQuery] = useState("");
    const [admins, setAdmins] = useState<any[]>([]);
    const [adminsLoading, setAdminsLoading] = useState(false);

    const isInactive = company?.is_active === false;
    const brandColor = company?.primaryThemeColor || t.accent;

    const extractAdminArray = (value: any): any[] => {
      if (Array.isArray(value)) return value;
      if (Array.isArray(value?.data)) return value.data;
      if (Array.isArray(value?.data?.data)) return value.data.data;
      if (Array.isArray(value?.users)) return value.users;
      return [];
    };

    const fetchAdmins = useCallback(async () => {
      if (!company?._id) return;
      setAdminsLoading(true);
      try {
        const res: any = await stores.userStore.getAllUsers({
          page: 1,
          limit: 50,
          company: company._id,
          includeInactive: true,
          role: "admin",
          type: "admin",
          ...(adminQuery.trim() ? { search: adminQuery.trim() } : {}),
        });
        const fromRes = extractAdminArray(res);
        setAdmins(fromRes.length ? fromRes : extractAdminArray(stores.userStore.user));
      } catch {
        setAdmins(extractAdminArray(stores.userStore.user));
      } finally {
        setAdminsLoading(false);
      }
    }, [adminQuery, company?._id]);

    useEffect(() => {
      if (tab === "admins") {
        fetchAdmins();
      }
    }, [adminRefreshKey, fetchAdmins, tab]);

    const copyValue = async (label: string, val?: string) => {
      if (!val || typeof navigator === "undefined") return;
      await navigator.clipboard.writeText(val).catch(() => undefined);
      toast({
        title: `${label} copied`,
        status: "success",
        duration: 1800,
      });
    };

    return (
      <Box w="full" minW={0}>
        {/* Dedicated Native Back + Overflow Top Bar */}
        <Box
          as="header"
          position="sticky"
          top={0}
          zIndex={820}
          pt="var(--safe-area-top, env(safe-area-inset-top, 0px))"
          bg={t.glassHeader}
          backdropFilter="blur(20px)"
          sx={{ WebkitBackdropFilter: "blur(20px)" }}
          borderBottomWidth="1px"
          borderColor={t.divider}
        >
          <Flex align="center" justify="space-between" gap={2} h="58px" px={{ base: 3, md: 6 }} maxW={{ base: "640px", md: "820px", lg: "960px" }} mx="auto">
            <IconButton
              aria-label="Back to companies"
              icon={<FiArrowLeft size={20} />}
              onClick={onBack}
              w="40px"
              h="40px"
              minW="40px"
              borderRadius="full"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              color={t.heading}
              _active={{ transform: "scale(0.92)" }}
            />
            <Box flex="1" minW={0} textAlign="center">
              <Text fontSize="15px" fontWeight="800" color={t.heading} noOfLines={1} letterSpacing="-0.02em">
                {company?.company_name || "Workspace"}
              </Text>
              <Text fontSize="10.5px" fontWeight="600" color={t.muted} noOfLines={1}>
                #{company?.companyCode || "—"} · {isInactive ? "Inactive" : "Active"}
              </Text>
            </Box>
            <IconButton
              aria-label="Company options"
              icon={<FiMoreVertical size={19} />}
              onClick={actionsSheet.onOpen}
              w="40px"
              h="40px"
              minW="40px"
              borderRadius="full"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              color={t.heading}
              _active={{ transform: "scale(0.92)" }}
            />
          </Flex>
        </Box>

        <MobileScreen pt={3.5}>
          <VStack align="stretch" spacing={3.5}>
            {isInactive && (
              <Alert status="warning" borderRadius="18px" fontSize="12.5px">
                <AlertIcon />
                <Box>
                  <AlertTitle fontSize="13px">Company is inactive</AlertTitle>
                  <AlertDescription fontSize="12px">
                    Admin creation and team changes are paused until reactivated.
                  </AlertDescription>
                </Box>
              </Alert>
            )}

            {setupNotice?.setupUrl && (
              <Alert status="warning" borderRadius="18px" fontSize="12.5px" alignItems="start">
                <AlertIcon mt={0.5} />
                <Box flex="1" minW={0}>
                  <AlertTitle fontSize="13px">Setup link ready</AlertTitle>
                  <AlertDescription fontSize="12px" wordBreak="break-all">
                    {setupNotice.setupUrl}
                    <Flex gap={2} mt={2}>
                      <Button size="xs" colorScheme="orange" borderRadius="full" onClick={() => onCopySetupLink(setupNotice.setupUrl)}>
                        Copy Link
                      </Button>
                      <Button size="xs" variant="ghost" borderRadius="full" onClick={onDismissSetupNotice}>
                        Dismiss
                      </Button>
                    </Flex>
                  </AlertDescription>
                </Box>
              </Alert>
            )}

            {/* Hero Identity Card */}
            <Box
              borderRadius="26px"
              backgroundImage={`linear-gradient(145deg, ${brandColor} 0%, #0F172A 100%)`}
              p={5}
              color="white"
              boxShadow={`0 16px 34px -14px ${hexToRgba(brandColor, 0.55)}`}
              position="relative"
              overflow="hidden"
            >
              <Flex align="center" gap={3.5}>
                <PrivateAvatar
                  src={company?.logo?.url || undefined}
                  name={company?.company_name}
                  size="lg"
                  w="56px"
                  h="56px"
                  borderRadius="18px"
                  bg="rgba(255,255,255,0.2)"
                  color="white"
                  fontWeight="800"
                  borderWidth="2px"
                  borderColor="rgba(255,255,255,0.3)"
                  flexShrink={0}
                />
                <Box minW={0} flex="1">
                  <Text fontSize="19px" fontWeight="800" lineHeight="1.2" letterSpacing="-0.02em" noOfLines={2}>
                    {company?.company_name}
                  </Text>
                  <Flex align="center" gap={2} mt={1.5} flexWrap="wrap">
                    <Badge bg="rgba(255,255,255,0.2)" color="white" borderRadius="full" px={2.5} py="2px" fontSize="10px" fontWeight="800" textTransform="capitalize">
                      {company?.companyType || "Company"}
                    </Badge>
                    <Badge
                      bg={isInactive ? "rgba(239,68,68,0.35)" : "rgba(16,185,129,0.32)"}
                      color="white"
                      borderRadius="full"
                      px={2.5}
                      py="2px"
                      fontSize="10px"
                      fontWeight="800"
                    >
                      {isInactive ? "Inactive" : "Active"}
                    </Badge>
                  </Flex>
                </Box>
              </Flex>

              <SimpleGrid columns={4} spacing={2} mt={4} pt={3.5} borderTopWidth="1px" borderColor="rgba(255,255,255,0.16)">
                {[
                  { label: "Users", val: company?.userCount || 0 },
                  { label: "Active", val: company?.activeUserCount || 0 },
                  { label: "Depts", val: company?.departments?.length || 0 },
                  { label: "Admins", val: company?.adminCount || 0 },
                ].map((stat) => (
                  <Box key={stat.label} textAlign="center">
                    <Text fontSize="18px" fontWeight="800" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {stat.val}
                    </Text>
                    <Text fontSize="9.5px" fontWeight="700" color="whiteAlpha.700" mt={1} textTransform="uppercase">
                      {stat.label}
                    </Text>
                  </Box>
                ))}
              </SimpleGrid>
            </Box>

            {/* Native Sliding Segmented Tabs */}
            <MobileSegmentedControl<"overview" | "admins" | "employees">
              layoutId="company-ws-tab"
              value={tab}
              onChange={setTab}
              options={[
                { value: "overview", label: "Overview" },
                { value: "admins", label: "Admins", count: company?.adminCount || 0 },
                { value: "employees", label: "Team", count: company?.userCount || 0 },
              ]}
            />

            {/* Tab 1: Overview */}
            {tab === "overview" && (
              <VStack align="stretch" spacing={3.5}>
                <SimpleGrid columns={4} spacing={2}>
                  {[
                    { label: "Edit", icon: FiEdit2, color: t.accent, bg: t.accentSoftBg, onClick: onEditCompany },
                    { label: "Add Admin", icon: FiPlus, color: "#0D9488", bg: "rgba(13,148,136,0.12)", onClick: onAddAdmin, disabled: isInactive },
                    {
                      label: isInactive ? "Activate" : "Pause",
                      icon: isInactive ? FiUnlock : FiLock,
                      color: isInactive ? "#16A34A" : "#EA580C",
                      bg: isInactive ? "rgba(22,163,74,0.12)" : "rgba(234,88,12,0.12)",
                      onClick: onToggleStatus,
                    },
                    { label: "Delete", icon: FiTrash2, color: "#EF4444", bg: "rgba(239,68,68,0.12)", onClick: onDeleteCompany },
                  ].map((act) => (
                    <Flex
                      key={act.label}
                      as="button"
                      type="button"
                      disabled={act.disabled}
                      opacity={act.disabled ? 0.45 : 1}
                      direction="column"
                      align="center"
                      justify="center"
                      minH="76px"
                      gap={1.5}
                      py={3}
                      px={1.5}
                      borderRadius="18px"
                      bg={t.cardBg}
                      borderWidth="1px"
                      borderColor={t.border}
                      boxShadow={t.cardShadow}
                      onClick={act.onClick}
                      _active={{ transform: "scale(0.94)" }}
                    >
                      <Flex w="36px" h="36px" borderRadius="12px" bg={act.bg} color={act.color} align="center" justify="center">
                        <Icon as={act.icon} boxSize="17px" />
                      </Flex>
                      <Text fontSize="10.5px" fontWeight="700" color={t.heading} noOfLines={1}>
                        {act.label}
                      </Text>
                    </Flex>
                  ))}
                </SimpleGrid>

                <MobileListGroup>
                  {[
                    { label: "Company Email", value: company?.companyEmail || "", icon: FiMail, copy: company?.companyEmail },
                    { label: "Phone", value: company?.mobileNo || company?.workNo || "", icon: FiPhone, copy: company?.mobileNo || company?.workNo },
                    { label: "Website", value: company?.webLink || "", icon: FiGlobe, copy: company?.webLink },
                    { label: "Tenant Slug", value: company?.tenantSlug || "", icon: FiShield, copy: company?.tenantSlug },
                    { label: "Portal URL", value: company?.customDomain || company?.tenantUrl || "", icon: FiBriefcase, copy: company?.customDomain || company?.tenantUrl },
                  ].map((row) => (
                    <MobileListRow
                      key={row.label}
                      icon={row.icon}
                      title={row.value || "Not added"}
                      subtitle={row.label}
                      trailing={row.copy ? <Icon as={FiCopy} boxSize="15px" color={t.muted} /> : undefined}
                      onClick={row.copy ? () => copyValue(row.label, row.copy) : undefined}
                    />
                  ))}
                </MobileListGroup>
              </VStack>
            )}

            {/* Tab 2: Admins */}
            {tab === "admins" && (
              <VStack align="stretch" spacing={3}>
                <Flex gap={2} align="center">
                  <Box flex="1" minW={0}>
                    <MobileSearchBar
                      value={adminQuery}
                      onChange={setAdminQuery}
                      placeholder="Search admins..."
                    />
                  </Box>
                  <Button
                    h="46px"
                    px={4}
                    borderRadius="16px"
                    backgroundImage={t.accentGradient}
                    color="white"
                    leftIcon={<FiPlus />}
                    fontSize="13px"
                    fontWeight="700"
                    isDisabled={isInactive}
                    flexShrink={0}
                    onClick={onAddAdmin}
                  >
                    Add
                  </Button>
                </Flex>

                {adminsLoading ? (
                  <Flex py={12} justify="center">
                    <Spinner color={t.accent} />
                  </Flex>
                ) : !Array.isArray(admins) || admins.length === 0 ? (
                  <MobileEmptyState
                    icon={FiShield}
                    title="No company admins"
                    description="Add an admin to manage this company's employees and policies."
                    actionLabel={!isInactive ? "Add Admin" : undefined}
                    onAction={!isInactive ? onAddAdmin : undefined}
                  />
                ) : (
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5} w="full">
                    {admins.map((admin: any) => {
                      const status = getStatusBadge(admin);
                      return (
                        <MobileCard key={admin._id} p={3.5}>
                          <Flex align="center" justify="space-between" gap={3}>
                            <Flex align="center" gap={3} minW={0} flex="1">
                              <PrivateAvatar
                                size="sm"
                                w="42px"
                                h="42px"
                                borderRadius="14px"
                                name={admin.name || "Admin"}
                                src={admin?.pic?.url || undefined}
                                bgGradient={t.accentGradient}
                                color="white"
                                fontWeight="800"
                                flexShrink={0}
                              />
                              <Box minW={0} flex="1">
                                <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                                  {admin.name || "—"}
                                </Text>
                                <Text fontSize="12px" color={t.muted} noOfLines={1}>
                                  {admin.username || "No email"}
                                </Text>
                                <Flex align="center" gap={1.5} mt={1}>
                                  <Badge colorScheme={status.colorScheme} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                                    {status.label}
                                  </Badge>
                                  {admin.createdAt && (
                                    <Text fontSize="10.5px" color={t.muted}>
                                      Added {formatDate(admin.createdAt)}
                                    </Text>
                                  )}
                                </Flex>
                              </Box>
                            </Flex>
                            <Flex gap={2} flexShrink={0}>
                              <IconButton
                                aria-label="Edit admin"
                                icon={<FiEdit2 size={16} />}
                                w="40px"
                                h="40px"
                                minW="40px"
                                borderRadius="12px"
                                bg={t.accentSoftBg}
                                color={t.accentSoftText}
                                onClick={() => onEditAdmin(admin)}
                              />
                              <IconButton
                                aria-label="Delete admin"
                                icon={<FiTrash2 size={16} />}
                                w="40px"
                                h="40px"
                                minW="40px"
                                borderRadius="12px"
                                bg="rgba(239,68,68,0.12)"
                                color="red.500"
                                onClick={() => onDeleteAdmin(admin)}
                              />
                            </Flex>
                          </Flex>
                        </MobileCard>
                      );
                    })}
                  </SimpleGrid>
                )}
              </VStack>
            )}

            {/* Tab 3: Employees */}
            {tab === "employees" && (
              <Box>
                <UsersView scopedCompanyId={company._id} embedded />
              </Box>
            )}
          </VStack>
        </MobileScreen>

        {/* Overflow Action Sheet */}
        <MobileBottomSheetModal
          isOpen={actionsSheet.isOpen}
          onClose={actionsSheet.onClose}
          title={company?.company_name || "Company Actions"}
          subtitle="Manage tenant settings and access"
        >
          <MobileListGroup>
            <MobileListRow
              icon={FiEdit2}
              title="Edit Company Details"
              subtitle="Update name, branding, contact & address"
              showChevron
              onClick={() => {
                actionsSheet.onClose();
                onEditCompany();
              }}
            />
            <MobileListRow
              icon={FiPlus}
              title="Add Company Admin"
              subtitle="Invite or create a new admin account"
              showChevron
              onClick={() => {
                actionsSheet.onClose();
                onAddAdmin();
              }}
            />
            <MobileListRow
              icon={FiUsers}
              title="Open Full Team Directory"
              subtitle="Launch employees management workspace"
              showChevron
              onClick={() => {
                actionsSheet.onClose();
                onOpenFullEmployees();
              }}
            />
            <MobileListRow
              icon={isInactive ? FiUnlock : FiLock}
              title={isInactive ? "Activate Company" : "Deactivate Company"}
              subtitle={isInactive ? "Restore management access" : "Pause admin or all-user access"}
              onClick={() => {
                actionsSheet.onClose();
                onToggleStatus();
              }}
            />
            <MobileListRow
              icon={FiTrash2}
              title="Delete Company"
              subtitle="Remove company from active management"
              danger
              onClick={() => {
                actionsSheet.onClose();
                onDeleteCompany();
              }}
            />
          </MobileListGroup>
          {loading && (
            <Flex justify="center" pt={3}>
              <Spinner size="sm" color={t.accent} />
            </Flex>
          )}
        </MobileBottomSheetModal>

        {extraModals}
      </Box>
    );
  }
);

export default MobileCompanyWorkspace;
