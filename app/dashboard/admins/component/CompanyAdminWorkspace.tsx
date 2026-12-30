"use client";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";

import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Collapse,
  Flex,
  Heading,
  HStack,
  Icon,
  Radio,
  RadioGroup,
  SimpleGrid,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiBriefcase,
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiEdit2,
  FiGlobe,
  FiInfo,
  FiLock,
  FiMail,
  FiPlus,
  FiShield,
  FiUnlock,
  FiUsers,
} from "react-icons/fi";
import ConfirmationModal from "../../../component/common/ConfirmationModal/ConfirmationModal";
import { getApiErrorMessage } from "../../../config/utils/apiError";
import { readFileAsBase64 } from "../../../config/utils/utils";
import stores from "../../../store/stores";
import UsersView from "../../users/UsersView";
import UserDrawer from "../../users/components/UserDrawer";
import CompanyForm from "./CompanyForm";
import UserTable from "./users/UserTable";
import DashboardDrawer from "../../../component/common/Drawer/DashboardDrawer";
import {
  V2PageHeader,
  V2StatCard,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import MobileCompanyWorkspace from "@/app/component/superadmin/mobile/MobileCompanyWorkspace";
import { useIsSuperadminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const createMemberForm = (companyId: string, role = "admin") => ({
  code: "",
  name: "",
  username: "",
  password: "",
  confirmPassword: "",
  pic: { file: null, isAdd: 0, isDeleted: 0, url: "" },
  expectedPhotoUrl: "",
  mobileNumber: "",
  department: "",
  city: "",
  state: "",
  designation: "",
  joiningDate: "",
  dateOfBirth: "",
  gender: "",
  role,
  companyId,
  companyName: "",
  createCompany: false,
  resendSetupEmail: false,
  sendInvite: role === "admin",
  reportingManager: null,
});

const isRealFile = (value: unknown): value is File =>
  typeof File !== "undefined" && value instanceof File;
type CompanyStatusScope = "company_admin" | "all_users";

const InfoRow = ({
  label,
  value,
  icon: IconEl,
}: {
  label: string;
  value: string;
  icon: any;
}) => {
  const t = useSuperadminV2Tokens();
  return (
    <HStack
      spacing={3.5}
      align="flex-start"
      p={3.5}
      borderRadius="14px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
    >
      <Flex
        w="34px"
        h="34px"
        flexShrink={0}
        bg={t.pillBg}
        borderRadius="10px"
        align="center"
        justify="center"
        color={t.pillColor}
      >
        <IconEl size={15} />
      </Flex>
      <Box minW={0} flex="1">
        <Text
          fontSize="10px"
          fontWeight="700"
          color={t.mutedColor}
          textTransform="uppercase"
          letterSpacing="0.06em"
        >
          {label}
        </Text>
        <Text
          fontSize="sm"
          fontWeight="600"
          color={t.headingColor}
          wordBreak="break-word"
          mt={0.5}
        >
          {value || "—"}
        </Text>
      </Box>
    </HStack>
  );
};

const CompanyAdminWorkspace = ({
  company,
  onBack,
  onCompanyRefresh,
}: {
  company: any;
  onBack: () => void;
  onCompanyRefresh: () => Promise<any>;
}) => {
  const router = useRouter();
  const toast = useToast();
  const isMobileApp = useIsSuperadminMobile();
  const t = useSuperadminV2Tokens();

  const dialogOptionBg = useColorModeValue("white", "gray.800");
  const dialogActiveDangerBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.14)");
  const dialogActiveSuccessBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.14)");
  const dialogHeaderDangerBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.12)");
  const dialogHeaderSuccessBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.12)");
  const dialogIconDangerBg = useColorModeValue("red.100", "rgba(239, 68, 68, 0.25)");
  const dialogIconSuccessBg = useColorModeValue("green.100", "rgba(34, 197, 94, 0.25)");
  const dialogFooterBg = useColorModeValue("gray.50", "gray.900");
  const dialogWarningInfoBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.14)");
  const dialogWarningAlertBg = useColorModeValue("orange.50", "rgba(249, 115, 22, 0.14)");
  const setupNoticeBg = useColorModeValue("orange.50", "orange.900");
  const setupNoticeBorderColor = useColorModeValue("orange.200", "orange.700");

  const {
    userStore: { createCompanyAdmin, createManagedUser, updateManagedUser, deleteManagedUser },
    auth: { user: currentUser },
    companyStore: { deleteManagedCompany, setSelectedCompanyId, updateManagedCompany },
  } = stores;

  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [drawerState, setDrawerState] = useState<any>({
    type: "admin-add",
    isOpen: false,
    data: null,
  });
  const [activeTab, setActiveTab] = useState(0);
  const [isEditCompanyOpen, setIsEditCompanyOpen] = useState(false);
  const [isDeleteCompanyOpen, setIsDeleteCompanyOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isCompanyInfoOpen, setIsCompanyInfoOpen] = useState(false);
  const [setupNotice, setSetupNotice] = useState<any>(null);
  const [statusActionScope, setStatusActionScope] = useState<CompanyStatusScope>("company_admin");
  const cancelStatusRef = useRef<HTMLButtonElement | null>(null);
  const showToast = (options: any) =>
    toast({
      position: "top-right",
      isClosable: true,
      ...options,
    });
  const isCompanyInactive = company?.is_active === false;
  const companyRestrictionMessage = `${company?.company_name || "This company"} is inactive. Management actions are disabled until the company is reactivated. User login access depends on each account's status.`;
  const companyStatusActionLabel = isCompanyInactive ? "Activate" : "Deactivate";
  const usersTabIndex = 1;
  const isUsersTab = activeTab === usersTabIndex;

  const refreshAll = async () => {
    await onCompanyRefresh();
    setAdminRefreshKey((prev) => prev + 1);
  };

  const copySetupLink = async (setupUrl: string) => {
    if (!setupUrl || typeof navigator === "undefined") {
      return;
    }

    const copied = await navigator.clipboard.writeText(setupUrl).then(() => true).catch(() => false);
    showToast({
      title: copied ? "Setup link copied" : "Unable to copy setup link",
      description: copied ? "Share this link with the company admin." : setupUrl,
      status: copied ? "success" : "warning",
      duration: copied ? 3000 : 7000,
    });
  };

  const openStatusDialog = () => {
    setStatusActionScope("company_admin");
    setIsStatusDialogOpen(true);
  };

  const closeStatusDialog = () => {
    setIsStatusDialogOpen(false);
    setStatusActionScope("company_admin");
  };

  const handleAddSubmit = async (formData: any) => {
    try {
      setLoading(true);
      const payload = { ...formData, companyId: company._id };

      if (payload.pic?.isDeleted) {
        payload.pic = {
          isDeleted: 1,
          isAdd: 0,
        };
      }

      if (isRealFile(payload.pic?.file)) {
        const buffer = await readFileAsBase64(payload.pic.file);
        payload.pic = {
          buffer,
          filename: payload.pic.file.name,
          type: payload.pic.file.type,
          isAdd: 1,
          isDeleted: payload.pic?.isDeleted || 0,
        };
      }

      const isCompanyAdmin = String(payload.role || "").toLowerCase() === "admin";
      const response = isCompanyAdmin
        ? await createCompanyAdmin({
            ...payload,
            sendInvite: payload.sendInvite !== false,
          })
        : await createManagedUser({
            ...payload,
            sendInvite: payload.sendInvite === true,
          });
      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });

      const setup = response?.data?.setup;
      const setupLinkCopied =
        setup?.emailSent === false &&
        setup?.setupUrl &&
        typeof navigator !== "undefined"
          ? await navigator.clipboard.writeText(setup.setupUrl).then(() => true).catch(() => false)
          : false;
      if (setup?.emailSent === false && setup?.setupUrl) {
        setSetupNotice({
          name: formData.name,
          username: formData.username,
          setupUrl: setup.setupUrl,
          emailError: setup.emailError,
          copied: setupLinkCopied,
        });
      } else {
        setSetupNotice(null);
      }
      const createdRoleLabel = isCompanyAdmin ? "Company admin" : "Department head";
      showToast({
        title: `${createdRoleLabel} added`,
        description:
          setup?.emailSent === false && setup?.setupUrl
            ? setupLinkCopied
              ? "Account created. SMTP did not send email, so the setup link was copied to clipboard."
              : `Account created. Setup link: ${setup.setupUrl}`
            : `${formData.name} can now access ${company.company_name}.`,
        status: "success",
        duration: setup?.emailSent === false ? 9000 : 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to create account",
        description: getApiErrorMessage(err, "Please review the account details and try again."),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (values: any) => {
    try {
      setLoading(true);
      const payload = { ...values, companyId: company._id };

      if (payload.pic?.isDeleted) {
        payload.pic = {
          isDeleted: 1,
          isAdd: 0,
        };
      }

      if (isRealFile(payload.pic?.file)) {
        const buffer = await readFileAsBase64(payload.pic.file);
        payload.pic = {
          buffer,
          filename: payload.pic.file.name,
          type: payload.pic.file.type,
          isAdd: 1,
          isDeleted: payload.pic?.isDeleted || 0,
        };
      }

      await updateManagedUser(values.id || values._id, payload);

      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });

      showToast({
        title: "Account updated",
        description: `${values.name} has been updated successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to update account",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const memberRoleOptions = [{ label: "Company Admin", value: "admin" }];

  const updateRole = (nextRole: string) => {
    setDrawerState((prev: any) => ({
      ...prev,
      data: {
        ...(prev.data || createMemberForm(company._id, nextRole)),
        role: nextRole,
        resendSetupEmail: nextRole !== "admin" && nextRole !== "departmenthead",
        sendInvite: nextRole === "admin" ? prev.data?.sendInvite !== false : false,
        reportingManager: prev.data?.reportingManager || null,
      },
    }));
  };

  const setManagerSelection = (selectedManager: any) =>
    setDrawerState((prev: any) => ({
      ...prev,
      data: {
        ...prev.data,
        reportingManager: selectedManager || null,
      },
    }));

  const openUsersManagement = () => {
    if (isCompanyInactive) {
      showToast({
        title: "Company is inactive",
        description: companyRestrictionMessage,
        status: "warning",
        duration: 4000,
      });
      return;
    }
    setSelectedCompanyId(company._id);
    router.push("/dashboard/users");
  };

  const handleCompanyStatusToggle = async () => {
    const selectedScope = statusActionScope;
    try {
      setLoading(true);
      const response = await stores.companyStore.updateManagedCompanyStatus(
        company._id,
        Boolean(isCompanyInactive),
        selectedScope
      );

      await refreshAll();
      closeStatusDialog();
      showToast({
        title:
          selectedScope === "all_users"
            ? isCompanyInactive
              ? "Company and users activated"
              : "Company and users deactivated"
            : isCompanyInactive
              ? "Company admin activated"
              : "Company admin deactivated",
        description:
          response?.data?.message ||
          (selectedScope === "all_users"
            ? isCompanyInactive
              ? `${company.company_name} and all company users have been activated.`
              : `${company.company_name} and all company users have been deactivated.`
            : isCompanyInactive
              ? `${company.company_name} can now resume management activities. User account statuses were left unchanged.`
              : `${company.company_name} management access has been deactivated. User account statuses were left unchanged.`),
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to update company status",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyEditSubmit = async (values: any) => {
    try {
      setLoading(true);

      const existingLogoUrl = company?.logo?.url || "";
      const nextLogo = values?.logo || {};
      const nextFile = nextLogo?.file;
      const removedExistingLogo = !nextFile && !nextLogo?.url && Boolean(existingLogoUrl);
      const shouldReplaceLogo = isRealFile(nextFile);

      const companyDetails: any = {
        company_name: values.company_name,
        companyCode: values.companyCode,
        companyType: values.companyType,
        tenantSlug: values.tenantSlug || values.company_name,
        customDomain: values.customDomain,
        companyEmail: values.companyEmail,
        mobileNo: values.mobileNo,
        workNo: values.workNo,
        webLink: values.webLink,
        bio: values.bio,
        primaryThemeColor: values.primaryThemeColor,
        verified_email_allowed: values.verified_email_allowed,
        registeredAddress: values.registeredAddress,
        isLogoEdit: shouldReplaceLogo,
        expectedLogoUrl: existingLogoUrl,
      };

      if (shouldReplaceLogo) {
        const buffer = await readFileAsBase64(nextFile);
        companyDetails.logo = {
          buffer,
          filename: nextFile.name,
          type: nextFile.type,
        };
      } else if (removedExistingLogo) {
        companyDetails.logo = null;
      }

      const response = await updateManagedCompany(company._id, { companyDetails });

      await refreshAll();
      setIsEditCompanyOpen(false);

      showToast({
        title: "Company updated",
        description: response?.data?.message || `${values.company_name} has been updated successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to update company",
        description: getApiErrorMessage(err, "Please review the company details and try again."),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMemberDelete = async () => {
    const targetUserId = drawerState?.data?._id;
    if (!targetUserId) {
      return;
    }

    try {
      setLoading(true);
      const response = await deleteManagedUser(targetUserId);
      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });
      showToast({
        title: "Account deleted",
        description: response?.message || "Account deleted successfully.",
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to delete account",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyDelete = async () => {
    try {
      setLoading(true);
      const response = await deleteManagedCompany(company._id);
      setSelectedCompanyId("");
      await onCompanyRefresh();
      setIsDeleteCompanyOpen(false);
      onBack();
      showToast({
        title: "Company deleted",
        description: response?.data?.message || `${company.company_name} has been deleted successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to delete company",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const openEditAdmin = (entry: any) =>
    setDrawerState({
      type: "admin-edit",
      isOpen: true,
      data: {
        ...createMemberForm(company._id, "admin"),
        id: entry._id,
        code: entry.code || "",
        name: entry.name || "",
        username: entry.username || "",
        pic: entry.pic
          ? { ...entry.pic, file: null, isAdd: 0, isDeleted: 0, url: entry.pic.url || "" }
          : { file: null, isAdd: 0, isDeleted: 0, url: "" },
        expectedPhotoUrl: entry.pic?.url || "",
        mobileNumber: entry.mobileNumber || "",
        department: entry.department || "",
        city: entry.city || "",
        state: entry.state || "",
        designation: entry.designation || "",
        joiningDate: entry.joiningDate ? String(entry.joiningDate).slice(0, 10) : "",
        dateOfBirth: entry.dateOfBirth ? String(entry.dateOfBirth).slice(0, 10) : "",
        gender: typeof entry.gender === "number" ? entry.gender : "",
        role: entry.role || "admin",
        companyId: company._id,
      },
    });

  return (
    <Box w="full" minW={0}>
      {isMobileApp ? (
        <MobileCompanyWorkspace
          company={company}
          loading={loading}
          adminRefreshKey={adminRefreshKey}
          setupNotice={setupNotice}
          onDismissSetupNotice={() => setSetupNotice(null)}
          onCopySetupLink={copySetupLink}
          onBack={onBack}
          onEditCompany={() => setIsEditCompanyOpen(true)}
          onToggleStatus={openStatusDialog}
          onDeleteCompany={() => setIsDeleteCompanyOpen(true)}
          onAddAdmin={() =>
            setDrawerState({
              type: "admin-add",
              isOpen: true,
              data: createMemberForm(company._id, "admin"),
            })
          }
          onEditAdmin={openEditAdmin}
          onDeleteAdmin={(entry: any) =>
            setDrawerState({ type: "delete", isOpen: true, data: entry })
          }
          onOpenFullEmployees={openUsersManagement}
        />
      ) : (
      <Box maxW="1520px" mx="auto" w="full">
        <VStack spacing={{ base: 3, md: 3.5 }} align="stretch">
          {isCompanyInactive ? (
            <Alert status="warning" borderRadius="20px" alignItems="start" boxShadow={t.cardShadow}>
              <AlertIcon mt={1} />
              <Box>
                <AlertTitle>Management is paused for this company</AlertTitle>
                <AlertDescription>{companyRestrictionMessage}</AlertDescription>
              </Box>
            </Alert>
          ) : null}

          {setupNotice?.setupUrl ? (
            <Alert status="warning" borderRadius="20px" alignItems="start" boxShadow={t.cardShadow}>
              <AlertIcon mt={1} />
              <Box flex="1" minW={0}>
                <AlertTitle>Setup email was not sent</AlertTitle>
                <AlertDescription>
                  <VStack align="stretch" spacing={3} mt={1}>
                    <Text>
                      Share this setup link with {setupNotice.name || setupNotice.username || "the company admin"} so they can set their password.
                      {setupNotice.emailError ? ` ${setupNotice.emailError}` : ""}
                    </Text>
                    <Box
                      p={3}
                      borderRadius="lg"
                      bg={setupNoticeBg}
                      border="1px solid"
                      borderColor={setupNoticeBorderColor}
                      wordBreak="break-all"
                      fontSize="sm"
                      fontWeight="600"
                    >
                      {setupNotice.setupUrl}
                    </Box>
                    <HStack spacing={3}>
                      <Button size="sm" colorScheme="orange" onClick={() => copySetupLink(setupNotice.setupUrl)}>
                        Copy Setup Link
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setSetupNotice(null)}>
                        Dismiss
                      </Button>
                    </HStack>
                  </VStack>
                </AlertDescription>
              </Box>
            </Alert>
          ) : null}

          {/* V2 Workspace Header */}
          <V2PageHeader
            eyebrow="Tenant Workspace"
            titlePrefix={company?.company_name || "Company"}
            titleHighlight=""
            showBackButton
            onBack={onBack}
            avatarNode={
              <PrivateAvatar
                size="md"
                name={company?.company_name}
                src={company?.logo?.url}
                bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
                color="white"
                fontWeight="bold"
                borderRadius="14px"
                boxShadow="sm"
              />
            }
            badges={
              <>
                <Badge
                  colorScheme="blue"
                  variant="subtle"
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="11px"
                  fontWeight="700"
                  textTransform="capitalize"
                >
                  {company?.companyType || "Company"}
                </Badge>
                <Badge
                  colorScheme={company?.is_active ? "green" : "red"}
                  variant="subtle"
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="11px"
                  fontWeight="700"
                >
                  {company?.is_active ? "Active" : "Inactive"}
                </Badge>
                {company?.companyCode ? (
                  <Badge
                    variant="subtle"
                    colorScheme="gray"
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="11px"
                    fontFamily="mono"
                  >
                    #{company.companyCode}
                  </Badge>
                ) : null}
              </>
            }
            actions={
              <Box
                display={{ base: "grid", sm: "flex" }}
                gridTemplateColumns={{ base: "repeat(2, minmax(0, 1fr))", sm: "none" }}
                flexWrap={{ sm: "wrap" }}
                gap={2}
                w={{ base: "full", xl: "auto" }}
                justifyContent={{ sm: "flex-start", xl: "flex-end" }}
                alignItems="center"
              >
                <Button
                  variant="outline"
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  borderColor={t.borderColor}
                  bg={t.surfaceBg}
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  leftIcon={<FiEdit2 />}
                  onClick={() => setIsEditCompanyOpen(true)}
                >
                  Edit Company
                </Button>
                <Button
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  colorScheme={company?.is_active ? "red" : "green"}
                  variant={company?.is_active ? "outline" : "solid"}
                  onClick={openStatusDialog}
                  isLoading={loading}
                >
                  {company?.is_active ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  colorScheme="red"
                  variant="outline"
                  onClick={() => setIsDeleteCompanyOpen(true)}
                  isLoading={loading && isDeleteCompanyOpen}
                >
                  Delete Company
                </Button>
                <Button
                  colorScheme="blue"
                  bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                  _hover={{ opacity: 0.94, transform: "translateY(-1px)" }}
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  iconSpacing={{ base: 1.5, sm: 2 }}
                  leftIcon={<FiPlus size={14} />}
                  onClick={() =>
                    isUsersTab
                      ? openUsersManagement()
                      : setDrawerState({
                          type: "admin-add",
                          isOpen: true,
                          data: createMemberForm(company._id, "admin"),
                        })
                  }
                  isDisabled={isCompanyInactive}
                >
                  <Box as="span" display={{ base: "inline", sm: "none" }}>
                    {isUsersTab ? "Manage Team" : "Add Admin"}
                  </Box>
                  <Box as="span" display={{ base: "none", sm: "inline" }}>
                    {isUsersTab ? "Manage Employees" : "Add Company Admin"}
                  </Box>
                </Button>
              </Box>
            }
          />

          {/* 4-Column KPI Row */}
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={{ base: 3, md: 3.5 }}>
            <V2StatCard
              label="Total Accounts"
              value={company?.userCount || 0}
              detail={`${company?.activeUserCount || 0} active`}
              icon={FiUsers}
              accent="blue"
            />
            <V2StatCard
              label="Departments"
              value={company?.departments?.length || 0}
              detail="Configured units"
              icon={FiBriefcase}
              accent="purple"
            />
            <V2StatCard
              label="Reporting Model"
              value="Direct Manager"
              detail="Hierarchy mode"
              icon={FiShield}
              accent="teal"
            />
            <V2StatCard
              label="Company Code"
              value={company?.companyCode || "—"}
              detail="Tenant identifier"
              icon={FiCheckCircle}
              accent="cyan"
            />
          </SimpleGrid>

          {/* Tabs and Tables */}
          <Box>
            <Tabs
              variant="unstyled"
              index={activeTab}
              onChange={(index) => setActiveTab(index)}
            >
              <Box
                bg={t.surfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
                borderRadius="2xl"
                p={1.5}
                mb={3}
                w={{ base: "full", sm: "fit-content" }}
                boxShadow={t.cardShadow}
              >
                <TabList display="flex" gap={1.5}>
                  {currentUser?.role !== "departmenthead" && (
                    <Tab
                      flex={{ base: 1, sm: "0 0 auto" }}
                      borderRadius="xl"
                      px={4}
                      py={2}
                      fontSize="sm"
                      fontWeight="600"
                      color={t.mutedColor}
                      whiteSpace="nowrap"
                      _selected={{
                        bg: t.pillBg,
                        color: t.pillColor,
                        fontWeight: "700",
                      }}
                    >
                      Company Admins
                    </Tab>
                  )}
                  <Tab
                    flex={{ base: 1, sm: "0 0 auto" }}
                    borderRadius="xl"
                    px={4}
                    py={2}
                    fontSize="sm"
                    fontWeight="600"
                    color={t.mutedColor}
                    whiteSpace="nowrap"
                    _selected={{
                      bg: t.pillBg,
                      color: t.pillColor,
                      fontWeight: "700",
                    }}
                  >
                    Employees
                  </Tab>
                </TabList>
              </Box>

              <TabPanels>
                {currentUser?.role !== "departmenthead" && (
                  <TabPanel px={0} py={0}>
                    {activeTab === 0 && (
                      <Box>
                        <UserTable
                          key={`admin-${company._id}-${adminRefreshKey}`}
                          companyId={company._id}
                          companyName={company.company_name}
                          title={`${company.company_name} - Company Admins`}
                          filterRole="admin"
                          filterType="admin"
                          onAdd={() =>
                            setDrawerState({
                              type: "admin-add",
                              isOpen: true,
                              data: createMemberForm(company._id, "admin"),
                            })
                          }
                          onEdit={(entry: any) =>
                            setDrawerState({
                              type: "admin-edit",
                              isOpen: true,
                              data: {
                                ...createMemberForm(company._id, "admin"),
                                id: entry._id,
                                code: entry.code || "",
                                name: entry.name || "",
                                username: entry.username || "",
                                pic: entry.pic
                                  ? { ...entry.pic, file: null, isAdd: 0, isDeleted: 0, url: entry.pic.url || "" }
                                  : { file: null, isAdd: 0, isDeleted: 0, url: "" },
                                expectedPhotoUrl: entry.pic?.url || "",
                                mobileNumber: entry.mobileNumber || "",
                                department: entry.department || "",
                                city: entry.city || "",
                                state: entry.state || "",
                                designation: entry.designation || "",
                                joiningDate: entry.joiningDate ? String(entry.joiningDate).slice(0, 10) : "",
                                dateOfBirth: entry.dateOfBirth ? String(entry.dateOfBirth).slice(0, 10) : "",
                                gender: typeof entry.gender === "number" ? entry.gender : "",
                                role: entry.role || "admin",
                                companyId: company._id,
                              },
                            })
                          }
                          onDelete={(entry: any) =>
                            setDrawerState({ type: "delete", isOpen: true, data: entry })
                          }
                          showAddButton={false}
                        />
                      </Box>
                    )}
                  </TabPanel>
                )}
                <TabPanel px={0} py={0}>
                  {isUsersTab && (
                    <UsersView scopedCompanyId={company._id} embedded />
                  )}
                </TabPanel>
              </TabPanels>
            </Tabs>
          </Box>

          {/* Company Information Section (Collapsible) */}
          <Box
            bg={t.surfaceBg}
            border="1px solid"
            borderColor={t.borderColor}
            borderRadius="18px"
            boxShadow={t.cardShadow}
            overflow="hidden"
          >
            <Flex
              as="button"
              type="button"
              w="full"
              px={{ base: 4, md: 5 }}
              py={3.5}
              align="center"
              justify="space-between"
              gap={3}
              textAlign="left"
              _hover={{ bg: t.hoverSurfaceBg }}
              transition="background 0.15s ease"
              onClick={() => setIsCompanyInfoOpen((prev) => !prev)}
              aria-expanded={isCompanyInfoOpen}
            >
              <HStack spacing={3} minW={0} flex="1">
                <Flex
                  w="34px"
                  h="34px"
                  borderRadius="10px"
                  bg={t.pillBg}
                  color={t.pillColor}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={FiInfo} boxSize="16px" />
                </Flex>
                <Box minW={0}>
                  <Heading size="sm" fontWeight="800" color={t.headingColor}>
                    Company Information
                  </Heading>
                  <Text fontSize="xs" color={t.mutedColor} mt={0.5} noOfLines={1}>
                    {isCompanyInfoOpen
                      ? "Registered domain, contact details, and tenant configuration"
                      : `${company?.companyEmail || "No email"} · ${company?.tenantSlug || "No slug"} · ${company?.activeUserCount || 0}/${company?.userCount || 0} active`}
                  </Text>
                </Box>
              </HStack>

              <HStack spacing={2} flexShrink={0}>
                <Text
                  display={{ base: "none", sm: "block" }}
                  fontSize="xs"
                  fontWeight="700"
                  color={t.pillColor}
                >
                  {isCompanyInfoOpen ? "Hide" : "Show"}
                </Text>
                <Flex
                  w="28px"
                  h="28px"
                  borderRadius="full"
                  bg={t.subtleSurfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  align="center"
                  justify="center"
                  color={t.mutedColor}
                >
                  <Icon as={isCompanyInfoOpen ? FiChevronUp : FiChevronDown} boxSize="15px" />
                </Flex>
              </HStack>
            </Flex>

            <Collapse in={isCompanyInfoOpen} animateOpacity>
              <Box px={{ base: 4, md: 5 }} pb={{ base: 4, md: 5 }} pt={2} borderTopWidth="1px" borderColor={t.subtleBorderColor}>
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={3.5}>
                  <InfoRow label="Company Email" value={company?.companyEmail || "—"} icon={FiMail} />
                  <InfoRow label="Phone" value={company?.mobileNo || company?.workNo || "—"} icon={FiBriefcase} />
                  <InfoRow label="Website" value={company?.webLink || "—"} icon={FiGlobe} />
                  <InfoRow label="Tenant Slug" value={company?.tenantSlug || "—"} icon={FiShield} />
                  <InfoRow
                    label="Portal URL / Domain"
                    value={company?.customDomain || company?.tenantUrl || "—"}
                    icon={FiGlobe}
                  />
                  <InfoRow
                    label="User Activity"
                    value={`${company?.activeUserCount || 0} / ${company?.userCount || 0} active`}
                    icon={FiUsers}
                  />
                </SimpleGrid>
              </Box>
            </Collapse>
          </Box>
        </VStack>
      </Box>
      )}

      {/* Drawers and Modals */}
      <UserDrawer
        isOpen={
          drawerState.isOpen &&
          (drawerState.type === "admin-add" || drawerState.type === "admin-edit")
        }
        onClose={() => setDrawerState({ type: "admin-add", isOpen: false, data: null })}
        userForm={drawerState.data || createMemberForm(company._id, "admin")}
        setUserForm={(updater: any) =>
          setDrawerState((prev: any) => ({
            ...prev,
            data:
              typeof updater === "function"
                ? updater(prev.data || createMemberForm(company._id, "admin"))
                : updater,
          }))
        }
        roleOptions={memberRoleOptions}
        isSuperadmin={false}
        managedCompanies={[]}
        filteredCompanies={[company]}
        borderColor={t.borderColor}
        muted={t.mutedColor}
        currentCompanyName={company.company_name}
        currentCompanyDepartments={company.departments || []}
        managerCompanyId={company._id}
        updateRole={updateRole}
        setManagerSelection={setManagerSelection}
        onSubmit={() =>
          drawerState.type === "admin-edit"
            ? handleEditSubmit(drawerState.data)
            : handleAddSubmit(drawerState.data)
        }
        loading={loading}
      />

      <ConfirmationModal
        isOpen={drawerState.type === "delete" && drawerState.isOpen}
        onClose={() => setDrawerState({ type: "admin-add", isOpen: false, data: null })}
        onConfirm={handleMemberDelete}
        title="Delete account?"
        description={`${drawerState?.data?.name || "This account"} will be removed from active management.`}
        confirmText="Delete Account"
        isLoading={loading && drawerState.type === "delete"}
        tone="danger"
      />

      <ConfirmationModal
        isOpen={isDeleteCompanyOpen}
        onClose={() => setIsDeleteCompanyOpen(false)}
        onConfirm={handleCompanyDelete}
        title="Delete company?"
        description={`${company?.company_name || "This company"} will be removed from active management and hidden from the application.`}
        confirmText="Delete Company"
        isLoading={loading && isDeleteCompanyOpen}
        tone="danger"
      />

      <DashboardDrawer
        isOpen={isEditCompanyOpen}
        onClose={() => setIsEditCompanyOpen(false)}
        titlePrefix="Edit"
        titleSuffix="Company"
        subtitle="Update the company profile, tenant, and contact details."
        footerContent={
          <Flex gap={3} w="100%" justify="flex-end" flexWrap="wrap">
            <Button
              size="md"
              variant="outline"
              onClick={() => setIsEditCompanyOpen(false)}
              borderRadius="xl"
              fontWeight="600"
              flex={{ base: 1, sm: "0 0 auto" }}
              minW={{ sm: "120px" }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="company-form"
              size="md"
              colorScheme="blue"
              bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
              _hover={{ opacity: 0.94 }}
              isLoading={loading}
              borderRadius="xl"
              fontWeight="700"
              px={6}
              flex={{ base: 1, sm: "0 0 auto" }}
              minW={{ sm: "156px" }}
            >
              Save Changes
            </Button>
          </Flex>
        }
      >
        <CompanyForm
          initialValues={company}
          onSubmit={handleCompanyEditSubmit}
          onClose={() => setIsEditCompanyOpen(false)}
          isLoading={loading}
          submitLabel="Save Changes"
        />
      </DashboardDrawer>

      <AlertDialog
        isOpen={isStatusDialogOpen}
        leastDestructiveRef={cancelStatusRef}
        onClose={closeStatusDialog}
        isCentered
        motionPreset="scale"
      >
        <AlertDialogOverlay bg="blackAlpha.600" backdropFilter="blur(6px)" />

        <AlertDialogContent
          borderRadius="3xl"
          overflow="hidden"
          maxW="520px"
          mx={4}
          boxShadow="2xl"
          borderWidth="1px"
          borderColor={t.borderColor}
        >
          <Box
            px={6}
            py={5}
            bg={company?.is_active ? dialogHeaderDangerBg : dialogHeaderSuccessBg}
            borderBottomWidth="1px"
            borderColor={t.borderColor}
          >
            <HStack spacing={4} align="center">
              <Flex
                w="46px"
                h="46px"
                rounded="2xl"
                align="center"
                justify="center"
                bg={company?.is_active ? dialogIconDangerBg : dialogIconSuccessBg}
                color={company?.is_active ? "red.500" : "green.500"}
                flexShrink={0}
              >
                {company?.is_active ? <FiLock size={22} /> : <FiUnlock size={22} />}
              </Flex>

              <Box minW={0}>
                <AlertDialogHeader p={0} fontSize="xl" fontWeight="800" color={t.headingColor}>
                  {company?.is_active ? "Deactivate Access" : "Activate Access"}
                </AlertDialogHeader>

                <Text fontSize="sm" color={t.mutedColor} mt={1}>
                  Choose what should be affected for{" "}
                  <Text as="span" fontWeight="700" color={t.headingColor}>
                    {company?.company_name}
                  </Text>
                </Text>
              </Box>
            </HStack>
          </Box>

          <AlertDialogBody px={6} py={5} bg={t.surfaceBg}>
            <RadioGroup
              value={statusActionScope}
              onChange={(value) => setStatusActionScope(value as CompanyStatusScope)}
            >
              <VStack align="stretch" spacing={3}>
                <Box
                  as="label"
                  cursor="pointer"
                  borderWidth="1px"
                  borderColor={
                    statusActionScope === "company_admin"
                      ? company?.is_active
                        ? "red.300"
                        : "green.300"
                      : t.borderColor
                  }
                  borderRadius="2xl"
                  p={4}
                  bg={
                    statusActionScope === "company_admin"
                      ? company?.is_active
                        ? dialogActiveDangerBg
                        : dialogActiveSuccessBg
                      : dialogOptionBg
                  }
                  boxShadow={statusActionScope === "company_admin" ? "0 10px 25px rgba(0,0,0,0.08)" : "sm"}
                  transition="all 0.2s ease"
                  _hover={{
                    transform: "translateY(-1px)",
                    boxShadow: "md",
                    borderColor: company?.is_active ? "red.300" : "green.300",
                  }}
                >
                  <HStack spacing={4} align="center">
                    <Flex
                      w="42px"
                      h="42px"
                      rounded="xl"
                      align="center"
                      justify="center"
                      bg={t.subtleSurfaceBg}
                      color={company?.is_active ? "red.500" : "green.500"}
                      flexShrink={0}
                    >
                      <FiShield size={20} />
                    </Flex>

                    <Box flex="1" minW={0}>
                      <Text fontWeight="800" fontSize="md" color={t.headingColor}>
                        {companyStatusActionLabel} Admin Access
                      </Text>
                      <Text fontSize="sm" color={t.mutedColor} mt={0.5}>
                        Only company admin activity will be updated.
                      </Text>
                    </Box>

                    <Radio value="company_admin" colorScheme={company?.is_active ? "red" : "green"} />
                  </HStack>
                </Box>

                <Box
                  as="label"
                  cursor="pointer"
                  borderWidth="1px"
                  borderColor={
                    statusActionScope === "all_users"
                      ? company?.is_active
                        ? "red.300"
                        : "green.300"
                      : t.borderColor
                  }
                  borderRadius="2xl"
                  p={4}
                  bg={
                    statusActionScope === "all_users"
                      ? company?.is_active
                        ? dialogActiveDangerBg
                        : dialogActiveSuccessBg
                      : dialogOptionBg
                  }
                  boxShadow={statusActionScope === "all_users" ? "0 10px 25px rgba(0,0,0,0.08)" : "sm"}
                  transition="all 0.2s ease"
                  _hover={{
                    transform: "translateY(-1px)",
                    boxShadow: "md",
                    borderColor: company?.is_active ? "red.300" : "green.300",
                  }}
                >
                  <HStack spacing={4} align="center">
                    <Flex
                      w="42px"
                      h="42px"
                      rounded="xl"
                      align="center"
                      justify="center"
                      bg={t.subtleSurfaceBg}
                      color={company?.is_active ? "red.500" : "green.500"}
                      flexShrink={0}
                    >
                      <FiUsers size={20} />
                    </Flex>

                    <Box flex="1" minW={0}>
                      <Text fontWeight="800" fontSize="md" color={t.headingColor}>
                        {companyStatusActionLabel} Everyone
                      </Text>
                      <Text fontSize="sm" color={t.mutedColor} mt={0.5}>
                        Apply this action to all users in this company.
                      </Text>
                    </Box>

                    <Radio value="all_users" colorScheme={company?.is_active ? "red" : "green"} />
                  </HStack>
                </Box>
              </VStack>
            </RadioGroup>

            <Box
              mt={5}
              px={4}
              py={3}
              borderRadius="2xl"
              bg={statusActionScope === "all_users" ? dialogWarningAlertBg : dialogWarningInfoBg}
              borderWidth="1px"
              borderColor={statusActionScope === "all_users" ? "orange.300" : "blue.300"}
            >
              <HStack spacing={3} align="start">
                <Box color={statusActionScope === "all_users" ? "orange.500" : "blue.500"} mt="2px">
                  {statusActionScope === "all_users" ? <FiAlertTriangle size={18} /> : <FiInfo size={18} />}
                </Box>

                <Text fontSize="sm" color={t.headingColor} fontWeight="500">
                  {statusActionScope === "all_users"
                    ? "This will affect admins, managers, and employees."
                    : "Only company admin access will be changed."}
                </Text>
              </HStack>
            </Box>
          </AlertDialogBody>

          <AlertDialogFooter
            px={6}
            py={4}
            bg={dialogFooterBg}
            borderTopWidth="1px"
            borderColor={t.borderColor}
          >
            <Button ref={cancelStatusRef} onClick={closeStatusDialog} variant="ghost" borderRadius="xl">
              Cancel
            </Button>

            <Button
              colorScheme={company?.is_active ? "red" : "green"}
              ml={3}
              borderRadius="xl"
              leftIcon={company?.is_active ? <FiLock /> : <FiUnlock />}
              onClick={handleCompanyStatusToggle}
              isLoading={loading}
              px={6}
              boxShadow="md"
              _hover={{ transform: "translateY(-1px)", boxShadow: "lg" }}
              transition="all 0.2s ease"
            >
              {company?.is_active ? "Deactivate" : "Activate"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Box>
  );
};

export default CompanyAdminWorkspace;
